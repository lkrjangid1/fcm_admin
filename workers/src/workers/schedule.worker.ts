import { Worker, Queue } from 'bullmq';
import { Firestore, Timestamp } from 'firebase-admin/firestore';
import { Messaging } from 'firebase-admin/messaging';
import { Redis } from 'ioredis';
import { Logger } from 'winston';
import { parseExpression } from 'cron-parser';
import { zonedTimeToUtc, utcToZonedTime, format } from 'date-fns-tz';

export class ScheduleWorker {
  private worker: Worker;
  private campaignQueue: Queue;
  private readonly QUEUE_NAME = 'schedule-processing';
  private readonly CAMPAIGN_QUEUE_NAME = 'campaign-processing';
  private checkInterval: NodeJS.Timeout | null = null;

  constructor(
    private redis: Redis,
    private firestore: Firestore,
    private messaging: Messaging,
    private logger: Logger,
  ) {
    this.campaignQueue = new Queue(this.CAMPAIGN_QUEUE_NAME, { connection: redis });

    this.worker = new Worker(
      this.QUEUE_NAME,
      async (job) => {
        // This worker handles scheduled jobs via cron
        return await this.checkDueSchedules();
      },
      {
        connection: redis,
        concurrency: 1, // Only one instance checking schedules
      },
    );

    this.worker.on('completed', (job) => {
      this.logger.debug(`Schedule check completed`);
    });

    this.worker.on('failed', (job, err) => {
      this.logger.error(`Schedule check failed`, err);
    });
  }

  async start() {
    this.logger.info('Schedule worker started');

    // Start periodic schedule checking
    const interval = parseInt(process.env.SCHEDULE_CHECK_INTERVAL || '60000'); // 1 minute default
    this.checkInterval = setInterval(() => {
      this.checkDueSchedules();
    }, interval);

    // Run immediately on start
    this.checkDueSchedules();
  }

