import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { Message, AndroidConfig, ApnsConfig, WebpushConfig } from 'firebase-admin/messaging';

export interface NotificationPayload {
  title: string;
  body: string;
  imageUrl?: string;
  clickAction?: string;
  deepLink?: string;
  data?: Record<string, string>;
  priority?: 'normal' | 'high';
  ttl?: number;
  androidConfig?: any;
  iosConfig?: any;
  webConfig?: any;
}

@Injectable()
export class NotificationComposerService {
  private readonly logger = new Logger(NotificationComposerService.name);

  /**
   * Build complete FCM message from notification payload
   */
  buildMessage(payload: NotificationPayload, platform?: 'android' | 'ios' | 'web'): Message {
    const message: Message = {
      notification: {
        title: payload.title,
        body: payload.body,
        ...(payload.imageUrl && { imageUrl: payload.imageUrl }),
      },
      data: payload.data || {},
    };

    // Platform-specific configuration
    if (platform === 'android' || !platform) {
      message.android = this.buildAndroidConfig(payload);
    }

    if (platform === 'ios' || !platform) {
      message.apns = this.buildIOSConfig(payload);
    }

    if (platform === 'web' || !platform) {
      message.webpush = this.buildWebConfig(payload);
    }

    this.validateMessage(message);
    return message;
  }

  /**
   * Build Android-specific configuration
   */
  buildAndroidConfig(payload: NotificationPayload): AndroidConfig {
    const androidConfig: AndroidConfig = {
      priority: payload.priority === 'high' ? 'high' : 'normal',
      ...(payload.ttl && { ttl: payload.ttl * 1000 }), // Convert to milliseconds
      notification: {
        title: payload.title,
        body: payload.body,
        ...(payload.imageUrl && { imageUrl: payload.imageUrl }),
        ...(payload.clickAction && { clickAction: payload.clickAction }),
        sound: 'default',
        channelId: 'default',
      },
    };

    // Merge custom Android config if provided
    if (payload.androidConfig) {
      Object.assign(androidConfig, payload.androidConfig);
      if (payload.androidConfig.notification) {
        Object.assign(androidConfig.notification, payload.androidConfig.notification);
      }
    }

    return androidConfig;
  }

  /**
   * Build iOS-specific configuration
   */
  buildIOSConfig(payload: NotificationPayload): ApnsConfig {
    const apnsConfig: ApnsConfig = {
      headers: {
        'apns-priority': payload.priority === 'high' ? '10' : '5',
        ...(payload.ttl && { 'apns-expiration': String(Math.floor(Date.now() / 1000) + payload.ttl) }),
      },
      payload: {
        aps: {
          alert: {
            title: payload.title,
            body: payload.body,
          },
          sound: 'default',
          badge: 1,
          mutableContent: true,
          contentAvailable: true,
        },
      },
    };

    // Add deep link if provided
    if (payload.deepLink) {
      apnsConfig.payload.aps['url-args'] = [payload.deepLink];
    }

    // Add image if provided
    if (payload.imageUrl) {
      apnsConfig.fcmOptions = {
        imageUrl: payload.imageUrl,
      };
    }

    // Merge custom iOS config if provided
    if (payload.iosConfig) {
      Object.assign(apnsConfig, payload.iosConfig);
      if (payload.iosConfig.payload?.aps) {
        Object.assign(apnsConfig.payload.aps, payload.iosConfig.payload.aps);
      }
    }

    return apnsConfig;
  }

  /**
   * Build Web-specific configuration
   */
  buildWebConfig(payload: NotificationPayload): WebpushConfig {
    const webConfig: WebpushConfig = {
      notification: {
        title: payload.title,
        body: payload.body,
        ...(payload.imageUrl && { image: payload.imageUrl, icon: payload.imageUrl }),
        requireInteraction: false,
        silent: false,
      },
    };

    // Add click action if provided
    if (payload.clickAction || payload.deepLink) {
      webConfig.fcmOptions = {
        link: payload.clickAction || payload.deepLink,
      };
    }

    // Merge custom Web config if provided
    if (payload.webConfig) {
      Object.assign(webConfig, payload.webConfig);
      if (payload.webConfig.notification) {
        Object.assign(webConfig.notification, payload.webConfig.notification);
      }
    }

    return webConfig;
  }

  /**
   * Validate FCM message
   */
  validateMessage(message: Message): void {
    // Check title length
    if (message.notification?.title && message.notification.title.length > 120) {
      throw new BadRequestException('Notification title must be 120 characters or less');
    }

    // Check body length
    if (message.notification?.body && message.notification.body.length > 500) {
      throw new BadRequestException('Notification body must be 500 characters or less');
    }

    // Check data payload size
    if (message.data) {
      const dataSize = JSON.stringify(message.data).length;
      if (dataSize > 4096) {
        throw new BadRequestException('Data payload must be 4KB or less');
      }

      // Ensure all data values are strings
      Object.entries(message.data).forEach(([key, value]) => {
        if (typeof value !== 'string') {
          throw new BadRequestException(`Data value for key "${key}" must be a string`);
        }
      });
    }

    this.logger.debug('Message validation passed');
  }

  /**
   * Preview notification payload
   */
  previewPayload(payload: NotificationPayload, platforms?: ('android' | 'ios' | 'web')[]): {
    android?: Message;
    ios?: Message;
    web?: Message;
  } {
    const preview: any = {};

    const requestedPlatforms = platforms || ['android', 'ios', 'web'];

    if (requestedPlatforms.includes('android')) {
      preview.android = this.buildMessage(payload, 'android');
    }

    if (requestedPlatforms.includes('ios')) {
      preview.ios = this.buildMessage(payload, 'ios');
    }

    if (requestedPlatforms.includes('web')) {
      preview.web = this.buildMessage(payload, 'web');
    }

    return preview;
  }

  /**
   * Convert notification template to payload
   */
  templateToPayload(template: any): NotificationPayload {
    return {
      title: template.title,
      body: template.body,
      imageUrl: template.imageUrl,
      clickAction: template.clickAction,
      deepLink: template.deepLink,
      data: template.data,
      priority: template.priority,
      ttl: template.ttl,
      androidConfig: template.androidConfig,
      iosConfig: template.iosConfig,
      webConfig: template.webConfig,
    };
  }
}
