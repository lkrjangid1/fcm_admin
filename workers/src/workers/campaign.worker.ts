import { Worker, Queue, Job } from 'bullmq';
import { Firestore, Timestamp } from 'firebase-admin/firestore';
import { Messaging } from 'firebase-admin/messaging';
import { Redis } from 'ioredis';
import { Logger } from 'winston';

interface CampaignJob {
  campaignId: string;
}

export class CampaignWorker {
  private worker: Worker;
  private deliveryQueue: Queue;
  private readonly QUEUE_NAME = 'campaign-processing';
  private readonly DELIVERY_QUEUE_NAME = 'delivery-processing';
  private readonly BATCH_SIZE = 500;

  constructor(
    private redis: Redis,
    private firestore: Firestore,
    private messaging: Messaging,
    private logger: Logger,
  ) {
    this.deliveryQueue = new Queue(this.DELIVERY_QUEUE_NAME, { connection: redis });

    this.worker = new Worker(
      this.QUEUE_NAME,
      async (job: Job<CampaignJob>) => {
        return await this.processCampaign(job);
      },
      {
        connection: redis,
        concurrency: parseInt(process.env.WORKER_CONCURRENCY || '10'),
        limiter: {
          max: 10,
          duration: 1000, // 10 jobs per second
        },
      },
    );

    this.worker.on('completed', (job) => {
      this.logger.info(`Campaign job ${job.id} completed`);
    });

    this.worker.on('failed', (job, err) => {
      this.logger.error(`Campaign job ${job?.id} failed`, err);
    });
  }

  async start() {
    this.logger.info(`Campaign worker started`);
  }

  async stop() {
    await this.worker.close();
    await this.deliveryQueue.close();
    this.logger.info('Campaign worker stopped');
  }

  private async processCampaign(job: Job<CampaignJob>): Promise<void> {
    const { campaignId } = job.data;
    this.logger.info(`Processing campaign: ${campaignId}`);

    try {
      // Fetch campaign details
      const campaignDoc = await this.firestore.collection('campaigns').doc(campaignId).get();

      if (!campaignDoc.exists) {
        throw new Error(`Campaign ${campaignId} not found`);
      }

      const campaign = campaignDoc.data();

      // Update status to processing
      await this.firestore.collection('campaigns').doc(campaignId).update({
        status: 'processing',
        'execution.startedAt': Timestamp.now(),
      });

      // Resolve targeting
      const targets = await this.resolveTargeting(campaign);

      this.logger.info(`Campaign ${campaignId}: ${targets.length} targets resolved`);

      // Update campaign with target count
      await this.firestore.collection('campaigns').doc(campaignId).update({
        'execution.totalTargeted': targets.length,
      });

      // If targeting by tokens, create batches
      if (campaign.targeting.type === 'tokens' || campaign.targeting.type === 'segment') {
        const batches = this.createBatches(targets, this.BATCH_SIZE);

        this.logger.info(`Campaign ${campaignId}: Created ${batches.length} batches`);

        // Update campaign with batch info
        await this.firestore.collection('campaigns').doc(campaignId).update({
          'execution.batchSize': this.BATCH_SIZE,
          'execution.batchesTotal': batches.length,
          'execution.batchesCompleted': 0,
        });

        // Queue delivery jobs for each batch
        for (let i = 0; i < batches.length; i++) {
          await this.deliveryQueue.add(
            'deliver-batch',
            {
              campaignId,
              batchNumber: i + 1,
              tokens: batches[i],
              notificationId: campaign.notificationId,
            },
            {
              priority: campaign.priority === 'high' ? 1 : 10,
            },
          );
        }
      } else {
        // For topic/condition, send directly
        await this.deliveryQueue.add(
          'deliver-batch',
          {
            campaignId,
            batchNumber: 1,
            targetType: campaign.targeting.type,
            target: campaign.targeting.topic || campaign.targeting.condition,
            notificationId: campaign.notificationId,
          },
          {
            priority: campaign.priority === 'high' ? 1 : 10,
          },
        );
      }

      this.logger.info(`Campaign ${campaignId}: Delivery jobs queued`);
    } catch (error) {
      this.logger.error(`Campaign ${campaignId} processing failed`, error);

      // Update campaign status to failed
      await this.firestore.collection('campaigns').doc(campaignId).update({
        status: 'failed',
        'execution.completedAt': Timestamp.now(),
      });

      throw error;
    }
  }

  private async resolveTargeting(campaign: any): Promise<string[]> {
    const { targeting } = campaign;

    switch (targeting.type) {
      case 'tokens':
        return targeting.tokens || [];

      case 'segment':
        return await this.resolveSegment(targeting.segmentId);

      case 'topic':
      case 'condition':
        // For topic/condition, return empty array (handled differently)
        return [];

      default:
        throw new Error(`Unknown targeting type: ${targeting.type}`);
    }
  }

  private async resolveSegment(segmentId: string): Promise<string[]> {
    try {
      const segmentDoc = await this.firestore.collection('segments').doc(segmentId).get();

      if (!segmentDoc.exists) {
        throw new Error(`Segment ${segmentId} not found`);
      }

      const segment = segmentDoc.data();

      // Check if we have cached tokens
      if (segment.cachedTokens && segment.cacheExpiresAt) {
        const now = Timestamp.now();
        if (segment.cacheExpiresAt.seconds > now.seconds) {
          this.logger.info(`Using cached tokens for segment ${segmentId}`);
          return segment.cachedTokens;
        }
      }

      // Query device tokens based on segment rules
      const tokens = await this.queryDeviceTokens(segment.rules);

      // Cache the results for 1 hour
      await this.firestore.collection('segments').doc(segmentId).update({
        cachedTokens: tokens,
        cacheExpiresAt: Timestamp.fromMillis(Date.now() + 3600000), // 1 hour
        estimatedSize: tokens.length,
        lastCalculatedAt: Timestamp.now(),
      });

      return tokens;
    } catch (error) {
      this.logger.error(`Error resolving segment ${segmentId}`, error);
      throw error;
    }
  }

  private async queryDeviceTokens(rules: any): Promise<string[]> {
    try {
      let query: any = this.firestore.collection('device_tokens');

      // Apply filters based on rules
      if (rules.conditions && rules.conditions.length > 0) {
        // For simplicity, only AND operator is fully implemented here
        // OR operator would require multiple queries and merging
        for (const condition of rules.conditions) {
          query = query.where(condition.field, condition.operator, condition.value);
        }
      }

      // Only get active tokens
      query = query.where('status', '==', 'active');

      const snapshot = await query.get();
      return snapshot.docs.map((doc) => doc.data().token);
    } catch (error) {
      this.logger.error('Error querying device tokens', error);
      throw error;
    }
  }

  private createBatches<T>(items: T[], batchSize: number): T[][] {
    const batches: T[][] = [];
    for (let i = 0; i < items.length; i += batchSize) {
      batches.push(items.slice(i, i + batchSize));
    }
    return batches;
  }
}
