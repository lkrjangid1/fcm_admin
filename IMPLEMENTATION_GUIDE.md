# FCM Admin Panel - Implementation Guide

## Project Structure

```
fcm-admin/
├── FIRESTORE_SCHEMA.md          ✅ Complete
├── ARCHITECTURE.md              ✅ Complete
├── IMPLEMENTATION_GUIDE.md      ✅ This file
├── backend/                     🚧 In Progress
│   ├── package.json             ✅
│   ├── tsconfig.json            ✅
│   ├── .env.example             ✅
│   ├── src/
│   │   ├── main.ts              ✅
│   │   ├── app.module.ts        ✅
│   │   ├── modules/
│   │   │   ├── firebase/        ✅
│   │   │   │   ├── firebase.module.ts
│   │   │   │   ├── firebase.service.ts
│   │   │   │   ├── firestore.service.ts
│   │   │   │   └── fcm.service.ts
│   │   │   ├── auth/            ✅
│   │   │   │   ├── auth.module.ts
│   │   │   │   ├── strategies/
│   │   │   │   │   └── firebase-auth.strategy.ts
│   │   │   │   ├── guards/
│   │   │   │   │   ├── firebase-auth.guard.ts
│   │   │   │   │   └── roles.guard.ts
│   │   │   │   └── decorators/
│   │   │   │       ├── roles.decorator.ts
│   │   │   │       ├── public.decorator.ts
│   │   │   │       └── current-user.decorator.ts
│   │   │   ├── notification/    ⏭️ Next
│   │   │   │   ├── notification.module.ts
│   │   │   │   ├── notification.controller.ts
│   │   │   │   ├── notification.service.ts
│   │   │   │   ├── notification-composer.service.ts
│   │   │   │   └── dto/
│   │   │   │       ├── create-notification.dto.ts
│   │   │   │       └── update-notification.dto.ts
│   │   │   ├── campaign/
│   │   │   │   ├── campaign.module.ts
│   │   │   │   ├── campaign.controller.ts
│   │   │   │   ├── campaign.service.ts
│   │   │   │   └── dto/
│   │   │   ├── schedule/
│   │   │   │   ├── schedule.module.ts
│   │   │   │   ├── schedule.controller.ts
│   │   │   │   ├── schedule.service.ts
│   │   │   │   └── dto/
│   │   │   ├── segment/
│   │   │   │   ├── segment.module.ts
│   │   │   │   ├── segment.controller.ts
│   │   │   │   ├── segment.service.ts
│   │   │   │   ├── segmentation-engine.service.ts
│   │   │   │   └── dto/
│   │   │   ├── topic/
│   │   │   │   ├── topic.module.ts
│   │   │   │   ├── topic.controller.ts
│   │   │   │   ├── topic.service.ts
│   │   │   │   └── dto/
│   │   │   ├── analytics/
│   │   │   │   ├── analytics.module.ts
│   │   │   │   ├── analytics.controller.ts
│   │   │   │   ├── analytics.service.ts
│   │   │   │   └── dto/
│   │   │   ├── user/
│   │   │   │   ├── user.module.ts
│   │   │   │   ├── user.controller.ts
│   │   │   │   ├── user.service.ts
│   │   │   │   └── dto/
│   │   │   └── audit/
│   │   │       ├── audit.module.ts
│   │   │       ├── audit.controller.ts
│   │   │       ├── audit.service.ts
│   │   │       └── dto/
│   │   └── common/
│   │       ├── interfaces/
│   │       ├── types/
│   │       └── constants/
│   └── test/
├── workers/                     ⏭️ To be implemented
│   ├── package.json
│   ├── src/
│   │   ├── index.ts
│   │   ├── queues/
│   │   │   ├── campaign.queue.ts
│   │   │   ├── delivery.queue.ts
│   │   │   ├── schedule.queue.ts
│   │   │   └── analytics.queue.ts
│   │   └── workers/
│   │       ├── campaign.worker.ts
│   │       ├── delivery.worker.ts
│   │       ├── schedule.worker.ts
│   │       └── analytics.worker.ts
├── frontend/                    ⏭️ To be implemented
│   ├── package.json
│   ├── next.config.js
│   ├── tailwind.config.js
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── login/
│   │   │   ├── notifications/
│   │   │   ├── campaigns/
│   │   │   ├── schedules/
│   │   │   ├── segments/
│   │   │   ├── topics/
│   │   │   ├── analytics/
│   │   │   └── users/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── notification-composer/
│   │   │   ├── campaign-manager/
│   │   │   └── ...
│   │   ├── lib/
│   │   │   ├── firebase.ts
│   │   │   ├── api.ts
│   │   │   └── utils.ts
│   │   └── hooks/
│   └── public/
├── docker-compose.yml           ⏭️ To be implemented
├── Dockerfile.backend
├── Dockerfile.workers
├── Dockerfile.frontend
└── firestore.rules              ⏭️ To be implemented
```