  async stop() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }
    await this.worker.close();
    await this.campaignQueue.close();
    this.logger.info('Schedule worker stopped');
  }

  private async checkDueSchedules(): Promise<void> {
    try {
      const now = Timestamp.now();

      // Query schedules that are due
      const schedulesSnapshot = await this.firestore
        .collection('schedules')
        .where('status', '==', 'active')
        .where('enabled', '==', true)
        .where('execution.nextRunAt', '<=', now)
        .get();

      this.logger.info(`Found ${schedulesSnapshot.size} due schedules`);

      for (const scheduleDoc of schedulesSnapshot.docs) {
        const schedule = scheduleDoc.data();
        await this.processSchedule(scheduleDoc.id, schedule);
      }
    } catch (error) {
      this.logger.error('Error checking due schedules', error);
    }
  }

  private async processSchedule(scheduleId: string, schedule: any): Promise<void> {
    try {
      this.logger.info(`Processing schedule: ${scheduleId}`);

      // Create campaign from schedule
      const campaignData = {
        name: `${schedule.name} - ${new Date().toISOString()}`,
        description: `Auto-generated from schedule: ${schedule.name}`,
        notificationId: schedule.notificationId,
        targeting: schedule.targeting,
        scheduling: {
          type: 'immediate',
          scheduleId,
        },
        status: 'draft',
        execution: {
          totalTargeted: 0,
          totalSent: 0,
          totalFailed: 0,
          totalSuccess: 0,
          batchSize: 500,
          batchesCompleted: 0,
          batchesTotal: 0,
        },
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        createdBy: schedule.createdBy,
        updatedBy: schedule.createdBy,
      };

      // Create campaign document
      const campaignRef = await this.firestore.collection('campaigns').add(campaignData);
      const campaignId = campaignRef.id;

      this.logger.info(`Created campaign ${campaignId} from schedule ${scheduleId}`);

      // Queue campaign for processing
      await this.campaignQueue.add('process-campaign', {
        campaignId,
      });

      // Calculate next run time
      const nextRunAt = this.calculateNextRun(schedule);

      // Update schedule
      await this.firestore.collection('schedules').doc(scheduleId).update({
        'execution.lastRunAt': Timestamp.now(),
        'execution.nextRunAt': nextRunAt,
        'execution.runCount': Firestore.FieldValue.increment(1),
        'execution.successCount': Firestore.FieldValue.increment(1),
        'execution.lastCampaignId': campaignId,
        updatedAt: Timestamp.now(),
      });

      // Check if schedule has ended
      if (schedule.schedule.endDate) {
        const endDate = schedule.schedule.endDate.toDate();
        if (nextRunAt && nextRunAt.toDate() > endDate) {
          await this.firestore.collection('schedules').doc(scheduleId).update({
            status: 'completed',
            updatedAt: Timestamp.now(),
          });
          this.logger.info(`Schedule ${scheduleId} completed (end date reached)`);
        }
      }

      this.logger.info(`Schedule ${scheduleId} processed successfully`);
    } catch (error) {
      this.logger.error(`Error processing schedule ${scheduleId}`, error);

      // Update schedule with failure
      await this.firestore.collection('schedules').doc(scheduleId).update({
        'execution.failureCount': Firestore.FieldValue.increment(1),
        updatedAt: Timestamp.now(),
      });
    }
  }

  private calculateNextRun(schedule: any): Timestamp | null {
    const { schedule: scheduleConfig } = schedule;

    try {
      if (scheduleConfig.type === 'one-time') {
        // One-time schedules don't repeat
        return null;
      }

      if (scheduleConfig.type === 'recurring') {
        const { recurrence, timezone } = scheduleConfig;

        if (recurrence.pattern === 'cron' && recurrence.cronExpression) {
          // Parse cron expression
          const interval = parseExpression(recurrence.cronExpression, {
            currentDate: new Date(),
            tz: timezone,
          });

          const nextDate = interval.next().toDate();
          return Timestamp.fromDate(nextDate);
        }

        if (recurrence.pattern === 'daily' && recurrence.timeOfDay) {
          // Calculate next daily run
          const [hours, minutes] = recurrence.timeOfDay.split(':');
          const now = new Date();
          const zonedNow = utcToZonedTime(now, timezone);

          let nextRun = new Date(zonedNow);
          nextRun.setHours(parseInt(hours), parseInt(minutes), 0, 0);

          // If time has passed today, schedule for tomorrow
          if (nextRun <= zonedNow) {
            nextRun.setDate(nextRun.getDate() + 1);
          }

          const utcNextRun = zonedTimeToUtc(nextRun, timezone);
          return Timestamp.fromDate(utcNextRun);
        }

        if (recurrence.pattern === 'weekly' && recurrence.daysOfWeek && recurrence.timeOfDay) {
          // Calculate next weekly run
          const [hours, minutes] = recurrence.timeOfDay.split(':');
          const now = new Date();
          const zonedNow = utcToZonedTime(now, timezone);

          let nextRun = new Date(zonedNow);
          nextRun.setHours(parseInt(hours), parseInt(minutes), 0, 0);

          // Find next occurrence
          const currentDay = nextRun.getDay();
          const daysOfWeek = recurrence.daysOfWeek.sort((a, b) => a - b);

          let daysToAdd = 0;
          let found = false;

          // Check if we can run today
          if (daysOfWeek.includes(currentDay) && nextRun > zonedNow) {
            found = true;
          } else {
            // Find next day in daysOfWeek
            for (const day of daysOfWeek) {
              if (day > currentDay) {
                daysToAdd = day - currentDay;
                found = true;
                break;
              }
            }

            // If no day found this week, go to next week
            if (!found) {
              daysToAdd = 7 - currentDay + daysOfWeek[0];
            }
          }

          nextRun.setDate(nextRun.getDate() + daysToAdd);
          const utcNextRun = zonedTimeToUtc(nextRun, timezone);
          return Timestamp.fromDate(utcNextRun);
        }

        if (recurrence.pattern === 'monthly' && recurrence.dayOfMonth && recurrence.timeOfDay) {
          // Calculate next monthly run
          const [hours, minutes] = recurrence.timeOfDay.split(':');
          const now = new Date();
          const zonedNow = utcToZonedTime(now, timezone);

          let nextRun = new Date(zonedNow);
          nextRun.setDate(recurrence.dayOfMonth);
          nextRun.setHours(parseInt(hours), parseInt(minutes), 0, 0);

          // If date has passed this month, schedule for next month
          if (nextRun <= zonedNow) {
            nextRun.setMonth(nextRun.getMonth() + 1);
          }

          const utcNextRun = zonedTimeToUtc(nextRun, timezone);
          return Timestamp.fromDate(utcNextRun);
        }
      }

      return null;
    } catch (error) {
      this.logger.error('Error calculating next run', error);
      return null;
    }
  }
}
