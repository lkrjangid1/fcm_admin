import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { FirebaseService } from './firebase.service';
import {
  Message,
  MulticastMessage,
  BatchResponse,
  MessagingTopicManagementResponse,
  Messaging,
} from 'firebase-admin/messaging';

export interface FCMResponse {
  messageId?: string;
  success: boolean;
  error?: {
    code: string;
    message: string;
  };
}

@Injectable()
export class FCMService {
  private readonly logger = new Logger(FCMService.name);
  private messaging: Messaging;

  constructor(private firebaseService: FirebaseService) {
    this.messaging = this.firebaseService.getMessaging();
  }

  /**
   * Send notification to a single token
   */
  async sendToToken(token: string, message: Message): Promise<FCMResponse> {
    try {
      const messageId = await this.messaging.send({
        ...message,
        token,
      });

      this.logger.debug(`Sent message to token: ${messageId}`);
      return {
        messageId,
        success: true,
      };
    } catch (error) {
      this.logger.error('Error sending to token', error);
      return {
        success: false,
        error: {
          code: error.code || 'UNKNOWN_ERROR',
          message: error.message,
        },
      };
    }
  }

  /**
   * Send notification to multiple tokens (batch)
   */
  async sendToTokens(tokens: string[], message: MulticastMessage): Promise<BatchResponse> {
    try {
      if (tokens.length === 0) {
        throw new BadRequestException('No tokens provided');
      }

      if (tokens.length > 500) {
        throw new BadRequestException('Maximum 500 tokens allowed per batch');
      }

      const response = await this.messaging.sendEachForMulticast({
        ...message,
        tokens,
      });

      this.logger.debug(
        `Batch send: ${response.successCount} succeeded, ${response.failureCount} failed`,
      );

      return response;
    } catch (error) {
      this.logger.error('Error sending to tokens', error);
      throw error;
    }
  }

  /**
   * Send notification to a topic
   */
  async sendToTopic(topic: string, message: Message): Promise<string> {
    try {
      const messageId = await this.messaging.send({
        ...message,
        topic,
      });

      this.logger.debug(`Sent message to topic ${topic}: ${messageId}`);
      return messageId;
    } catch (error) {
      this.logger.error(`Error sending to topic ${topic}`, error);
      throw error;
    }
  }

  /**
   * Send notification based on condition
   */
  async sendToCondition(condition: string, message: Message): Promise<string> {
    try {
      const messageId = await this.messaging.send({
        ...message,
        condition,
      });

      this.logger.debug(`Sent message to condition: ${messageId}`);
      return messageId;
    } catch (error) {
      this.logger.error('Error sending to condition', error);
      throw error;
    }
  }

  /**
   * Subscribe tokens to a topic
   */
  async subscribeToTopic(
    tokens: string[],
    topic: string,
  ): Promise<MessagingTopicManagementResponse> {
    try {
      if (tokens.length === 0) {
        throw new BadRequestException('No tokens provided');
      }

      const response = await this.messaging.subscribeToTopic(tokens, topic);

      this.logger.debug(
        `Subscribe to topic ${topic}: ${response.successCount} succeeded, ${response.failureCount} failed`,
      );

      return response;
    } catch (error) {
      this.logger.error(`Error subscribing to topic ${topic}`, error);
      throw error;
    }
  }

  /**
   * Unsubscribe tokens from a topic
   */
  async unsubscribeFromTopic(
    tokens: string[],
    topic: string,
  ): Promise<MessagingTopicManagementResponse> {
    try {
      if (tokens.length === 0) {
        throw new BadRequestException('No tokens provided');
      }

      const response = await this.messaging.unsubscribeFromTopic(tokens, topic);

      this.logger.debug(
        `Unsubscribe from topic ${topic}: ${response.successCount} succeeded, ${response.failureCount} failed`,
      );

      return response;
    } catch (error) {
      this.logger.error(`Error unsubscribing from topic ${topic}`, error);
      throw error;
    }
  }

  /**
   * Validate FCM token
   */
  async validateToken(token: string): Promise<boolean> {
    try {
      // Send a dry run message to validate the token
      await this.messaging.send(
        {
          token,
          data: { test: 'validation' },
        },
        true, // dryRun = true
      );
      return true;
    } catch (error) {
      this.logger.debug(`Token validation failed: ${error.code}`);
      return false;
    }
  }

  /**
   * Process batch response and categorize errors
   */
  processBatchResponse(response: BatchResponse): {
    succeeded: string[];
    failed: Array<{ token: string; error: { code: string; message: string } }>;
  } {
    const succeeded: string[] = [];
    const failed: Array<{ token: string; error: { code: string; message: string } }> = [];

    response.responses.forEach((resp, idx) => {
      if (resp.success) {
        succeeded.push(resp.messageId);
      } else {
        failed.push({
          token: `token_${idx}`, // Would be actual token in real implementation
          error: {
            code: resp.error?.code || 'UNKNOWN_ERROR',
            message: resp.error?.message || 'Unknown error occurred',
          },
        });
      }
    });

    return { succeeded, failed };
  }

  /**
   * Check if error is due to invalid registration token
   */
  isInvalidTokenError(errorCode: string): boolean {
    const invalidTokenCodes = [
      'messaging/invalid-registration-token',
      'messaging/registration-token-not-registered',
      'messaging/invalid-argument',
    ];
    return invalidTokenCodes.includes(errorCode);
  }

  /**
   * Check if error is retriable
   */
  isRetriableError(errorCode: string): boolean {
    const retriableErrorCodes = [
      'messaging/internal-error',
      'messaging/server-unavailable',
      'messaging/timeout',
      'messaging/quota-exceeded',
    ];
    return retriableErrorCodes.includes(errorCode);
  }
}
