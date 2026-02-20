# FCM Admin Panel

A **production-ready Firebase Cloud Messaging (FCM) Admin Panel** for managing push notifications at scale. Built with NestJS, BullMQ, Next.js, and Firebase.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

---

## 🎯 Overview

This is a self-hosted, full-featured FCM admin panel that provides comprehensive push notification management capabilities:

- 📝 **Notification Composer** - Create rich notifications with platform-specific configurations
- 📅 **Scheduling System** - Schedule one-time or recurring notifications with timezone support
- 🎯 **Targeting & Segmentation** - Target users by tokens, topics, or custom segments
- 📊 **Analytics & Reporting** - Track delivery, success rates, and campaign performance
- 👥 **User Management** - Role-based access control (Admin, Manager, Viewer)
- 🔄 **Background Workers** - Scalable job processing with BullMQ
- 🔐 **Security** - Firebase Auth + Firestore security rules

All notification data, campaigns, schedules, and delivery logs are stored in **Firebase Firestore** for complete auditability and history tracking.

---

## 📁 Project Structure

```
fcm-admin/
├── backend/                  # NestJS Backend API
│   ├── src/
│   │   ├── modules/         # Feature modules
│   │   │   ├── firebase/    # Firebase Admin SDK integration
│   │   │   ├── auth/        # Authentication & authorization
│   │   │   ├── notification/# Notification management
│   │   │   └── ...
│   │   └── main.ts
│   ├── package.json
│   └── Dockerfile
├── workers/                  # BullMQ Background Workers
│   ├── src/
│   │   ├── workers/
│   │   │   ├── campaign.worker.ts
│   │   │   ├── delivery.worker.ts
│   │   │   ├── schedule.worker.ts
│   │   │   └── analytics.worker.ts
│   │   └── index.ts
│   ├── package.json
│   └── Dockerfile
├── frontend/                 # Next.js Frontend (To be implemented)
│   └── ...
├── docker-compose.yml        # Docker orchestration
├── firestore.rules          # Firestore security rules
├── FIRESTORE_SCHEMA.md      # Complete database schema
├── ARCHITECTURE.md          # System architecture
├── IMPLEMENTATION_GUIDE.md  # Implementation details
├── EXAMPLE_DOCUMENTS.md     # Example data
└── README.md               # This file
```

---

## ✨ Features

### 🎨 Notification Composer
- Rich notification templates with title, body, image
- Platform-specific configurations (Android, iOS, Web)
- Custom data payloads (key-value pairs)
- Deep links and click actions
- Priority and TTL settings
- Payload preview and validation

### 📅 Scheduling System
- One-time scheduled notifications
- Recurring schedules:
  - Daily (specific time)
  - Weekly (specific days and time)
  - Monthly (specific day and time)
  - Custom cron expressions
- Timezone-aware execution
- Schedule pause/resume functionality

### 🎯 Targeting & Segmentation
Send notifications to:
- **Single/multiple tokens** - Direct device targeting
- **Topics** - Broadcast to topic subscribers
- **Conditions** - Complex topic-based conditions
- **Segments** - Custom user segments based on:
  - Platform (Android/iOS/Web)
  - Country, language, timezone
  - App version
  - Last active timestamp
  - Custom user attributes

### 📊 Analytics & Reporting
- Campaign delivery statistics
- Success/failure rates
- Error categorization
- Real-time campaign status tracking
- Daily/monthly aggregations
- Export to CSV/JSON

### 👥 User Management
- Role-based access control:
  - **Admin** - Full system access
  - **Manager** - Create and send campaigns
  - **Viewer** - Read-only access
- User activity tracking
- Audit logging

### 🔒 Security
- Firebase Authentication
- JWT token validation
- Role-based guards
- Firestore security rules
- Rate limiting
- CORS protection
- Audit trail for all actions

---

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- Firebase project with Firestore and FCM enabled
- Redis 6+ (included in docker-compose)

### 1. Clone and Setup

