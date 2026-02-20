# FCM Admin Panel - Deployment Guide

Complete step-by-step guide to deploy the FCM Admin Panel to production.

---

## 📋 Pre-Deployment Checklist

### Firebase Setup
- [ ] Firebase project created
- [ ] Firestore Database enabled
- [ ] Firebase Cloud Messaging enabled
- [ ] Service account generated
- [ ] Firebase Authentication enabled
- [ ] Billing enabled (for production usage)

### Infrastructure
- [ ] Redis instance provisioned
- [ ] Domain name registered (if applicable)
- [ ] SSL certificate obtained
- [ ] Hosting platform selected (Cloud Run, ECS, K8s, etc.)
- [ ] CI/CD pipeline configured

### Security
- [ ] Environment variables secured
- [ ] JWT secret generated (use strong random string)
- [ ] Redis password set
- [ ] Firestore security rules reviewed
- [ ] CORS origins configured
- [ ] Rate limiting configured

---

## 🔥 Step 1: Firebase Configuration

### 1.1 Create Firebase Project

```bash
# Visit https://console.firebase.google.com
# Click "Add Project"
# Follow the wizard to create your project
```

### 1.2 Enable Firestore

```bash
# In Firebase Console:
# 1. Go to Firestore Database
# 2. Click "Create Database"
# 3. Select production mode
# 4. Choose your location
```

### 1.3 Enable FCM

```bash
# In Firebase Console:
# 1. Go to Project Settings > Cloud Messaging
# 2. Note your Sender ID
# 3. FCM is automatically enabled
```

### 1.4 Generate Service Account

```bash
# In Firebase Console:
# 1. Go to Project Settings > Service Accounts
# 2. Click "Generate New Private Key"
# 3. Save as service-account.json
# 4. Keep this file secure!
```

### 1.5 Enable Authentication

```bash
# In Firebase Console:
# 1. Go to Authentication
# 2. Click "Get Started"
# 3. Enable Email/Password provider
# 4. Create your first admin user
```

---

## 📦 Step 2: Clone and Configure

### 2.1 Clone Repository

```bash
git clone <your-repo-url>
cd fcm-admin
```

### 2.2 Environment Configuration

```bash
# Copy environment file
cp .env.example .env

# Edit with your values
nano .env
```

Required environment variables:

```bash
# Firebase
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com

# JWT Secret (generate a strong random string)
JWT_SECRET=$(openssl rand -base64 32)

# Redis Password
REDIS_PASSWORD=$(openssl rand -base64 32)

# CORS
CORS_ORIGIN=https://your-domain.com
```

### 2.3 Service Account Files

```bash
# Copy service account to both backend and workers
cp service-account.json backend/
cp service-account.json workers/

# Secure the files
chmod 600 backend/service-account.json
chmod 600 workers/service-account.json
```

---

## 🔒 Step 3: Firestore Security Rules

### 3.1 Deploy Security Rules

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Initialize (if not already done)
firebase init firestore

# Deploy rules
firebase deploy --only firestore:rules
```

### 3.2 Create Firestore Indexes

The security rules will be deployed, but you need to create indexes manually or wait for Firebase to suggest them after first queries.

**Option A: Create via Firebase Console**

Navigate to Firestore > Indexes tab and create composite indexes as specified in `FIRESTORE_SCHEMA.md`.

**Option B: Use firestore.indexes.json**

Create `firestore.indexes.json`:

```json
{
  "indexes": [
    {
      "collectionGroup": "notifications",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "createdBy", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "campaigns",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "schedules",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "enabled", "order": "ASCENDING" },
        { "fieldPath": "execution.nextRunAt", "order": "ASCENDING" }
      ]
    }
  ]
}
```

Deploy:

```bash
firebase deploy --only firestore:indexes
```

---

## 🐳 Step 4: Docker Deployment

### 4.1 Local Testing

```bash
# Build images
docker-compose build

# Start services
docker-compose up -d

# Check logs
docker-compose logs -f

# Test API
curl http://localhost:3000/api/v1/health
```

### 4.2 Production Docker Deployment

```bash
# Set environment to production
export NODE_ENV=production

# Build for production
docker-compose -f docker-compose.yml -f docker-compose.prod.yml build

# Start services
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

---

## ☁️ Step 5: Cloud Deployment

### Option A: Google Cloud Platform

#### 5.1 Setup GCP Project

```bash
# Install gcloud CLI
curl https://sdk.cloud.google.com | bash

# Login and set project
gcloud auth login
gcloud config set project YOUR_PROJECT_ID

# Enable required APIs
gcloud services enable \
  run.googleapis.com \
  containerregistry.googleapis.com \
  redis.googleapis.com
```

#### 5.2 Deploy Redis (Cloud Memorystore)

```bash
gcloud redis instances create fcm-admin-redis \
  --size=1 \
  --region=us-central1 \
  --redis-version=redis_6_x
```

#### 5.3 Build and Push Images

