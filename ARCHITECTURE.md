# FCM Admin Panel - System Architecture

## High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                         FRONTEND LAYER                            │
│                    (React/Next.js + Tailwind)                     │
│                                                                    │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌───────────┐ │
│  │ Notification│  │  Campaign  │  │  Schedule  │  │ Analytics │ │
│  │  Composer  │  │  Manager   │  │  Manager   │  │ Dashboard │ │
│  └────────────┘  └────────────┘  └────────────┘  └───────────┘ │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌───────────┐ │
│  │   Topic    │  │  Segment   │  │    User    │  │   Logs    │ │
│  │  Manager   │  │  Builder   │  │   Manager  │  │  Viewer   │ │
│  └────────────┘  └────────────┘  └────────────┘  └───────────┘ │
└──────────────────────────────────────────────────────────────────┘
                              │
                              │ REST API / GraphQL
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│                        API GATEWAY LAYER                          │
│                       (NestJS Backend API)                        │
│                                                                    │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                   Authentication Middleware                 │ │
│  │               (Firebase Auth + JWT Validation)              │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                    │
│  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌──────────┐    │
│  │Notification│  │ Campaign  │  │ Schedule  │  │ Segment  │    │
│  │   Module  │  │  Module   │  │  Module   │  │  Module  │    │
│  └───────────┘  └───────────┘  └───────────┘  └──────────┘    │
│  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌──────────┐    │
│  │   Topic   │  │ Analytics │  │   User    │  │   Audit  │    │
│  │  Module   │  │  Module   │  │  Module   │  │  Module  │    │
│  └───────────┘  └───────────┘  └───────────┘  └──────────┘    │
└──────────────────────────────────────────────────────────────────┘
         │                │                │               │
         │                │                │               │
         ▼                ▼                ▼               ▼
┌──────────────────────────────────────────────────────────────────┐
│                      SERVICE LAYER                                │
│                                                                    │
│  ┌────────────────────┐  ┌────────────────────┐                 │
│  │  FCM Service       │  │  Firestore Service │                 │
│  │  - Send messages   │  │  - CRUD operations │                 │
│  │  - Topic mgmt      │  │  - Transactions    │                 │
│  │  - Token mgmt      │  │  - Batch writes    │                 │
│  └────────────────────┘  └────────────────────┘                 │
│  ┌────────────────────┐  ┌────────────────────┐                 │
│  │ Segmentation       │  │  Notification      │                 │
│  │ Engine             │  │  Composer          │                 │
│  │ - Query builder    │  │  - Payload builder │                 │
│  │ - Token resolver   │  │  - Validation      │                 │
│  └────────────────────┘  └────────────────────┘                 │
│  ┌────────────────────┐  ┌────────────────────┐                 │
│  │ Analytics Service  │  │  Audit Service     │                 │
│  │ - Aggregation      │  │  - Logging         │                 │
│  │ - Reporting        │  │  - Compliance      │                 │
│  └────────────────────┘  └────────────────────┘                 │
└──────────────────────────────────────────────────────────────────┘
                              │
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│                     WORKER / SCHEDULER LAYER                      │
│                          (BullMQ)                                 │
│                                                                    │
│  ┌────────────────────┐  ┌────────────────────┐                 │
│  │  Schedule Worker   │  │  Campaign Worker   │                 │
│  │  - Cron processor  │  │  - Batch processor │                 │
│  │  - Time zones      │  │  - Rate limiting   │                 │
│  │  - Trigger jobs    │  │  - Retry logic     │                 │
│  └────────────────────┘  └────────────────────┘                 │
│  ┌────────────────────┐  ┌────────────────────┐                 │
│  │  Delivery Worker   │  │  Analytics Worker  │                 │
│  │  - Send to FCM     │  │  - Log aggregation │                 │
│  │  - Track status    │  │  - Daily rollups   │                 │
│  │  - Error handling  │  │  - Cleanup old logs│                 │
│  └────────────────────┘  └────────────────────┘                 │
└──────────────────────────────────────────────────────────────────┘
         │                │                │               │
         │                │                │               │
         ▼                ▼                ▼               ▼
