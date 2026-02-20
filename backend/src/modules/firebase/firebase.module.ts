import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FirebaseService } from './firebase.service';
import { FirestoreService } from './firestore.service';
import { FCMService } from './fcm.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [FirebaseService, FirestoreService, FCMService],
  exports: [FirebaseService, FirestoreService, FCMService],
})
export class FirebaseModule {}
