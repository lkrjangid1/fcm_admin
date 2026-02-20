# Example Firestore Documents

This document contains example documents for each collection in the FCM Admin Panel.

---

## 1. Notification Template Example

### Simple Notification
```json
{
  "id": "notif_001",
  "title": "Welcome to Our App!",
  "body": "Thank you for installing our app. Get started now!",
  "imageUrl": "https://example.com/images/welcome.png",
  "clickAction": "open_app",
  "deepLink": "myapp://welcome",
  "data": {
    "screen": "welcome",
    "user_type": "new"
  },
  "priority": "high",
  "ttl": 3600,
  "status": "active",
  "type": "template",
  "createdAt": "2024-01-15T10:00:00.000Z",
  "updatedAt": "2024-01-15T10:00:00.000Z",
  "createdBy": "user_admin_001",
  "updatedBy": "user_admin_001",
  "tags": ["welcome", "onboarding"],
  "category": "user-engagement"
}
```

### Platform-Specific Notification
```json
{
  "id": "notif_002",
  "title": "New Message Received",
  "body": "You have a new message from John Doe",
  "imageUrl": "https://example.com/avatars/john.jpg",
  "data": {
    "type": "message",
    "sender_id": "user_123",
    "conversation_id": "conv_456"
  },
  "priority": "high",
  "androidConfig": {
    "priority": "high",
    "ttl": 86400000,
    "notification": {
      "title": "New Message 💬",
      "body": "John Doe: Hey, how are you?",
      "icon": "ic_message",
      "color": "#4CAF50",
      "sound": "message_sound",
      "tag": "messages",
      "clickAction": "OPEN_CONVERSATION",
      "channelId": "messages"
    },
    "data": {
      "click_action": "OPEN_CONVERSATION"
    }
  },
  "iosConfig": {
    "headers": {
      "apns-priority": "10"
    },
    "payload": {
      "aps": {
        "alert": {
          "title": "New Message",
          "body": "John Doe: Hey, how are you?",
          "subtitle": "Direct Message"
        },
        "badge": 1,
        "sound": "message.caf",
        "contentAvailable": true,
        "mutableContent": true,
        "category": "MESSAGE_CATEGORY",
        "threadId": "conv_456"
      }
    },
    "fcmOptions": {
      "imageUrl": "https://example.com/avatars/john.jpg"
    }
  },
  "webConfig": {
    "notification": {
      "title": "New Message",
      "body": "John Doe: Hey, how are you?",
      "icon": "https://example.com/icon.png",
      "badge": "https://example.com/badge.png",
      "image": "https://example.com/avatars/john.jpg",
      "requireInteraction": true,
      "tag": "message_conv_456"
    },
    "fcmOptions": {
      "link": "https://example.com/messages/conv_456"
    }
  },
  "status": "active",
  "type": "template",
  "createdAt": "2024-01-15T11:00:00.000Z",
  "updatedAt": "2024-01-15T11:00:00.000Z",
  "createdBy": "user_admin_001",
  "updatedBy": "user_admin_001"
}
```

---

## 2. Campaign Example

### Immediate Token-Based Campaign
```json
{
  "id": "camp_001",
  "name": "Weekend Sale Announcement",
  "description": "Notify all active users about the weekend sale",
  "notificationId": "notif_003",
  "targeting": {
    "type": "tokens",
    "tokens": [
      "fcm_token_abc123...",
      "fcm_token_def456...",
      "fcm_token_ghi789..."
    ],
    "estimatedAudience": 3
  },
  "scheduling": {
    "type": "immediate",
    "timezone": "America/New_York"
  },
  "status": "sent",
  "execution": {
    "startedAt": "2024-01-20T14:00:00.000Z",
    "completedAt": "2024-01-20T14:02:15.000Z",
    "totalTargeted": 3,
    "totalSent": 3,
    "totalFailed": 0,
    "totalSuccess": 3,
    "fcmMessageIds": [
      "0:1234567890abcdef",
      "0:1234567890abcdeg",
      "0:1234567890abcdeh"
    ],
    "batchSize": 500,
    "batchesCompleted": 1,
    "batchesTotal": 1
  },
  "analytics": {
    "deliveryRate": 100,
    "failureRate": 0,
    "avgDeliveryTime": 135,
    "topErrors": []
  },
  "createdAt": "2024-01-20T13:55:00.000Z",
  "updatedAt": "2024-01-20T14:02:15.000Z",
  "createdBy": "user_manager_001",
  "updatedBy": "user_manager_001"
}
```