┌──────────────────────────────────────────────────────────────────┐
│                    DATA & EXTERNAL SERVICES                       │
│                                                                    │
│  ┌────────────────────┐  ┌────────────────────┐                 │
│  │   Firebase         │  │   Firebase FCM     │                 │
│  │   Firestore        │  │                    │                 │
│  │   (Primary DB)     │  │   - Send API       │                 │
│  │                    │  │   - Topics API     │                 │
│  │  - notifications   │  │   - Tokens API     │                 │
│  │  - campaigns       │  │                    │                 │
│  │  - schedules       │  └────────────────────┘                 │
│  │  - segments        │                                          │
│  │  - topics          │  ┌────────────────────┐                 │
│  │  - delivery_logs   │  │   Redis            │                 │
│  │  - audit_logs      │  │   (BullMQ Queue)   │                 │
│  │  - users           │  │                    │                 │
│  │  - device_tokens   │  │   - Job queues     │                 │
│  └────────────────────┘  │   - Job state      │                 │
│                          │   - Caching        │                 │
│  ┌────────────────────┐  └────────────────────┘                 │
│  │  Firebase Auth     │                                          │
│  │  - User auth       │  ┌────────────────────┐                 │
│  │  - JWT tokens      │  │   Optional:        │                 │
│  │  - Role claims     │  │   - Monitoring     │                 │
│  └────────────────────┘  │   - Logging (ELK)  │                 │
│                          │   - Metrics        │                 │
│                          └────────────────────┘                 │
└──────────────────────────────────────────────────────────────────┘
```

---

## Component Breakdown

### 1. Frontend Layer (React/Next.js)

**Technology Stack:**
- Next.js 14+ (App Router)
- React 18+
- Tailwind CSS
- shadcn/ui components
- Firebase SDK (Auth + Firestore real-time)
- React Query / SWR for data fetching
- Zustand for state management

**Key Features:**
- Server-side rendering for initial load
- Real-time updates via Firestore listeners
- Responsive design for desktop/tablet
- Role-based UI rendering
- Form validation with Zod/Yup
- Rich text editor for notification body
- Code editor for JSON payload preview
- Date/time pickers with timezone support

---

### 2. API Gateway Layer (NestJS)

**Technology Stack:**
- NestJS (Node.js framework)
- Express (underlying HTTP server)
- TypeScript
- Class-validator for DTO validation
- Passport.js for authentication
- Swagger/OpenAPI documentation

**Modules:**

#### a. Authentication Module
- Firebase Auth token verification
- JWT parsing and validation
- Role-based guards (Admin, Manager, Viewer)
- API key authentication for external integrations

#### b. Notification Module
- CRUD operations for notification templates
- Draft management
- Platform-specific payload generation
- Payload validation

#### c. Campaign Module
- Campaign creation and management
- Campaign execution orchestration
- Status tracking
- Batch processing coordination

#### d. Schedule Module
- Schedule CRUD operations
- Cron expression validation
- Timezone handling
- Next run calculation

#### e. Segment Module
- Segment definition management
- Rule validation
- Audience size estimation
- Token resolution

#### f. Topic Module
- Topic CRUD operations
- Subscription management
- Subscriber count tracking

#### g. Analytics Module
- Delivery statistics
- Campaign performance metrics
- Export functionality (CSV/JSON)
- Real-time dashboards

#### h. User Module
- User management
- Role assignment
- Permission validation

#### i. Audit Module
- Audit log creation
- Audit log querying
- Compliance reporting

---

### 3. Service Layer

**Core Services:**

#### FCM Service
```typescript
class FCMService {
  // Send notification to tokens
  sendToTokens(tokens: string[], payload: NotificationPayload): Promise<BatchResponse>

  // Send to topic
  sendToTopic(topic: string, payload: NotificationPayload): Promise<string>

  // Send to condition
  sendToCondition(condition: string, payload: NotificationPayload): Promise<string>

