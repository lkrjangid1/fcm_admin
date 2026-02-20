import { config } from 'dotenv';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { Worker, Queue } from 'bullmq';
import Redis from 'ioredis';
import winston from 'winston';

// Workers
import { CampaignWorker } from './workers/campaign.worker';
import { DeliveryWorker } from './workers/delivery.worker';
import { ScheduleWorker } from './workers/schedule.worker';
import { AnalyticsWorker } from './workers/analytics.worker';

// Load environment variables
config();

// Logger setup
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json(),
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple(),
      ),
    }),
  ],
});

// Redis connection
const redisConnection = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  maxRetriesPerRequest: null,
});

// Initialize Firebase Admin
try {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
    const serviceAccount = require(process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
    initializeApp({
      credential: cert(serviceAccount),
    });
  } else {
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      }),
    });
  }
  logger.info('✅ Firebase Admin initialized');
} catch (error) {
  logger.error('❌ Failed to initialize Firebase Admin', error);
  process.exit(1);
}

const firestore = getFirestore();
const messaging = getMessaging();

// Initialize workers
const campaignWorker = new CampaignWorker(redisConnection, firestore, messaging, logger);
const deliveryWorker = new DeliveryWorker(redisConnection, firestore, messaging, logger);
const scheduleWorker = new ScheduleWorker(redisConnection, firestore, messaging, logger);
const analyticsWorker = new AnalyticsWorker(redisConnection, firestore, logger);

// Start all workers
async function startWorkers() {
  try {
    await campaignWorker.start();
    await deliveryWorker.start();
    await scheduleWorker.start();
    await analyticsWorker.start();

    logger.info('🚀 All workers started successfully');

    // Graceful shutdown
    process.on('SIGTERM', async () => {
      logger.info('SIGTERM received, shutting down gracefully...');
      await campaignWorker.stop();
      await deliveryWorker.stop();
      await scheduleWorker.stop();
      await analyticsWorker.stop();
      await redisConnection.quit();
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      logger.info('SIGINT received, shutting down gracefully...');
      await campaignWorker.stop();
      await deliveryWorker.stop();
      await scheduleWorker.stop();
      await analyticsWorker.stop();
      await redisConnection.quit();
      process.exit(0);
    });
  } catch (error) {
    logger.error('Failed to start workers', error);
    process.exit(1);
  }
}

startWorkers();