### Segment-Based Campaign with Retry
```json
{
  "id": "camp_002",
  "name": "Re-engagement Campaign",
  "description": "Target inactive users to re-engage",
  "notificationId": "notif_004",
  "targeting": {
    "type": "segment",
    "segmentId": "seg_001",
    "estimatedAudience": 15000
  },
  "scheduling": {
    "type": "scheduled",
    "scheduledAt": "2024-01-25T10:00:00.000Z",
    "timezone": "UTC"
  },
  "status": "processing",
  "execution": {
    "startedAt": "2024-01-25T10:00:05.000Z",
    "totalTargeted": 15000,
    "totalSent": 12500,
    "totalFailed": 500,
    "totalSuccess": 12000,
    "batchSize": 500,
    "batchesCompleted": 26,
    "batchesTotal": 30
  },
  "retry": {
    "enabled": true,
    "maxAttempts": 3,
    "currentAttempt": 1,
    "lastRetryAt": null,
    "nextRetryAt": null
  },
  "createdAt": "2024-01-24T15:00:00.000Z",
  "updatedAt": "2024-01-25T10:15:00.000Z",
  "createdBy": "user_manager_002",
  "updatedBy": "user_manager_002"
}
```

### Topic-Based Campaign
```json
{
  "id": "camp_003",
  "name": "Breaking News Alert",
  "description": "Send breaking news to all subscribers",
  "notificationId": "notif_005",
  "targeting": {
    "type": "topic",
    "topic": "news_alerts"
  },
  "scheduling": {
    "type": "immediate"
  },
  "status": "sent",
  "execution": {
    "startedAt": "2024-01-22T16:30:00.000Z",
    "completedAt": "2024-01-22T16:30:05.000Z",
    "totalTargeted": 1,
    "totalSent": 1,
    "totalFailed": 0,
    "totalSuccess": 1,
    "fcmMessageIds": ["0:1234567890abcxyz"],
    "batchSize": 1,
    "batchesCompleted": 1,
    "batchesTotal": 1
  },
  "analytics": {
    "deliveryRate": 100,
    "failureRate": 0,
    "avgDeliveryTime": 5
  },
  "createdAt": "2024-01-22T16:29:45.000Z",
  "updatedAt": "2024-01-22T16:30:05.000Z",
  "createdBy": "user_admin_001",
  "updatedBy": "user_admin_001"
}
```

---

## 3. Schedule Example

### Daily Recurring Schedule
```json
{
  "id": "sched_001",
  "name": "Daily Morning Reminder",
  "description": "Send daily reminder at 9 AM",
  "notificationId": "notif_006",
  "targeting": {
    "type": "topic",
    "topic": "daily_users"
  },
  "schedule": {
    "type": "recurring",
    "recurrence": {
      "pattern": "daily",
      "timeOfDay": "09:00"
    },
    "timezone": "America/New_York",
    "startDate": "2024-01-01T00:00:00.000Z",
    "endDate": "2024-12-31T23:59:59.000Z"
  },
  "status": "active",
  "execution": {
    "lastRunAt": "2024-01-20T14:00:00.000Z",
    "nextRunAt": "2024-01-21T14:00:00.000Z",
    "runCount": 20,
    "successCount": 19,
    "failureCount": 1,
    "lastCampaignId": "camp_daily_020"
  },
  "enabled": true,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-20T14:00:05.000Z",
  "createdBy": "user_admin_001",
  "updatedBy": "user_admin_001"
}
```

### Weekly Schedule
```json
{
  "id": "sched_002",
  "name": "Weekly Newsletter",
  "description": "Send newsletter every Monday and Friday at 10 AM",
  "notificationId": "notif_007",
  "targeting": {
    "type": "segment",
    "segmentId": "seg_newsletter_subscribers"
  },
  "schedule": {
    "type": "recurring",
    "recurrence": {
      "pattern": "weekly",
      "daysOfWeek": [1, 5],
      "timeOfDay": "10:00"
    },
    "timezone": "UTC",
    "startDate": "2024-01-01T00:00:00.000Z"
  },
  "status": "active",
  "execution": {
    "lastRunAt": "2024-01-19T10:00:00.000Z",
    "nextRunAt": "2024-01-22T10:00:00.000Z",
    "runCount": 8,
    "successCount": 8,
    "failureCount": 0,
    "lastCampaignId": "camp_newsletter_008"
  },
  "enabled": true,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-19T10:00:05.000Z",
  "createdBy": "user_manager_001",
  "updatedBy": "user_manager_001"
}
```

### Cron-Based Schedule
```json
{
  "id": "sched_003",
  "name": "Custom Schedule",
  "description": "Send notification at specific times using cron",
  "notificationId": "notif_008",
  "targeting": {
    "type": "tokens",
    "tokens": ["fcm_token_special_001"]
  },
  "schedule": {
    "type": "recurring",
    "recurrence": {
      "pattern": "cron",
      "cronExpression": "0 9,12,18 * * *"
    },
    "timezone": "America/Los_Angeles"
  },
  "status": "active",
  "execution": {
    "lastRunAt": "2024-01-20T17:00:00.000Z",
    "nextRunAt": "2024-01-21T01:00:00.000Z",
    "runCount": 60,
    "successCount": 58,
    "failureCount": 2
  },
  "enabled": true,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-20T17:00:05.000Z",
  "createdBy": "user_admin_001",
  "updatedBy": "user_admin_001"
}
```