  // Subscribe tokens to topic
  subscribeToTopic(tokens: string[], topic: string): Promise<BatchResponse>

  // Unsubscribe tokens from topic
  unsubscribeFromTopic(tokens: string[], topic: string): Promise<BatchResponse>

  // Validate token
  validateToken(token: string): Promise<boolean>
}
```

#### Firestore Service
```typescript
class FirestoreService {
  // Generic CRUD operations with type safety
  create<T>(collection: string, data: T): Promise<string>
  read<T>(collection: string, id: string): Promise<T>
  update<T>(collection: string, id: string, data: Partial<T>): Promise<void>
  delete(collection: string, id: string): Promise<void>

  // Batch operations
  batchWrite(operations: BatchOperation[]): Promise<void>

  // Query operations
  query<T>(collection: string, filters: QueryFilter[]): Promise<T[]>

  // Transactions
  runTransaction<T>(updateFunction: (transaction: Transaction) => Promise<T>): Promise<T>
}
```

#### Segmentation Engine
```typescript
class SegmentationService {
  // Resolve segment to tokens
  resolveSegment(segmentId: string): Promise<string[]>

  // Calculate audience size
  estimateAudienceSize(segment: Segment): Promise<number>

  // Validate segment rules
  validateSegmentRules(rules: SegmentRules): boolean

  // Query device tokens based on rules
  queryDeviceTokens(rules: SegmentRules): Promise<string[]>
}
```

#### Notification Composer
```typescript
class NotificationComposer {
  // Build FCM payload from notification template
  buildPayload(notification: Notification, platform?: Platform): Message

  // Validate payload
  validatePayload(payload: Message): ValidationResult

  // Build platform-specific payload
  buildAndroidPayload(notification: Notification): AndroidConfig
  buildIOSPayload(notification: Notification): ApnsConfig
  buildWebPayload(notification: Notification): WebpushConfig
}
```

---

### 4. Worker / Scheduler Layer (BullMQ)

**Technology Stack:**
- BullMQ (Redis-based queue)
- Redis 6+
- Node-cron for scheduling

**Workers:**

#### Schedule Worker
```typescript
class ScheduleWorker {
  // Poll for due schedules
  async processDueSchedules(): Promise<void> {
    // 1. Query schedules where nextRunAt <= now
    // 2. Create campaign for each schedule
    // 3. Queue campaign job
    // 4. Update schedule nextRunAt
  }

  // Calculate next run time
  calculateNextRun(schedule: Schedule): Date

  // Handle timezone conversion
  convertTimezone(time: string, timezone: string): Date
}
```

#### Campaign Worker
```typescript
class CampaignWorker {
  // Process campaign job
  async processCampaign(campaignId: string): Promise<void> {
    // 1. Fetch campaign details
    // 2. Resolve targeting (tokens/topic/segment)
    // 3. Split into batches
    // 4. Queue delivery jobs
    // 5. Update campaign status
  }

  // Batch tokens for rate limiting
  createBatches(tokens: string[], batchSize: number): string[][]

  // Handle retry logic
  async retryFailedCampaign(campaignId: string): Promise<void>
}
```

#### Delivery Worker
```typescript
class DeliveryWorker {
  // Process delivery batch
  async processDeliveryBatch(batch: DeliveryBatch): Promise<void> {
    // 1. Build FCM payload
    // 2. Send to FCM
    // 3. Parse response
    // 4. Log delivery status
    // 5. Handle errors (invalid tokens, etc.)
  }

  // Rate limiting
  private rateLimiter: RateLimiter

  // Error categorization
  categorizeError(error: FirebaseError): ErrorCategory
}
```

#### Analytics Worker
```typescript
class AnalyticsWorker {
  // Aggregate delivery logs daily
  async aggregateDaily(): Promise<void> {
    // Roll up delivery_logs into daily summaries
  }

  // Clean up old logs
  async cleanupOldLogs(): Promise<void> {
    // Delete logs older than retention period
  }

