import { Worker } from 'bullmq';
import { Firestore, Timestamp } from 'firebase-admin/firestore';
import { Redis } from 'ioredis';
import { Logger } from 'winston';
import { startOfDay, subDays, format } from 'date-fns';

export class AnalyticsWorker {
  private worker: Worker;
  private readonly QUEUE_NAME = 'analytics-processing';
  private aggregationInterval: NodeJS.Timeout | null = null;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(
    private redis: Redis,
    private firestore: Firestore,
    private logger: Logger,
  ) {
    this.worker = new Worker(
      this.QUEUE_NAME,
      async (job) => {
        if (job.name === 'aggregate-daily') {
          return await this.aggregateDailyLogs();
        } else if (job.name === 'cleanup-old-logs') {
          return await this.cleanupOldLogs();
        }
      },
      {
        connection: redis,
        concurrency: 1,
      },
    );

    this.worker.on('completed', (job) => {
      this.logger.info(`Analytics job ${job.name} completed`);
    });

    this.worker.on('failed', (job, err) => {
      this.logger.error(`Analytics job ${job?.name} failed`, err);
    });
  }

  async start() {
    this.logger.info('Analytics worker started');

    // Run daily aggregation every hour
    this.aggregationInterval = setInterval(() => {
      this.aggregateDailyLogs();
    }, 3600000); // 1 hour

    // Run cleanup daily at midnight
    this.cleanupInterval = setInterval(() => {
      this.cleanupOldLogs();
    }, 86400000); // 24 hours

    // Run immediately on start
    this.aggregateDailyLogs();
  }

  async stop() {
    if (this.aggregationInterval) {
      clearInterval(this.aggregationInterval);
    }
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    await this.worker.close();
    this.logger.info('Analytics worker stopped');
  }

  /**
   * Aggregate delivery logs into daily summaries
   */
  private async aggregateDailyLogs(): Promise<void> {
    try {
      this.logger.info('Starting daily log aggregation');

      const yesterday = startOfDay(subDays(new Date(), 1));
      const today = startOfDay(new Date());

      // Get all delivery logs from yesterday
      const logsSnapshot = await this.firestore
        .collection('delivery_logs')
        .where('createdAt', '>=', Timestamp.fromDate(yesterday))
        .where('createdAt', '<', Timestamp.fromDate(today))
        .get();

      if (logsSnapshot.empty) {
        this.logger.info('No logs to aggregate');
        return;
      }

      this.logger.info(`Aggregating ${logsSnapshot.size} logs`);

      // Aggregate by campaign
      const campaignStats = new Map<string, any>();

      logsSnapshot.forEach((doc) => {
        const log = doc.data();
        const campaignId = log.campaignId;

        if (!campaignStats.has(campaignId)) {
          campaignStats.set(campaignId, {
            campaignId,
            date: format(yesterday, 'yyyy-MM-dd'),
            totalSent: 0,
            totalFailed: 0,
            totalSuccess: 0,
            errors: new Map<string, number>(),
          });
        }

        const stats = campaignStats.get(campaignId);

        if (log.status === 'sent') {
          stats.totalSent++;
          stats.totalSuccess++;
        } else if (log.status === 'failed') {
          stats.totalFailed++;

          // Count error types
          const errorCode = log.fcmResponse?.error?.code || 'UNKNOWN_ERROR';
          stats.errors.set(errorCode, (stats.errors.get(errorCode) || 0) + 1);
        }
      });

      // Save aggregated stats
      const batch = this.firestore.batch();

      campaignStats.forEach((stats) => {
        const topErrors = Array.from(stats.errors.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([code, count]) => ({ code, count }));

        const docRef = this.firestore
          .collection('analytics_daily')
          .doc(`${stats.campaignId}_${stats.date}`);

        batch.set(docRef, {
          campaignId: stats.campaignId,
          date: stats.date,
          totalSent: stats.totalSent,
          totalFailed: stats.totalFailed,
          totalSuccess: stats.totalSuccess,
          deliveryRate: (stats.totalSuccess / (stats.totalSent + stats.totalFailed)) * 100,
          topErrors,
          createdAt: Timestamp.now(),
        });
      });

      await batch.commit();

      this.logger.info(`Aggregated stats for ${campaignStats.size} campaigns`);

      // Update campaign analytics
      for (const [campaignId, stats] of campaignStats) {
        await this.updateCampaignAnalytics(campaignId);
      }
    } catch (error) {
      this.logger.error('Error aggregating daily logs', error);
    }
  }

