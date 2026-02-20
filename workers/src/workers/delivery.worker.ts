import { Worker, Job } from 'bullmq';
import { Firestore, Timestamp } from 'firebase-admin/firestore';
import { Messaging, Message } from 'firebase-admin/messaging';
import { Redis } from 'ioredis';
import { Logger } from 'winston';

interface DeliveryJob {
  campaignId: string;
  batchNumber: number;
  tokens?: string[];
  targetType?: 'topic' | 'condition';
  target?: string;
  notificationId: string;
}

export class DeliveryWorker {
  private worker: Worker;
  private readonly QUEUE_NAME = 'delivery-processing';

  constructor(
    private redis: Redis,
    private firestore: Firestore,
    private messaging: Messaging,
    private logger: Logger,
  ) {
    this.worker = new Worker(
      this.QUEUE_NAME,
      async (job: Job<DeliveryJob>) => {
        return await this.processDelivery(job);
      },
      {
        connection: redis,
        concurrency: parseInt(process.env.WORKER_CONCURRENCY || '10'),
        limiter: {
          max: 100, // 100 jobs per second (within FCM limits)
          duration: 1000,
        },
      },
    );

    this.worker.on('completed', (job) => {
      this.logger.info(`Delivery job ${job.id} completed`);
    });

    this.worker.on('failed', (job, err) => {
      this.logger.error(`Delivery job ${job?.id} failed`, err);
    });
  }

  async start() {
    this.logger.info('Delivery worker started');
  }

  async stop() {
    await this.worker.close();
    this.logger.info('Delivery worker stopped');
  }

  private async processDelivery(job: Job<DeliveryJob>): Promise<void> {
    const { campaignId, batchNumber, tokens, targetType, target, notificationId } = job.data;

    this.logger.info(`Processing delivery for campaign ${campaignId}, batch ${batchNumber}`);

    try {
      // Fetch notification template
      const notificationDoc = await this.firestore.collection('notifications').doc(notificationId).get();

      if (!notificationDoc.exists) {
        throw new Error(`Notification ${notificationId} not found`);
      }

      const notification = notificationDoc.data();

      // Build FCM message
      const message = this.buildMessage(notification);

      let successCount = 0;
      let failureCount = 0;
      const fcmResponses: any[] = [];

      if (tokens && tokens.length > 0) {
        // Send to tokens
        const response = await this.messaging.sendEachForMulticast({
          tokens,
          ...message,
        });

        successCount = response.successCount;
        failureCount = response.failureCount;

        // Process responses
        response.responses.forEach((resp, idx) => {
          const deliveryLog: any = {
            campaignId,
            notificationId,
            recipient: {
              type: 'token',
              token: this.maskToken(tokens[idx]),
            },
            status: resp.success ? 'sent' : 'failed',
            sentAt: Timestamp.now(),
            createdAt: Timestamp.now(),
          };

          if (resp.success) {
            deliveryLog.fcmResponse = {
              messageId: resp.messageId,
            };
          } else {
            deliveryLog.status = 'failed';
            deliveryLog.fcmResponse = {
              error: {
                code: resp.error?.code || 'UNKNOWN_ERROR',
                message: resp.error?.message || 'Unknown error',
              },
            };

            // Handle invalid tokens
            if (this.isInvalidTokenError(resp.error?.code)) {
              this.markTokenInvalid(tokens[idx]);
            }
          }

          fcmResponses.push(deliveryLog);
        });

        // Batch write delivery logs
        await this.batchWriteDeliveryLogs(fcmResponses);
      } else if (targetType === 'topic' && target) {
        // Send to topic
        const messageId = await this.messaging.send({
          ...message,
          topic: target,
        });

        successCount = 1;

        // Log delivery
        await this.firestore.collection('delivery_logs').add({
          campaignId,
          notificationId,
          recipient: {
            type: 'topic',
            topic: target,
          },
          status: 'sent',
          fcmResponse: { messageId },
          sentAt: Timestamp.now(),
          createdAt: Timestamp.now(),
        });
      } else if (targetType === 'condition' && target) {
        // Send to condition
        const messageId = await this.messaging.send({
          ...message,
          condition: target,
        });

        successCount = 1;

        // Log delivery
        await this.firestore.collection('delivery_logs').add({
          campaignId,
          notificationId,
          recipient: {
            type: 'condition',
            condition: target,
          },
          status: 'sent',
          fcmResponse: { messageId },
          sentAt: Timestamp.now(),
          createdAt: Timestamp.now(),
        });
      }

      // Update campaign execution stats
      await this.updateCampaignStats(campaignId, successCount, failureCount);

      this.logger.info(
        `Campaign ${campaignId} batch ${batchNumber}: ${successCount} success, ${failureCount} failed`,
      );
    } catch (error) {
      this.logger.error(`Delivery failed for campaign ${campaignId} batch ${batchNumber}`, error);

      // Update campaign with failure
      await this.firestore.collection('campaigns').doc(campaignId).update({
        'execution.totalFailed': Firestore.FieldValue.increment(tokens?.length || 1),
      });

      throw error;
    }
  }