---

## Implementation Steps

### Phase 1: Backend Core (Completed ✅)
- [x] Project setup
- [x] Firebase Admin SDK integration
- [x] Firestore service with CRUD operations
- [x] FCM service for push notifications
- [x] Authentication with Firebase Auth
- [x] Authorization with role-based guards

### Phase 2: Backend Modules (Current Phase)
- [ ] Notification module
  - Create/read/update/delete notification templates
  - Payload builder and validator
  - Platform-specific configuration
- [ ] Campaign module
  - Campaign creation and management
  - Execution orchestration
  - Status tracking
- [ ] Schedule module
  - Cron-based scheduling
  - Timezone handling
  - Recurrence patterns
- [ ] Segment module
  - Segment definition
  - Rule engine
  - Token resolution
- [ ] Topic module
  - Topic CRUD
  - Subscription management
- [ ] Analytics module
  - Delivery statistics
  - Campaign metrics
  - Export functionality
- [ ] User module
  - User management
  - Role assignment
- [ ] Audit module
  - Audit logging
  - Compliance reporting

### Phase 3: Worker Implementation
- [ ] Queue setup with BullMQ
- [ ] Campaign worker
  - Batch processing
  - Target resolution
  - Rate limiting
- [ ] Delivery worker
  - FCM integration
  - Error handling
  - Retry logic
- [ ] Schedule worker
  - Cron processor
  - Campaign trigger
- [ ] Analytics worker
  - Log aggregation
  - Daily rollups
  - Cleanup tasks

### Phase 4: Frontend Implementation
- [ ] Next.js setup with App Router
- [ ] Authentication flow
- [ ] Notification composer UI
- [ ] Campaign manager UI
- [ ] Schedule manager UI
- [ ] Segment builder UI
- [ ] Topic manager UI
- [ ] Analytics dashboard
- [ ] User management UI

### Phase 5: Deployment
- [ ] Docker configuration
- [ ] Environment setup
- [ ] Firestore security rules
- [ ] CI/CD pipeline
- [ ] Documentation

---

## Quick Start Guide

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your Firebase credentials
npm run start:dev
```

### 2. Worker Setup

```bash
cd workers
npm install
cp .env.example .env
# Edit .env with Redis and Firebase credentials
npm run start:dev
```

### 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.local.example .env.local
# Edit .env.local with API URL and Firebase config
npm run dev
```

### 4. Docker Setup

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

---

## API Endpoints Overview

### Authentication
- `POST /auth/login` - User login
- `POST /auth/logout` - User logout
- `GET /auth/profile` - Get current user profile

### Notifications
- `GET /notifications` - List notification templates
- `POST /notifications` - Create notification template
- `GET /notifications/:id` - Get notification details
- `PUT /notifications/:id` - Update notification
- `DELETE /notifications/:id` - Delete notification
- `POST /notifications/:id/preview` - Preview notification payload

### Campaigns
- `GET /campaigns` - List campaigns
- `POST /campaigns` - Create campaign
- `GET /campaigns/:id` - Get campaign details
- `PUT /campaigns/:id` - Update campaign
- `DELETE /campaigns/:id` - Delete campaign
- `POST /campaigns/:id/send` - Execute campaign
- `POST /campaigns/:id/cancel` - Cancel campaign
- `POST /campaigns/:id/retry` - Retry failed campaign

### Schedules
- `GET /schedules` - List schedules
- `POST /schedules` - Create schedule
- `GET /schedules/:id` - Get schedule details
- `PUT /schedules/:id` - Update schedule
- `DELETE /schedules/:id` - Delete schedule
- `POST /schedules/:id/pause` - Pause schedule
- `POST /schedules/:id/resume` - Resume schedule

### Segments
- `GET /segments` - List segments
- `POST /segments` - Create segment
- `GET /segments/:id` - Get segment details
- `PUT /segments/:id` - Update segment
- `DELETE /segments/:id` - Delete segment
- `GET /segments/:id/estimate` - Estimate audience size
- `GET /segments/:id/tokens` - Get matching tokens

### Topics
- `GET /topics` - List topics
- `POST /topics` - Create topic
- `GET /topics/:id` - Get topic details
- `PUT /topics/:id` - Update topic
- `DELETE /topics/:id` - Delete topic
- `POST /topics/:id/subscribe` - Subscribe tokens
- `POST /topics/:id/unsubscribe` - Unsubscribe tokens

### Analytics
- `GET /analytics/overview` - Get analytics overview
- `GET /analytics/campaigns/:id` - Get campaign analytics
- `GET /analytics/delivery-logs` - Get delivery logs
- `POST /analytics/export` - Export data (CSV/JSON)

### Users
- `GET /users` - List users
- `POST /users` - Create user
- `GET /users/:id` - Get user details
- `PUT /users/:id` - Update user
- `DELETE /users/:id` - Delete user
- `PUT /users/:id/role` - Update user role