---

## 4. Segment Example

### Platform-Based Segment
```json
{
  "id": "seg_001",
  "name": "Android Users",
  "description": "All active Android users",
  "rules": {
    "operator": "AND",
    "conditions": [
      {
        "field": "platform",
        "operator": "==",
        "value": "android"
      },
      {
        "field": "status",
        "operator": "==",
        "value": "active"
      }
    ]
  },
  "estimatedSize": 45000,
  "lastCalculatedAt": "2024-01-20T12:00:00.000Z",
  "cachedTokens": null,
  "cacheExpiresAt": null,
  "status": "active",
  "createdAt": "2024-01-10T10:00:00.000Z",
  "updatedAt": "2024-01-20T12:00:00.000Z",
  "createdBy": "user_manager_001",
  "updatedBy": "user_manager_001",
  "stats": {
    "campaignsUsed": 5,
    "lastUsedAt": "2024-01-20T10:00:00.000Z"
  }
}
```

### Complex Segment
```json
{
  "id": "seg_002",
  "name": "Inactive Premium Users",
  "description": "Premium users who haven't been active in 7 days",
  "rules": {
    "operator": "AND",
    "conditions": [
      {
        "field": "customAttributes.subscription",
        "operator": "==",
        "value": "premium"
      },
      {
        "field": "lastActiveAt",
        "operator": "<",
        "value": "2024-01-13T00:00:00.000Z"
      },
      {
        "field": "status",
        "operator": "==",
        "value": "active"
      }
    ]
  },
  "estimatedSize": 1200,
  "lastCalculatedAt": "2024-01-20T14:00:00.000Z",
  "status": "active",
  "createdAt": "2024-01-15T09:00:00.000Z",
  "updatedAt": "2024-01-20T14:00:00.000Z",
  "createdBy": "user_manager_002",
  "updatedBy": "user_manager_002"
}
```

### Geographic Segment
```json
{
  "id": "seg_003",
  "name": "US Users",
  "description": "Users in the United States",
  "rules": {
    "operator": "AND",
    "conditions": [
      {
        "field": "country",
        "operator": "==",
        "value": "US"
      },
      {
        "field": "status",
        "operator": "==",
        "value": "active"
      }
    ]
  },
  "estimatedSize": 28000,
  "lastCalculatedAt": "2024-01-20T15:00:00.000Z",
  "status": "active",
  "createdAt": "2024-01-05T10:00:00.000Z",
  "updatedAt": "2024-01-20T15:00:00.000Z",
  "createdBy": "user_admin_001",
  "updatedBy": "user_admin_001"
}
```

---

## 5. Topic Example

```json
{
  "id": "news_alerts",
  "displayName": "Breaking News Alerts",
  "description": "Get notified about breaking news",
  "category": "news",
  "tags": ["news", "alerts", "breaking"],
  "stats": {
    "subscriberCount": 125000,
    "lastUpdatedAt": "2024-01-20T16:00:00.000Z",
    "platformBreakdown": {
      "android": 75000,
      "ios": 45000,
      "web": 5000
    }
  },
  "recentCampaigns": [
    {
      "campaignId": "camp_003",
      "sentAt": "2024-01-22T16:30:00.000Z",
      "recipientCount": 125000
    },
    {
      "campaignId": "camp_news_002",
      "sentAt": "2024-01-21T08:15:00.000Z",
      "recipientCount": 124500
    }
  ],
  "status": "active",
  "createdAt": "2023-12-01T00:00:00.000Z",
  "updatedAt": "2024-01-22T16:30:00.000Z",
  "createdBy": "user_admin_001",
  "updatedBy": "user_admin_001"
}
```

---

## 6. Delivery Log Example

### Successful Delivery
```json
{
  "id": "log_001",
  "campaignId": "camp_001",
  "notificationId": "notif_003",
  "recipient": {
    "type": "token",
    "token": "****abc123"
  },
  "status": "sent",
  "fcmResponse": {
    "messageId": "0:1234567890abcdef"
  },
  "sentAt": "2024-01-20T14:00:30.000Z",
  "deviceInfo": {
    "platform": "android",
    "appVersion": "2.5.1",
    "osVersion": "13"
  },
  "createdAt": "2024-01-20T14:00:30.000Z"
}
```

