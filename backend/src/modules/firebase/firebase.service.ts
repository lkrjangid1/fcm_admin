import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';
import { readFileSync } from 'fs';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private app: admin.app.App;

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    try {
      const serviceAccountPath = this.configService.get<string>('FIREBASE_SERVICE_ACCOUNT_PATH');

      if (serviceAccountPath) {
        // Initialize from service account file
        const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));
        this.app = admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
        });
        this.logger.log('✅ Firebase Admin initialized from service account file');
      } else {
        // Initialize from environment variables
        this.app = admin.initializeApp({
          credential: admin.credential.cert({
            projectId: this.configService.get<string>('FIREBASE_PROJECT_ID'),
            privateKey: this.configService.get<string>('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n'),
            clientEmail: this.configService.get<string>('FIREBASE_CLIENT_EMAIL'),
          }),
        });
        this.logger.log('✅ Firebase Admin initialized from environment variables');
      }
    } catch (error) {
      this.logger.error('❌ Failed to initialize Firebase Admin', error);
      throw error;
    }
  }

  getApp(): admin.app.App {
    return this.app;
  }

  getAuth(): admin.auth.Auth {
    return this.app.auth();
  }

  getFirestore(): admin.firestore.Firestore {
    return this.app.firestore();
  }

  getMessaging(): admin.messaging.Messaging {
    return this.app.messaging();
  }
}