  // Update campaign analytics
  async updateCampaignAnalytics(campaignId: string): Promise<void>
}
```

---

## Data Flow Diagrams

### Flow 1: Send Immediate Campaign

```
User → Frontend: Create campaign
Frontend → API: POST /campaigns
API → Firestore: Save campaign document
API → BullMQ: Queue campaign job
API → Frontend: Return campaign ID
BullMQ → Campaign Worker: Process job
Campaign Worker → Segmentation: Resolve targets
Campaign Worker → BullMQ: Queue delivery batches
Delivery Worker → FCM: Send notifications
Delivery Worker → Firestore: Log results
Delivery Worker → Campaign Worker: Update status
Campaign Worker → Firestore: Update campaign
Frontend ← Firestore: Real-time updates
```

### Flow 2: Scheduled Notification

```
Schedule Worker (Cron): Check due schedules
Schedule Worker → Firestore: Query schedules
Firestore → Schedule Worker: Return due schedules
Schedule Worker → Campaign Worker: Create campaigns
Campaign Worker → Delivery Worker: Queue batches
Delivery Worker → FCM: Send notifications
Delivery Worker → Firestore: Log results
Schedule Worker → Firestore: Update nextRunAt
```

### Flow 3: Segment-Based Campaign

```
User → Frontend: Create segment
Frontend → API: POST /segments
API → Segmentation Engine: Validate rules
API → Firestore: Save segment
User → Frontend: Create campaign with segment
Frontend → API: POST /campaigns
Campaign Worker → Segmentation Engine: Resolve segment
Segmentation Engine → Firestore: Query device_tokens
Segmentation Engine → Campaign Worker: Return tokens
Campaign Worker → Delivery Worker: Queue batches
Delivery Worker → FCM: Send to tokens
```

---

## Scalability Considerations

### Handling Millions of Devices

1. **Batch Processing:**
   - Process 500-1000 tokens per batch
   - Parallel worker instances
   - Rate limiting per FCM quota (600k/minute)

2. **Database Optimization:**
   - Composite indexes for common queries
   - Partition delivery logs by date
   - Use subcollections for large datasets
   - Implement read replicas (if using Cloud Firestore)

3. **Caching Strategy:**
   - Cache segment results (with TTL)
   - Cache notification templates
   - Cache user roles and permissions
   - Use Redis for hot data

4. **Queue Management:**
   - Priority queues (immediate > scheduled)
   - Separate queues per priority
   - Dead letter queue for failed jobs
   - Job deduplication

5. **Horizontal Scaling:**
   - Stateless API servers (scale horizontally)
   - Multiple worker instances
   - Load balancer for API
   - Distributed worker pool

6. **Monitoring & Alerting:**
   - Queue depth monitoring
   - Worker health checks
   - FCM quota monitoring
   - Error rate alerts
   - Delivery rate tracking

---

## Security Architecture

### Authentication Flow

```
User → Frontend: Login
Frontend → Firebase Auth: Authenticate
Firebase Auth → Frontend: ID Token
Frontend → API: Request + ID Token
API → Firebase Admin: Verify token
Firebase Admin → API: Decoded token
API → Firestore: Get user role
API: Check permissions
API → Frontend: Response
```

### Authorization Layers

1. **Network Level:**
   - HTTPS only
   - CORS configuration
   - Rate limiting (per IP/user)
   - DDoS protection

2. **Application Level:**
   - JWT token validation
   - Role-based access control (RBAC)
   - Resource-level permissions
   - API key validation (for external)

3. **Data Level:**
   - Firestore Security Rules
   - Field-level access control
   - Immutable audit logs
   - Encrypted sensitive data

### Firestore Security Rules

```javascript
// Notifications: Managers can write
match /notifications/{notificationId} {
  allow read: if isAuthenticated();
  allow create, update: if isManager();
  allow delete: if isAdmin();
}

// Campaigns: Managers can write
match /campaigns/{campaignId} {
  allow read: if isAuthenticated();
  allow create, update: if isManager();
  allow delete: if isAdmin();
}

