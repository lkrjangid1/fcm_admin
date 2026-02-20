# Firestore Schema Design - FCM Admin Panel

## Collections Overview

```
/notifications          - Notification templates and drafts
/campaigns             - Campaign execution records
/schedules             - Scheduled notification configurations
/segments              - User segmentation rules
/topics                - FCM topic metadata
/delivery_logs         - Delivery status and analytics
/audit_logs            - System audit trail
/users                 - Admin users and roles
/device_tokens         - Device token registry
```

---

## 1. `/notifications` Collection

**Purpose:** Store notification templates, drafts, and sent notifications

```typescript
interface Notification {
  id: string;                    // Auto-generated document ID
  title: string;                 // Notification title
  body: string;                  // Notification body
  imageUrl?: string;            // Optional image URL

  // Click action / deep link
  clickAction?: string;
  deepLink?: string;

  // Platform-specific overrides
  androidConfig?: {
    priority?: 'normal' | 'high';
    ttl?: number;                // Time to live in seconds
    restrictedPackageName?: string;
    notification?: {
      title?: string;
      body?: string;
      icon?: string;
      color?: string;
      sound?: string;
      tag?: string;
      clickAction?: string;
      imageUrl?: string;
    };
    data?: Record<string, string>;
  };

  iosConfig?: {
    priority?: 'normal' | 'high';
    ttl?: number;
    headers?: Record<string, string>;
    payload?: {
      aps: {
        alert?: {
          title?: string;
          body?: string;
          subtitle?: string;
        };
        badge?: number;
        sound?: string;
        contentAvailable?: boolean;
        mutableContent?: boolean;
        category?: string;
        threadId?: string;
      };
    };
    fcmOptions?: {
      imageUrl?: string;
      analyticsLabel?: string;
    };
  };

  webConfig?: {
    notification?: {
      title?: string;
      body?: string;
      icon?: string;
      badge?: string;
      image?: string;
      vibrate?: number[];
      requireInteraction?: boolean;
      tag?: string;
      renotify?: boolean;
      silent?: boolean;
    };
    fcmOptions?: {
      link?: string;
      analyticsLabel?: string;
    };
    data?: Record<string, string>;
  };

  // Custom data payload
  data?: Record<string, string>;

  // Priority and TTL (default)
  priority?: 'normal' | 'high';
  ttl?: number;

  // Metadata
  status: 'draft' | 'active' | 'archived';
  type: 'template' | 'one-time' | 'scheduled';

  // Audit fields
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;              // User ID
  updatedBy: string;              // User ID

  // Tags for organization
  tags?: string[];
  category?: string;
}
```

**Indexes:**
- `createdBy` + `createdAt` (DESC)
- `status` + `updatedAt` (DESC)
- `type` + `createdAt` (DESC)

---

## 2. `/campaigns` Collection

**Purpose:** Track notification campaigns from creation to delivery

```typescript
interface Campaign {
  id: string;
  name: string;
  description?: string;

  // Reference to notification template
  notificationId: string;

  // Targeting configuration
  targeting: {
    type: 'tokens' | 'topic' | 'condition' | 'segment';

    // For token-based targeting
    tokens?: string[];

    // For topic-based targeting
    topic?: string;

    // For condition-based targeting (FCM condition syntax)
    condition?: string;
    // Example: "'stock-GOOG' in topics || 'stock-NASDAQ' in topics"

    // For segment-based targeting
    segmentId?: string;

    // Estimated audience size
    estimatedAudience?: number;
  };

  // Scheduling
  scheduling: {
    type: 'immediate' | 'scheduled' | 'recurring';
    scheduledAt?: Timestamp;       // For scheduled sends
    scheduleId?: string;           // Reference to schedule document
    timezone?: string;             // IANA timezone
  };

  // Campaign status
  status: 'draft' | 'scheduled' | 'processing' | 'sent' | 'failed' | 'cancelled' | 'paused';

  // Execution metadata
  execution?: {
    startedAt?: Timestamp;
    completedAt?: Timestamp;
    totalTargeted: number;
    totalSent: number;
    totalFailed: number;
    totalSuccess: number;

    // FCM response
    fcmMessageIds?: string[];
    fcmResponses?: Array<{
      messageId?: string;
      error?: {
        code: string;
        message: string;
      };
    }>;

    // Batch processing info
    batchSize: number;
    batchesCompleted: number;
    batchesTotal: number;
  };

  // Retry configuration
  retry?: {
    enabled: boolean;
    maxAttempts: number;
    currentAttempt: number;
    lastRetryAt?: Timestamp;
    nextRetryAt?: Timestamp;
  };

  // Analytics
  analytics?: {
    deliveryRate: number;          // Percentage
    failureRate: number;
    avgDeliveryTime?: number;      // Milliseconds
    topErrors?: Array<{
      code: string;
      count: number;
    }>;
  };

  // Audit fields
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
  updatedBy: string;

  // Manual actions
  cancelledAt?: Timestamp;
  cancelledBy?: string;
  cancelReason?: string;
}
```

