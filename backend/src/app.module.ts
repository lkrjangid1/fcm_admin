import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { ThrottlerModule } from '@nestjs/throttler';

// Modules
import { FirebaseModule } from './modules/firebase/firebase.module';
import { NotificationModule } from './modules/notification/notification.module';
import { CampaignModule } from './modules/campaign/campaign.module';
import { ScheduleModule } from './modules/schedule/schedule.module';
import { SegmentModule } from './modules/segment/segment.module';
import { TopicModule } from './modules/topic/topic.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { UserModule } from './modules/user/user.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Rate limiting
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 100,
    }]),

    // BullMQ for job queues
    BullModule.forRootAsync({
      useFactory: () => ({
        connection: {
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6379'),
          password: process.env.REDIS_PASSWORD,
          db: parseInt(process.env.REDIS_DB || '0'),
        },
      }),
    }),

    // Core modules
    FirebaseModule,
    AuthModule,

    // Feature modules
    NotificationModule,
    CampaignModule,
    ScheduleModule,
    SegmentModule,
    TopicModule,
    AnalyticsModule,
    UserModule,
    AuditModule,
  ],
})
export class AppModule {}