### Failed Delivery
```json
{
  "id": "log_002",
  "campaignId": "camp_002",
  "notificationId": "notif_004",
  "recipient": {
    "type": "token",
    "token": "****invalid"
  },
  "status": "failed",
  "fcmResponse": {
    "error": {
      "code": "messaging/invalid-registration-token",
      "message": "The registration token is not a valid FCM registration token"
    }
  },
  "sentAt": "2024-01-25T10:05:12.000Z",
  "createdAt": "2024-01-25T10:05:12.000Z"
}
```

---

## 7. Device Token Example

```json
{
  "id": "token_001",
  "token": "fcm_token_abc123def456ghi789...",
  "platform": "android",
  "deviceId": "device_unique_id_123",
  "deviceName": "Samsung Galaxy S21",
  "appVersion": "2.5.1",
  "appBuildNumber": "251",
  "userId": "user_123456",
  "country": "US",
  "language": "en",
  "timezone": "America/New_York",
  "customAttributes": {
    "subscription": "premium",
    "user_type": "power_user",
    "interests": ["tech", "news", "sports"]
  },
  "topics": ["news_alerts", "tech_updates", "premium_offers"],
  "status": "active",
  "lastActiveAt": "2024-01-20T15:30:00.000Z",
  "firstSeenAt": "2023-06-15T10:00:00.000Z",
  "metrics": {
    "notificationsSent": 342,
    "notificationsClicked": 156,
    "lastNotificationAt": "2024-01-20T09:00:00.000Z"
  },
  "createdAt": "2023-06-15T10:00:00.000Z",
  "updatedAt": "2024-01-20T15:30:00.000Z"
}
```

---

## 8. User Example

```json
{
  "id": "user_admin_001",
  "email": "admin@example.com",
  "displayName": "John Admin",
  "photoURL": "https://example.com/avatars/admin.jpg",
  "role": "admin",
  "permissions": [
    "notifications.create",
    "notifications.edit",
    "notifications.delete",
    "campaigns.create",
    "campaigns.execute",
    "users.manage"
  ],
  "status": "active",
  "lastLoginAt": "2024-01-20T08:00:00.000Z",
  "lastActivityAt": "2024-01-20T16:45:00.000Z",
  "createdAt": "2023-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-20T16:45:00.000Z",
  "createdBy": "system"
}
```

---

## 9. Audit Log Example

```json
{
  "id": "audit_001",
  "action": "send",
  "resource": "campaign",
  "resourceId": "camp_001",
  "userId": "user_manager_001",
  "userEmail": "manager@example.com",
  "userRole": "manager",
  "ipAddress": "203.0.113.45",
  "userAgent": "Mozilla/5.0 ...",
  "changes": {
    "before": {
      "status": "draft"
    },
    "after": {
      "status": "processing"
    }
  },
  "metadata": {
    "campaignName": "Weekend Sale Announcement",
    "targetType": "tokens",
    "estimatedRecipients": 3
  },
  "createdAt": "2024-01-20T14:00:00.000Z",
  "status": "success"
}
```

---

## 10. Analytics Daily Example

```json
{
  "id": "camp_001_2024-01-20",
  "campaignId": "camp_001",
  "date": "2024-01-20",
  "totalSent": 3,
  "totalFailed": 0,
  "totalSuccess": 3,
  "deliveryRate": 100,
  "topErrors": [],
  "createdAt": "2024-01-21T00:00:00.000Z"
}
```

---

## FCM Message Payload Examples

### Basic Notification
```json
{
  "notification": {
    "title": "Hello!",
    "body": "This is a test notification"
  },
  "token": "fcm_token_here"
}
```

### Notification with Data
```json
{
  "notification": {
    "title": "New Order",
    "body": "You have a new order #12345"
  },
  "data": {
    "order_id": "12345",
    "type": "new_order",
    "click_action": "open_order"
  },
  "token": "fcm_token_here"
}
```

### Platform-Specific
```json
{
  "notification": {
    "title": "Platform-Specific",
    "body": "Different on each platform"
  },
  "android": {
    "priority": "high",
    "notification": {
      "icon": "ic_notification",
      "color": "#FF5722",
      "sound": "custom_sound"
    }
  },
  "apns": {
    "headers": {
      "apns-priority": "10"
    },
    "payload": {
      "aps": {
        "alert": {
          "title": "iOS Title",
          "body": "iOS Body"
        },
        "badge": 42,
        "sound": "default"
      }
    }
  },
  "webpush": {
    "notification": {
      "icon": "https://example.com/icon.png",
      "requireInteraction": true
    },
    "fcmOptions": {
      "link": "https://example.com"
    }
  },
  "token": "fcm_token_here"
}
```

---

These examples demonstrate the structure and content of documents in each Firestore collection, as well as the FCM message payloads that would be sent.