**Subcollection:** `/campaigns/{campaignId}/executions`
- Stores each execution attempt for recurring campaigns

**Indexes:**
- `status` + `createdAt` (DESC)
- `createdBy` + `status` + `createdAt` (DESC)
- `scheduling.scheduledAt` (ASC)

---

## 3. `/schedules` Collection

**Purpose:** Manage recurring and scheduled notification dispatch

```typescript
interface Schedule {
  id: string;
  name: string;
  description?: string;

  // Reference to notification template
  notificationId: string;

  // Targeting (same as campaign)
  targeting: {
    type: 'tokens' | 'topic' | 'condition' | 'segment';
    tokens?: string[];
    topic?: string;
    condition?: string;
    segmentId?: string;
  };

  // Schedule configuration
  schedule: {
    type: 'one-time' | 'recurring';

    // For one-time
    scheduledAt?: Timestamp;

    // For recurring
    recurrence?: {
      pattern: 'daily' | 'weekly' | 'monthly' | 'cron';

      // For daily
      timeOfDay?: string;          // "HH:MM" format

      // For weekly
      daysOfWeek?: number[];       // 0-6 (Sunday-Saturday)

      // For monthly
      dayOfMonth?: number;         // 1-31

      // For custom cron
      cronExpression?: string;     // "0 9 * * *"
    };

    timezone: string;              // IANA timezone (e.g., "America/New_York")

    // Execution window
    startDate?: Timestamp;
    endDate?: Timestamp;
  };

  // Execution status
  status: 'active' | 'paused' | 'completed' | 'cancelled';

  // Execution tracking
  execution: {
    lastRunAt?: Timestamp;
    nextRunAt?: Timestamp;
    runCount: number;
    successCount: number;
    failureCount: number;
    lastCampaignId?: string;       // Reference to last created campaign
  };

  // Audit fields
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
  updatedBy: string;

  // Enabled flag
  enabled: boolean;
}
```

**Indexes:**
- `status` + `execution.nextRunAt` (ASC)
- `enabled` + `execution.nextRunAt` (ASC)

---

## 4. `/segments` Collection

**Purpose:** Define user segments for targeted campaigns

```typescript
interface Segment {
  id: string;
  name: string;
  description?: string;

  // Segment rules
  rules: {
    operator: 'AND' | 'OR';
    conditions: Array<{
      field: string;               // e.g., "platform", "country", "appVersion"
      operator: '==' | '!=' | '>' | '<' | '>=' | '<=' | 'in' | 'not-in' | 'contains' | 'startsWith';
      value: any;

      // Examples:
      // { field: "platform", operator: "==", value: "android" }
      // { field: "country", operator: "in", value: ["US", "CA", "UK"] }
      // { field: "appVersion", operator: ">=", value: "2.0.0" }
      // { field: "lastActiveAt", operator: ">", value: Timestamp }
    }>;
  };

  // Estimated audience
  estimatedSize?: number;
  lastCalculatedAt?: Timestamp;

  // Cache of matching tokens (for performance)
  cachedTokens?: string[];
  cacheExpiresAt?: Timestamp;

  // Metadata
  status: 'active' | 'archived';

  // Audit fields
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
  updatedBy: string;

  // Usage statistics
  stats?: {
    campaignsUsed: number;
    lastUsedAt?: Timestamp;
  };
}
```

