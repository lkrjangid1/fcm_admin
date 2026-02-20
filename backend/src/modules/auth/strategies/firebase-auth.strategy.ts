import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-firebase-jwt';
import { FirebaseService } from '../../firebase/firebase.service';
import { FirestoreService } from '../../firebase/firestore.service';

export interface UserPayload {
  uid: string;
  email: string;
  role: 'admin' | 'manager' | 'viewer';
  permissions?: string[];
}

@Injectable()
export class FirebaseAuthStrategy extends PassportStrategy(Strategy, 'firebase-jwt') {
  private readonly logger = new Logger(FirebaseAuthStrategy.name);

  constructor(
    private firebaseService: FirebaseService,
    private firestoreService: FirestoreService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    });
  }

  async validate(token: string): Promise<UserPayload> {
    try {
      // Verify Firebase ID token
      const decodedToken = await this.firebaseService.getAuth().verifyIdToken(token);

      // Get user role from Firestore
      const user = await this.firestoreService.read<any>('users', decodedToken.uid);

      if (!user || user.status !== 'active') {
        throw new UnauthorizedException('User not found or inactive');
      }

      // Update last activity
      await this.firestoreService.update(
        'users',
        decodedToken.uid,
        {
          lastActivityAt: new Date(),
        },
      );

      return {
        uid: decodedToken.uid,
        email: decodedToken.email,
        role: user.role,
        permissions: user.permissions || [],
      };
    } catch (error) {
      this.logger.error('Token validation failed', error);
      throw new UnauthorizedException('Invalid token');
    }
  }
}