  private buildMessage(notification: any): Message {
    const message: Message = {
      notification: {
        title: notification.title,
        body: notification.body,
        ...(notification.imageUrl && { imageUrl: notification.imageUrl }),
      },
      data: notification.data || {},
    };

    // Add platform-specific configs
    if (notification.androidConfig) {
      message.android = notification.androidConfig;
    }

    if (notification.iosConfig) {
      message.apns = notification.iosConfig;
    }

    if (notification.webConfig) {
      message.webpush = notification.webConfig;
    }

    return message;
  }

  private async updateCampaignStats(
    campaignId: string,
    successCount: number,
    failureCount: number,
  ): Promise<void> {
    await this.firestore.collection('campaigns').doc(campaignId).update({
      'execution.totalSent': Firestore.FieldValue.increment(successCount),
      'execution.totalFailed': Firestore.FieldValue.increment(failureCount),
      'execution.totalSuccess': Firestore.FieldValue.increment(successCount),
      'execution.batchesCompleted': Firestore.FieldValue.increment(1),
    });

    // Check if campaign is complete
    const campaignDoc = await this.firestore.collection('campaigns').doc(campaignId).get();
    const campaign = campaignDoc.data();

    if (
      campaign?.execution?.batchesCompleted >= campaign?.execution?.batchesTotal
    ) {
      await this.firestore.collection('campaigns').doc(campaignId).update({
        status: 'sent',
        'execution.completedAt': Timestamp.now(),
      });

      this.logger.info(`Campaign ${campaignId} completed`);
    }
  }

  private async batchWriteDeliveryLogs(logs: any[]): Promise<void> {
    const batchSize = 500; // Firestore batch write limit
    const batches = [];

    for (let i = 0; i < logs.length; i += batchSize) {
      batches.push(logs.slice(i, i + batchSize));
    }

    for (const batch of batches) {
      const writeBatch = this.firestore.batch();

      batch.forEach((log) => {
        const docRef = this.firestore.collection('delivery_logs').doc();
        writeBatch.set(docRef, log);
      });

      await writeBatch.commit();
    }
  }

  private maskToken(token: string): string {
    // Mask token for privacy (keep last 4 characters)
    return token.length > 4 ? `****${token.slice(-4)}` : '****';
  }

  private isInvalidTokenError(errorCode?: string): boolean {
    const invalidTokenCodes = [
      'messaging/invalid-registration-token',
      'messaging/registration-token-not-registered',
      'messaging/invalid-argument',
    ];
    return errorCode ? invalidTokenCodes.includes(errorCode) : false;
  }

  private async markTokenInvalid(token: string): Promise<void> {
    try {
      // Find token document and mark as invalid
      const querySnapshot = await this.firestore
        .collection('device_tokens')
        .where('token', '==', token)
        .limit(1)
        .get();

      if (!querySnapshot.empty) {
        const tokenDoc = querySnapshot.docs[0];
        await tokenDoc.ref.update({
          status: 'invalid',
          updatedAt: Timestamp.now(),
        });

        this.logger.debug(`Marked token as invalid: ${this.maskToken(token)}`);
      }
    } catch (error) {
      this.logger.error('Error marking token as invalid', error);
    }
  }
}