**Indexes:**
- `status` + `updatedAt` (DESC)
- `createdBy` + `createdAt` (DESC)

---

## 5. `/topics` Collection

**Purpose:** Manage FCM topics and subscriptions

```typescript
interface Topic {
  id: string;                      // Topic name (matches FCM topic)
  displayName: string;
  description?: string;

  // Topic metadata
  category?: string;
  tags?: string[];

  // Subscription stats
  stats: {
    subscriberCount: number;
    lastUpdatedAt: Timestamp;

    // Platform breakdown
    platformBreakdown?: {
      android: number;
      ios: number;
      web: number;
    };
  };

  // Associated campaigns
  recentCampaigns?: Array<{
    campaignId: string;
    sentAt: Timestamp;
    recipientCount: number;
  }>;

  // Status
  status: 'active' | 'archived';

  // Audit fields
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
  updatedBy: string;
}
```

**Subcollection:** `/topics/{topicId}/subscribers`
- Optional: Store subscriber tokens for analytics

---

## 6. `/delivery_logs` Collection

**Purpose:** Track individual notification delivery status

```typescript
interface DeliveryLog {
  id: string;

  // References
  campaignId: string;
  notificationId: string;

  // Recipient info
  recipient: {
    type: 'token' | 'topic' | 'condition';
    token?: string;                // Hashed or last 4 chars for privacy
    topic?: string;
    condition?: string;
  };

  // Delivery status
  status: 'pending' | 'sent' | 'delivered' | 'failed' | 'clicked' | 'dismissed';

  // FCM response
  fcmResponse?: {
    messageId?: string;
    error?: {
      code: string;
      message: string;
      details?: any;
    };
  };

  // Timing
  sentAt?: Timestamp;
  deliveredAt?: Timestamp;
  clickedAt?: Timestamp;

  // Device info (if available)
  deviceInfo?: {
    platform: 'android' | 'ios' | 'web';
    appVersion?: string;
    osVersion?: string;
  };

  // Batch info
  batchId?: string;

  // Created timestamp
  createdAt: Timestamp;
}
```

**Indexes:**
- `campaignId` + `createdAt` (DESC)
- `status` + `createdAt` (DESC)
- `createdAt` (DESC) with TTL for automatic cleanup

**Note:** Use batched writes and consider partitioning by date for scalability

---

## 7. `/audit_logs` Collection

**Purpose:** Immutable audit trail of all system actions

```typescript
interface AuditLog {
  id: string;

  // Action details
  action: 'create' | 'update' | 'delete' | 'send' | 'cancel' | 'pause' | 'resume';
  resource: 'notification' | 'campaign' | 'schedule' | 'segment' | 'topic' | 'user';
  resourceId: string;

  // User context
  userId: string;
  userEmail: string;
  userRole: string;

  // Request details
  ipAddress?: string;
  userAgent?: string;

  // Changes (for updates)
  changes?: {
    before?: any;
    after?: any;
  };

  // Metadata
  metadata?: Record<string, any>;

  // Timestamp (immutable)
  createdAt: Timestamp;

  // Success/failure
  status: 'success' | 'failure';
  errorMessage?: string;
}
```

**Indexes:**
- `userId` + `createdAt` (DESC)
- `resource` + `resourceId` + `createdAt` (DESC)
- `action` + `createdAt` (DESC)

**Security:** Write-only for most users, read for admins only

---

## 8. `/users` Collection

**Purpose:** Admin users and role-based access control

```typescript
interface User {
  id: string;                      // Firebase Auth UID
  email: string;
  displayName?: string;
  photoURL?: string;

  // Role-based access
  role: 'admin' | 'manager' | 'viewer';
  permissions?: string[];          // Granular permissions

  // Roles definition:
  // - admin: Full access to all features
  // - manager: Can create/edit/send campaigns, cannot manage users
  // - viewer: Read-only access to campaigns and analytics

  // Status
  status: 'active' | 'disabled';

  // Last activity
  lastLoginAt?: Timestamp;
  lastActivityAt?: Timestamp;

  // Metadata
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy?: string;              // Admin who created this user
}
```