  /**
   * Update campaign analytics summary
   */
  private async updateCampaignAnalytics(campaignId: string): Promise<void> {
    try {
      const campaignDoc = await this.firestore.collection('campaigns').doc(campaignId).get();

      if (!campaignDoc.exists) {
        return;
      }

      const campaign = campaignDoc.data();
      const execution = campaign?.execution;

      if (!execution) {
        return;
      }

      const totalSent = execution.totalSent || 0;
      const totalFailed = execution.totalFailed || 0;
      const totalSuccess = execution.totalSuccess || 0;

      const deliveryRate = totalSent > 0 ? (totalSuccess / totalSent) * 100 : 0;
      const failureRate = totalSent > 0 ? (totalFailed / totalSent) * 100 : 0;

      // Calculate average delivery time if available
      let avgDeliveryTime = undefined;
      if (execution.startedAt && execution.completedAt) {
        avgDeliveryTime = execution.completedAt.seconds - execution.startedAt.seconds;
      }

      // Get top errors
      const errorsSnapshot = await this.firestore
        .collection('delivery_logs')
        .where('campaignId', '==', campaignId)
        .where('status', '==', 'failed')
        .limit(1000)
        .get();

      const errorCounts = new Map<string, number>();
      errorsSnapshot.forEach((doc) => {
        const log = doc.data();
        const errorCode = log.fcmResponse?.error?.code || 'UNKNOWN_ERROR';
        errorCounts.set(errorCode, (errorCounts.get(errorCode) || 0) + 1);
      });

      const topErrors = Array.from(errorCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([code, count]) => ({ code, count }));

      // Update campaign analytics
      await this.firestore.collection('campaigns').doc(campaignId).update({
        analytics: {
          deliveryRate,
          failureRate,
          avgDeliveryTime,
          topErrors,
        },
        updatedAt: Timestamp.now(),
      });

      this.logger.debug(`Updated analytics for campaign ${campaignId}`);
    } catch (error) {
      this.logger.error(`Error updating campaign analytics for ${campaignId}`, error);
    }
  }

  /**
   * Clean up old delivery logs
   */
  private async cleanupOldLogs(): Promise<void> {
    try {
      this.logger.info('Starting cleanup of old logs');

      const retentionDays = parseInt(process.env.DELIVERY_LOG_RETENTION_DAYS || '90');
      const cutoffDate = subDays(new Date(), retentionDays);

      this.logger.info(`Deleting logs older than ${format(cutoffDate, 'yyyy-MM-dd')}`);

      // Query old logs
      const oldLogsSnapshot = await this.firestore
        .collection('delivery_logs')
        .where('createdAt', '<', Timestamp.fromDate(cutoffDate))
        .limit(500) // Batch delete
        .get();

      if (oldLogsSnapshot.empty) {
        this.logger.info('No old logs to delete');
        return;
      }

      this.logger.info(`Deleting ${oldLogsSnapshot.size} old logs`);

      // Batch delete
      const batch = this.firestore.batch();

      oldLogsSnapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });

      await batch.commit();

      this.logger.info(`Deleted ${oldLogsSnapshot.size} old logs`);

      // If there are more logs to delete, schedule another cleanup
      if (oldLogsSnapshot.size === 500) {
        setTimeout(() => {
          this.cleanupOldLogs();
        }, 60000); // Wait 1 minute before next batch
      }
    } catch (error) {
      this.logger.error('Error cleaning up old logs', error);
    }
  }
}