// Audit logs: Admin read-only
match /audit_logs/{logId} {
  allow read: if isAdmin();
  allow write: if false; // Server-side only
}
```

---

## Deployment Architecture

### Docker Container Structure

```
fcm-admin-panel/
├── docker-compose.yml
├── api/
│   ├── Dockerfile
│   └── ... (NestJS app)
├── workers/
│   ├── Dockerfile
│   └── ... (Worker processes)
├── frontend/
│   ├── Dockerfile
│   └── ... (Next.js app)
├── nginx/
│   ├── Dockerfile
│   └── nginx.conf
└── redis/
    └── redis.conf
```

### Container Orchestration

**Development:**
```yaml
version: '3.8'
services:
  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

  api:
    build: ./api
    environment:
      - FIREBASE_SERVICE_ACCOUNT
      - REDIS_URL
    ports: ["3000:3000"]
    depends_on: [redis]

  workers:
    build: ./workers
    environment:
      - FIREBASE_SERVICE_ACCOUNT
      - REDIS_URL
    depends_on: [redis]

  frontend:
    build: ./frontend
    ports: ["3001:3000"]
    depends_on: [api]
```

**Production:**
- Kubernetes cluster
- Horizontal Pod Autoscaling
- Persistent volumes for Redis
- Ingress controller for routing
- Secrets management (Vault/K8s Secrets)
- Health checks and probes

---

## Performance Benchmarks

**Target Metrics:**
- API response time: < 200ms (p95)
- Campaign creation: < 1s
- Batch processing: 1000 tokens/second
- Scheduled job execution: ±30 seconds accuracy
- UI load time: < 2s (First Contentful Paint)

**Capacity Planning:**
- 1M devices: 1 API server, 2 workers
- 10M devices: 3 API servers, 10 workers
- 100M devices: 10 API servers, 50 workers
- Redis: 8GB RAM minimum
- Firestore: Pay-as-you-go pricing

---

## Monitoring & Observability

### Metrics to Track

1. **Application Metrics:**
   - Request rate (req/s)
   - Error rate (%)
   - Response time (p50, p95, p99)
   - Active users

2. **Campaign Metrics:**
   - Campaigns created per day
   - Notifications sent per day
   - Delivery success rate
   - Average delivery time

3. **Queue Metrics:**
   - Queue depth
   - Job processing rate
   - Failed jobs
   - Job latency

4. **Infrastructure Metrics:**
   - CPU usage
   - Memory usage
   - Network I/O
   - Disk usage

### Logging Strategy

- **Structured logging** (JSON format)
- **Log levels:** DEBUG, INFO, WARN, ERROR
- **Centralized logging** (ELK stack / Cloud Logging)
- **Correlation IDs** for request tracing
- **Sensitive data masking**

---

## Disaster Recovery

1. **Backups:**
   - Firestore automated backups (daily)
   - Redis persistence (RDB + AOF)
   - Configuration backups

2. **Failover:**
   - Multi-region deployment
   - Database replication
   - Worker redundancy

3. **Recovery Procedures:**
   - Campaign rollback
   - Failed job retry
   - Data restoration from backup
   - Incident response playbook

---

## Technology Decisions Rationale

| Technology | Reason |
|------------|--------|
| **Firestore** | Managed, scalable, real-time, good for document-based data |
| **NestJS** | Enterprise-ready, TypeScript, modular, extensive ecosystem |
| **BullMQ** | Reliable, Redis-based, advanced features (retry, priority, cron) |
| **Next.js** | SSR, great DX, built-in API routes, excellent performance |
| **Tailwind** | Utility-first, rapid development, consistent design |
| **Redis** | Fast, reliable, perfect for queues and caching |
| **Docker** | Consistent environments, easy deployment, scalable |

---

## Next Steps

1. ✅ Firestore schema design
2. ✅ Architecture documentation
3. ⏭️ Implement NestJS backend
4. ⏭️ Implement workers
5. ⏭️ Create frontend
6. ⏭️ Write tests
7. ⏭️ Deploy to staging
8. ⏭️ Production deployment