---

## 9. `/device_tokens` Collection

**Purpose:** Registry of device tokens with metadata

```typescript
interface DeviceToken {
  id: string;                      // The FCM token itself (or hash)
  token: string;                   // The actual FCM token

  // Device information
  platform: 'android' | 'ios' | 'web';
  deviceId?: string;
  deviceName?: string;

  // App information
  appVersion?: string;
  appBuildNumber?: string;

  // User association (if available)
  userId?: string;

  // Location data
  country?: string;
  language?: string;
  timezone?: string;

  // Custom attributes (for segmentation)
  customAttributes?: Record<string, any>;

  // Topics subscribed to
  topics?: string[];

  // Status
  status: 'active' | 'inactive' | 'invalid';

  // Activity tracking
  lastActiveAt?: Timestamp;
  firstSeenAt: Timestamp;

  // Engagement metrics
  metrics?: {
    notificationsSent: number;
    notificationsClicked: number;
    lastNotificationAt?: Timestamp;
  };

  // Metadata
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Indexes:**
- `userId` + `platform` (for user's devices)
- `status` + `lastActiveAt` (for active device queries)
- `platform` + `status` (for segment queries)
- Composite indexes for custom attributes (created as needed)

---

## Subcollections

### `/campaigns/{campaignId}/executions`
For recurring campaigns, track each execution:

```typescript
interface CampaignExecution {
  id: string;
  executedAt: Timestamp;
  status: 'success' | 'failed' | 'partial';
  totalSent: number;
  totalFailed: number;
  fcmMessageIds: string[];
  errors?: Array<{code: string; message: string; count: number}>;
}
```

### `/campaigns/{campaignId}/delivery_batches`
For large campaigns, track batch processing:

```typescript
interface DeliveryBatch {
  id: string;
  batchNumber: number;
  tokens: string[];
  status: 'pending' | 'processing' | 'completed' | 'failed';
  startedAt?: Timestamp;
  completedAt?: Timestamp;
  successCount: number;
  failureCount: number;
}
```

---

## Data Partitioning Strategy

For scalability with millions of devices:

1. **Delivery Logs:** Partition by date
   - `/delivery_logs_2024_01/{logId}`
   - `/delivery_logs_2024_02/{logId}`
   - Implement TTL to auto-delete old logs

2. **Device Tokens:** Shard by hash
   - Use consistent hashing for distribution
   - Optional: Separate collections per platform

3. **Analytics Aggregation:** Daily/monthly rollups
   - `/analytics_daily/{date}`
   - `/analytics_monthly/{month}`

---

## Firestore Security Rules Overview

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }

    function isAdmin() {
      return isAuthenticated() &&
             get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    function isManager() {
      return isAuthenticated() &&
             get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['admin', 'manager'];
    }

    // Users collection - Admin only
    match /users/{userId} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }

    // Notifications - Manager can write, all authenticated can read
    match /notifications/{notificationId} {
      allow read: if isAuthenticated();
      allow create, update: if isManager();
      allow delete: if isAdmin();
    }

    // Campaigns - Manager can write, all authenticated can read
    match /campaigns/{campaignId} {
      allow read: if isAuthenticated();
      allow create, update: if isManager();
      allow delete: if isAdmin();
    }

    // Audit logs - Read-only for admins, write by system
    match /audit_logs/{logId} {
      allow read: if isAdmin();
      allow write: if false; // Server-side only
    }

    // ... similar rules for other collections
  }
}
```

---

## Example Documents

See `EXAMPLE_DOCUMENTS.md` for complete example documents for each collection.

---

## Migration & Seeding

Use Cloud Functions or admin scripts to:
1. Initialize collections with proper indexes
2. Seed sample data for testing
3. Migrate existing FCM topics
4. Import device tokens from existing systems