### Audit
- `GET /audit/logs` - Get audit logs
- `GET /audit/logs/:id` - Get specific audit log

---

## Database Collections

All collections are created automatically when first accessed. Ensure proper Firestore indexes are set up for performance.

### Required Composite Indexes

```javascript
// notifications
- createdBy (Ascending) + createdAt (Descending)
- status (Ascending) + updatedAt (Descending)
- type (Ascending) + createdAt (Descending)

// campaigns
- status (Ascending) + createdAt (Descending)
- createdBy (Ascending) + status (Ascending) + createdAt (Descending)
- scheduling.scheduledAt (Ascending)

// schedules
- status (Ascending) + execution.nextRunAt (Ascending)
- enabled (Ascending) + execution.nextRunAt (Ascending)

// segments
- status (Ascending) + updatedAt (Descending)
- createdBy (Ascending) + createdAt (Descending)

// device_tokens
- userId (Ascending) + platform (Ascending)
- status (Ascending) + lastActiveAt (Descending)
- platform (Ascending) + status (Ascending)

// delivery_logs
- campaignId (Ascending) + createdAt (Descending)
- status (Ascending) + createdAt (Descending)
- createdAt (Descending) [with TTL]

// audit_logs
- userId (Ascending) + createdAt (Descending)
- resource (Ascending) + resourceId (Ascending) + createdAt (Descending)
- action (Ascending) + createdAt (Descending)
```

---

## Testing Strategy

### Unit Tests
- Service layer tests
- DTO validation tests
- Utility function tests

### Integration Tests
- API endpoint tests
- Firebase integration tests
- Queue processing tests

### End-to-End Tests
- Complete campaign flow
- Scheduled notification flow
- Segment-based targeting flow

---

## Monitoring & Logging

### Application Logs
- Structured JSON logging
- Log levels: DEBUG, INFO, WARN, ERROR
- Correlation IDs for tracing

### Metrics to Monitor
- API response times
- Queue depth
- FCM delivery success rate
- Error rates by type
- Active campaigns

### Alerts
- High error rate
- Queue backlog
- FCM quota approaching
- Worker failures

---

## Security Checklist

- [ ] Firebase Admin SDK with service account
- [ ] HTTPS only in production
- [ ] Rate limiting on all endpoints
- [ ] CORS configuration
- [ ] Input validation on all DTOs
- [ ] Firestore security rules
- [ ] Role-based access control
- [ ] Audit logging for sensitive operations
- [ ] Secret management (environment variables)
- [ ] Token expiration
- [ ] SQL injection prevention (N/A for Firestore)
- [ ] XSS prevention in frontend

---

## Performance Optimization

### Backend
- Connection pooling (Redis, Firestore)
- Caching frequently accessed data
- Pagination for large result sets
- Database query optimization
- Async processing for heavy operations

### Workers
- Parallel processing
- Batch operations
- Rate limiting compliance
- Dead letter queues
- Job prioritization

### Frontend
- Server-side rendering (SSR)
- Code splitting
- Image optimization
- Caching strategies
- Real-time updates via Firestore listeners

---

## Deployment Checklist

### Pre-deployment
- [ ] Environment variables configured
- [ ] Firebase project created
- [ ] Service account generated
- [ ] Firestore database created
- [ ] Redis instance provisioned
- [ ] Domain/SSL configured
- [ ] CI/CD pipeline set up

### Post-deployment
- [ ] Health checks passing
- [ ] Monitoring configured
- [ ] Alerts set up
- [ ] Backup strategy implemented
- [ ] Documentation updated
- [ ] Team trained

---

## Troubleshooting

### Common Issues

**Issue:** Firebase Admin SDK initialization fails
**Solution:** Check service account credentials and permissions

**Issue:** Queue jobs not processing
**Solution:** Verify Redis connection and worker is running

**Issue:** FCM sending fails
**Solution:** Check FCM API quota, token validity, and payload format

**Issue:** Firestore permission denied
**Solution:** Review security rules and user authentication

**Issue:** High memory usage
**Solution:** Check for memory leaks, optimize batch sizes

---

## Next Steps

1. Complete notification module implementation
2. Implement remaining backend modules
3. Create worker processes
4. Build frontend UI
5. Write comprehensive tests
6. Set up deployment pipeline
7. Performance testing
8. Production deployment

---

## Resources

- [Firebase Admin SDK Documentation](https://firebase.google.com/docs/admin/setup)
- [FCM Documentation](https://firebase.google.com/docs/cloud-messaging)
- [NestJS Documentation](https://docs.nestjs.com/)
- [BullMQ Documentation](https://docs.bullmq.io/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)

---

## Support

For issues or questions:
1. Check this documentation
2. Review architecture diagram
3. Check Firestore schema
4. Consult API documentation at `/api/v1/docs`