```bash
# Configure Docker for GCP
gcloud auth configure-docker

# Build and push backend
cd backend
docker build -t gcr.io/YOUR_PROJECT_ID/fcm-admin-api:latest .
docker push gcr.io/YOUR_PROJECT_ID/fcm-admin-api:latest

# Build and push workers
cd ../workers
docker build -t gcr.io/YOUR_PROJECT_ID/fcm-admin-workers:latest .
docker push gcr.io/YOUR_PROJECT_ID/fcm-admin-workers:latest
```

#### 5.4 Deploy to Cloud Run (API)

```bash
gcloud run deploy fcm-admin-api \
  --image gcr.io/YOUR_PROJECT_ID/fcm-admin-api:latest \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "NODE_ENV=production" \
  --set-env-vars "FIREBASE_PROJECT_ID=your-project-id" \
  --set-secrets "FIREBASE_PRIVATE_KEY=firebase-key:latest" \
  --vpc-connector fcm-admin-connector \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 1 \
  --max-instances 10
```

#### 5.5 Deploy Workers (Compute Engine or GKE)

For Compute Engine:

```bash
# Create instance
gcloud compute instances create fcm-admin-workers \
  --image-family cos-stable \
  --image-project cos-cloud \
  --machine-type e2-medium \
  --zone us-central1-a

# SSH and run container
gcloud compute ssh fcm-admin-workers --zone us-central1-a
docker run -d gcr.io/YOUR_PROJECT_ID/fcm-admin-workers:latest
```

For GKE:

```yaml
# workers-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: fcm-admin-workers
spec:
  replicas: 3
  selector:
    matchLabels:
      app: fcm-admin-workers
  template:
    metadata:
      labels:
        app: fcm-admin-workers
    spec:
      containers:
      - name: worker
        image: gcr.io/YOUR_PROJECT_ID/fcm-admin-workers:latest
        env:
        - name: NODE_ENV
          value: "production"
        - name: REDIS_HOST
          value: "10.x.x.x"  # Redis instance IP
```

```bash
kubectl apply -f workers-deployment.yaml
```

---

### Option B: AWS Deployment

#### 5.1 Setup AWS

```bash
# Install AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Configure
aws configure
```

#### 5.2 Create ECR Repositories

```bash
# Create repositories
aws ecr create-repository --repository-name fcm-admin-api
aws ecr create-repository --repository-name fcm-admin-workers

# Login to ECR
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin \
  YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com
```

#### 5.3 Deploy Redis (ElastiCache)

```bash
aws elasticache create-cache-cluster \
  --cache-cluster-id fcm-admin-redis \
  --cache-node-type cache.t3.micro \
  --engine redis \
  --engine-version 6.x \
  --num-cache-nodes 1
```

#### 5.4 Push Images

```bash
# Tag and push backend
docker tag fcm-admin-api:latest \
  YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/fcm-admin-api:latest
docker push YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/fcm-admin-api:latest

# Tag and push workers
docker tag fcm-admin-workers:latest \
  YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/fcm-admin-workers:latest
docker push YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/fcm-admin-workers:latest
```

#### 5.5 Deploy to ECS

Create ECS task definitions and services via AWS Console or CLI.

---

### Option C: Kubernetes (Any Cloud)

#### 5.6 Create Kubernetes Manifests

Create `k8s/` directory with manifests:

**deployment-api.yaml**
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: fcm-admin-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: fcm-admin-api
  template:
    metadata:
      labels:
        app: fcm-admin-api
    spec:
      containers:
      - name: api
        image: YOUR_REGISTRY/fcm-admin-api:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        envFrom:
        - secretRef:
            name: fcm-admin-secrets
---
apiVersion: v1
kind: Service
metadata:
  name: fcm-admin-api
spec:
  selector:
    app: fcm-admin-api
  ports:
  - port: 80
    targetPort: 3000
  type: LoadBalancer
```

**deployment-workers.yaml**
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: fcm-admin-workers
spec:
  replicas: 5
  selector:
    matchLabels:
      app: fcm-admin-workers
  template:
    metadata:
      labels:
        app: fcm-admin-workers
    spec:
      containers:
      - name: worker
        image: YOUR_REGISTRY/fcm-admin-workers:latest
        env:
        - name: NODE_ENV
          value: "production"
        envFrom:
        - secretRef:
            name: fcm-admin-secrets
```

Deploy:

```bash
# Create secrets
kubectl create secret generic fcm-admin-secrets \
  --from-env-file=.env

# Deploy
kubectl apply -f k8s/
```

---

## 🔐 Step 6: Security Hardening

### 6.1 Secrets Management

**For GCP:**
```bash
# Store secrets in Secret Manager
echo -n "your-jwt-secret" | \
  gcloud secrets create jwt-secret --data-file=-

echo -n "your-firebase-key" | \
  gcloud secrets create firebase-key --data-file=-
```

**For AWS:**
```bash
# Store secrets in AWS Secrets Manager
aws secretsmanager create-secret \
  --name fcm-admin/jwt-secret \
  --secret-string "your-jwt-secret"
```

**For Kubernetes:**
```bash
# Use sealed secrets or external secrets operator
kubectl create secret generic fcm-admin-secrets \
  --from-literal=JWT_SECRET=your-secret
```