```bash
# Clone the repository
git clone <your-repo-url>
cd fcm-admin

# Copy environment file
cp .env.example .env

# Edit .env with your Firebase credentials
nano .env
```

### 2. Firebase Setup

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable Firestore Database
3. Enable Firebase Cloud Messaging
4. Generate a service account:
   - Go to Project Settings > Service Accounts
   - Click "Generate New Private Key"
   - Save as `service-account.json` in both `backend/` and `workers/` directories

5. Get your Firebase web config:
   - Go to Project Settings > General
   - Under "Your apps", select your web app or create one
   - Copy the config values to `.env`

### 3. Deploy Firestore Security Rules

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase (select Firestore)
firebase init firestore

# Deploy security rules
firebase deploy --only firestore:rules
```

### 4. Create Firestore Indexes

Navigate to Firestore in Firebase Console and create these composite indexes:

#### notifications
- `createdBy` (Ascending) + `createdAt` (Descending)
- `status` (Ascending) + `updatedAt` (Descending)

#### campaigns
- `status` (Ascending) + `createdAt` (Descending)
- `createdBy` (Ascending) + `status` (Ascending) + `createdAt` (Descending)

#### schedules
- `status` (Ascending) + `execution.nextRunAt` (Ascending)
- `enabled` (Ascending) + `execution.nextRunAt` (Ascending)

#### device_tokens
- `userId` (Ascending) + `platform` (Ascending)
- `status` (Ascending) + `lastActiveAt` (Descending)

#### delivery_logs
- `campaignId` (Ascending) + `createdAt` (Descending)
- `status` (Ascending) + `createdAt` (Descending)

See `FIRESTORE_SCHEMA.md` for complete index requirements.

### 5. Start with Docker Compose

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Check service status
docker-compose ps
```

Services will be available at:
- Backend API: http://localhost:3000/api/v1
- API Documentation: http://localhost:3000/api/v1/docs
- Frontend: http://localhost:3001 (once implemented)

### 6. Create First Admin User

```bash
# Using Firebase Console
# Go to Authentication > Users > Add User
# Copy the UID

# Create user document in Firestore
# Collection: users
# Document ID: <paste-uid>
{
  "id": "<uid>",
  "email": "admin@example.com",
  "displayName": "System Admin",
  "role": "admin",
  "status": "active",
  "createdAt": <timestamp>,
  "updatedAt": <timestamp>
}
```

---

## 🛠️ Development Setup

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your credentials
npm run start:dev
```

### Workers

```bash
cd workers
npm install
cp .env.example .env
# Edit .env with your credentials
npm run start:dev
```

### Frontend (To be implemented)

```bash
cd frontend
npm install
cp .env.local.example .env.local
# Edit .env.local with API URL and Firebase config
npm run dev
```

---

## 📚 Documentation

- **[FIRESTORE_SCHEMA.md](./FIRESTORE_SCHEMA.md)** - Complete Firestore collections schema
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - System architecture and design
- **[IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)** - Implementation details and API reference
- **[EXAMPLE_DOCUMENTS.md](./EXAMPLE_DOCUMENTS.md)** - Example documents and payloads

---

## 🔌 API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `GET /api/v1/auth/profile` - Get current user

### Notifications
- `GET /api/v1/notifications` - List notifications
- `POST /api/v1/notifications` - Create notification
- `GET /api/v1/notifications/:id` - Get notification
- `PUT /api/v1/notifications/:id` - Update notification
- `DELETE /api/v1/notifications/:id` - Delete notification

### Campaigns
- `GET /api/v1/campaigns` - List campaigns
- `POST /api/v1/campaigns` - Create campaign
- `POST /api/v1/campaigns/:id/send` - Execute campaign
- `POST /api/v1/campaigns/:id/cancel` - Cancel campaign

### Schedules
- `GET /api/v1/schedules` - List schedules
- `POST /api/v1/schedules` - Create schedule
- `POST /api/v1/schedules/:id/pause` - Pause schedule

### More endpoints available at `/api/v1/docs` (Swagger UI)

---

## 🔧 Configuration

### Environment Variables

Key environment variables (see `.env.example` for complete list):

```bash
# Firebase
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="..."
FIREBASE_CLIENT_EMAIL=your-service-account@...

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# API
PORT=3000
JWT_SECRET=your-secret

# Workers
WORKER_CONCURRENCY=10
FCM_BATCH_SIZE=500
```

### Scaling

#### Horizontal Scaling
- **API Servers**: Stateless, scale as needed
- **Workers**: Increase replicas in docker-compose.yml
- **Redis**: Use Redis Cluster for high availability

#### Worker Concurrency
Adjust based on your FCM quota:
```bash
WORKER_CONCURRENCY=10  # Number of parallel jobs per worker
FCM_BATCH_SIZE=500     # Tokens per batch (max 500)
```

---

## 📊 Monitoring

### Health Checks

```bash
# API health
curl http://localhost:3000/api/v1/health

# Redis health
docker exec fcm-admin-redis redis-cli ping
```

### Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api
docker-compose logs -f workers

# With timestamps
docker-compose logs -f --timestamps
```

### Metrics

Monitor these key metrics:
- Queue depth (BullMQ)
- Job processing rate
- FCM delivery success rate
- API response times
- Error rates

---

## 🧪 Testing

### Unit Tests

```bash
cd backend
npm run test

cd ../workers
npm run test
```

### Integration Tests

```bash
cd backend
npm run test:e2e
```

### Load Testing

Use tools like Apache JMeter or k6 to test:
- API endpoint performance
- Campaign processing at scale
- Worker throughput

---

## 🚀 Deployment

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Use strong `JWT_SECRET`
- [ ] Set `REDIS_PASSWORD`
- [ ] Configure HTTPS/SSL
- [ ] Set up monitoring and alerting
- [ ] Configure backup strategy
- [ ] Review Firestore security rules
- [ ] Set up CI/CD pipeline
- [ ] Configure log aggregation
- [ ] Set proper CORS origins

### Cloud Deployment

#### Google Cloud Platform
```bash
# Deploy to Cloud Run (API)
gcloud run deploy fcm-admin-api \
  --source ./backend \
  --platform managed \
  --region us-central1

# Deploy workers to Compute Engine or GKE
```

#### AWS
```bash
# Deploy to ECS/Fargate
# Use provided Dockerfiles with ECS task definitions
```

#### Kubernetes
```bash
# Apply Kubernetes manifests (create as needed)
kubectl apply -f k8s/
```

---

## 🔒 Security Best Practices

1. **Never commit credentials** - Use environment variables
2. **Rotate secrets regularly** - JWT secrets, API keys
3. **Enable Firestore security rules** - Already provided
4. **Use HTTPS in production** - Configure SSL certificates
5. **Implement rate limiting** - Already configured
6. **Monitor audit logs** - Review regularly
7. **Keep dependencies updated** - Run `npm audit`
8. **Use least privilege** - Assign minimal Firebase permissions

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## 🙏 Acknowledgments

- [Firebase](https://firebase.google.com/) - Backend infrastructure
- [NestJS](https://nestjs.com/) - Backend framework
- [BullMQ](https://docs.bullmq.io/) - Job queue management
- [Next.js](https://nextjs.org/) - Frontend framework
- [Tailwind CSS](https://tailwindcss.com/) - UI styling

---

## 📞 Support

For issues, questions, or contributions:
- Open an issue on GitHub
- Check documentation in `ARCHITECTURE.md` and `IMPLEMENTATION_GUIDE.md`
- Review API docs at `/api/v1/docs`

---

## 🗺️ Roadmap

- [x] Core backend infrastructure
- [x] Worker implementation
- [x] Firestore schema and security rules
- [x] Docker deployment
- [ ] Frontend UI implementation
- [ ] Real-time dashboard
- [ ] Advanced analytics
- [ ] A/B testing support
- [ ] Template library
- [ ] Webhook integrations
- [ ] Mobile app for management

---

**Built with ❤️ for developers who need a powerful, self-hosted FCM management solution.**