### 6.2 Network Security

- Enable VPC/VNet for all services
- Use private IPs for inter-service communication
- Configure firewall rules
- Enable DDoS protection
- Use API Gateway for rate limiting

### 6.3 SSL/TLS Configuration

```bash
# For Cloud Run (automatic HTTPS)
# Already configured

# For custom domain
gcloud compute ssl-certificates create fcm-admin-cert \
  --domains=admin.yourdomain.com

# For Kubernetes (cert-manager)
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.13.0/cert-manager.yaml
```

---

## 📊 Step 7: Monitoring Setup

### 7.1 Cloud Logging

**GCP:**
```bash
# Logs are automatically sent to Cloud Logging
# View logs:
gcloud logging read "resource.type=cloud_run_revision"
```

**AWS:**
```bash
# Enable CloudWatch for ECS
# Logs are automatically collected
```

### 7.2 Application Monitoring

Add monitoring tools:

```bash
# Install Prometheus + Grafana
helm install prometheus prometheus-community/kube-prometheus-stack

# Or use managed solutions:
# - Google Cloud Monitoring
# - AWS CloudWatch
# - Datadog
# - New Relic
```

### 7.3 Alerts

Create alerts for:
- High error rate
- Queue backlog
- Low FCM delivery rate
- High latency
- Worker failures

---

## 🚀 Step 8: CI/CD Pipeline

### 8.1 GitHub Actions Example

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy FCM Admin Panel

on:
  push:
    branches: [main]

jobs:
  deploy-api:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Cloud SDK
        uses: google-github-actions/setup-gcloud@v1
        with:
          service_account_key: ${{ secrets.GCP_SA_KEY }}
          project_id: ${{ secrets.GCP_PROJECT_ID }}

      - name: Build and Push
        run: |
          gcloud builds submit --tag gcr.io/${{ secrets.GCP_PROJECT_ID }}/fcm-admin-api

      - name: Deploy to Cloud Run
        run: |
          gcloud run deploy fcm-admin-api \
            --image gcr.io/${{ secrets.GCP_PROJECT_ID }}/fcm-admin-api \
            --platform managed \
            --region us-central1

  deploy-workers:
    runs-on: ubuntu-latest
    steps:
      # Similar steps for workers
```

---

## ✅ Step 9: Post-Deployment Verification

### 9.1 Health Checks

```bash
# Check API health
curl https://your-api-url.com/api/v1/health

# Expected response:
# {"status":"ok","timestamp":"2024-01-20T..."}
```

### 9.2 Create First Admin User

```bash
# Via Firebase Console:
# 1. Go to Authentication
# 2. Add user with email/password
# 3. Copy UID

# Then add to Firestore (users collection):
{
  "id": "<uid>",
  "email": "admin@yourdomain.com",
  "displayName": "Admin",
  "role": "admin",
  "status": "active",
  "createdAt": Timestamp.now(),
  "updatedAt": Timestamp.now()
}
```

### 9.3 Test End-to-End

1. Login to the system
2. Create a notification template
3. Create a test campaign
4. Send to a test token
5. Verify delivery in logs

---

## 🔄 Step 10: Maintenance

### 10.1 Backup Strategy

```bash
# Firestore backup (daily)
gcloud firestore export gs://your-bucket/firestore-backups/$(date +%Y%m%d)

# Automate with Cloud Scheduler
```

### 10.2 Updates

```bash
# Pull latest changes
git pull origin main

# Rebuild and redeploy
docker-compose build
docker-compose up -d

# Or trigger CI/CD pipeline
```

### 10.3 Monitoring

- Review logs daily
- Check analytics weekly
- Review audit logs monthly
- Update dependencies quarterly

---

## 🆘 Troubleshooting

### Issue: Workers not processing jobs

**Solution:**
```bash
# Check Redis connection
redis-cli -h <redis-host> -p 6379 ping

# Check worker logs
docker-compose logs -f workers

# Verify queue
redis-cli -h <redis-host> -p 6379 keys "bull:*"
```

### Issue: High FCM failure rate

**Solution:**
```bash
# Check FCM quota
# Review error codes in delivery_logs
# Validate device tokens
# Check Firebase project status
```

### Issue: Slow API responses

**Solution:**
```bash
# Check Firestore indexes
# Review API logs for slow queries
# Scale up API instances
# Enable caching
```

---

## 📚 Additional Resources

- [Firebase Admin SDK Documentation](https://firebase.google.com/docs/admin/setup)
- [NestJS Documentation](https://docs.nestjs.com/)
- [BullMQ Documentation](https://docs.bullmq.io/)
- [Docker Documentation](https://docs.docker.com/)
- [Kubernetes Documentation](https://kubernetes.io/docs/)

---

## ✨ Success!

Your FCM Admin Panel is now deployed and ready for production use!

Next steps:
1. Share admin credentials with your team
2. Set up monitoring dashboards
3. Create notification templates
4. Launch your first campaign

For support, refer to `README.md` and `IMPLEMENTATION_GUIDE.md`.
