# Deployment Guide

This guide provides step-by-step instructions for deploying the Brand Ambassador app to Google Cloud Platform.

## Prerequisites

- Google Cloud Platform account with billing enabled
- `gcloud` CLI installed and configured
- Node.js 18+ installed locally
- Git installed

## Step 1: Create Google Cloud Project

```bash
# Create a new project
gcloud projects create brand-ambassador-prod --name="Brand Ambassador"

# Set as active project
gcloud config set project brand-ambassador-prod

# Enable billing (must be done via console or API)
# Visit: https://console.cloud.google.com/billing
```

## Step 2: Enable Required APIs

```bash
gcloud services enable \
  aiplatform.googleapis.com \
  firestore.googleapis.com \
  storage-api.googleapis.com \
  storage-component.googleapis.com \
  run.googleapis.com \
  cloudscheduler.googleapis.com \
  cloudbuild.googleapis.com
```

## Step 3: Set Up Firestore

```bash
# Create Firestore database
gcloud firestore databases create \
  --location=us-central1 \
  --type=firestore-native

# Deploy Firestore security rules
gcloud firestore indexes create --collection-group=content --field-config field-path=status,order=ASCENDING --field-config field-path=createdAt,order=DESCENDING
gcloud firestore indexes create --collection-group=scheduled_posts --field-config field-path=posted,order=ASCENDING --field-config field-path=scheduledTime,order=DESCENDING
```

## Step 4: Create Cloud Storage Bucket

```bash
# Set your bucket name (must be globally unique)
export BUCKET_NAME="brand-ambassador-media-${RANDOM}"

# Create bucket
gsutil mb -p brand-ambassador-prod -l us-central1 gs://${BUCKET_NAME}

# Set public read access for media files
gsutil iam ch allUsers:objectViewer gs://${BUCKET_NAME}

# Set CORS for the bucket
cat > cors.json <<EOF
[
  {
    "origin": ["*"],
    "method": ["GET", "HEAD"],
    "responseHeader": ["Content-Type"],
    "maxAgeSeconds": 3600
  }
]
EOF
gsutil cors set cors.json gs://${BUCKET_NAME}
```

## Step 5: Create Service Account

```bash
# Create service account
gcloud iam service-accounts create brand-ambassador-sa \
  --display-name="Brand Ambassador Service Account"

# Grant necessary permissions
gcloud projects add-iam-policy-binding brand-ambassador-prod \
  --member="serviceAccount:brand-ambassador-sa@brand-ambassador-prod.iam.gserviceaccount.com" \
  --role="roles/aiplatform.user"

gcloud projects add-iam-policy-binding brand-ambassador-prod \
  --member="serviceAccount:brand-ambassador-sa@brand-ambassador-prod.iam.gserviceaccount.com" \
  --role="roles/datastore.user"

gcloud projects add-iam-policy-binding brand-ambassador-prod \
  --member="serviceAccount:brand-ambassador-sa@brand-ambassador-prod.iam.gserviceaccount.com" \
  --role="roles/storage.objectAdmin"

# Create and download service account key
gcloud iam service-accounts keys create ~/brand-ambassador-key.json \
  --iam-account=brand-ambassador-sa@brand-ambassador-prod.iam.gserviceaccount.com
```

## Step 6: Deploy Cloud Run Services

### Deploy the Scheduler Agent

```bash
# Navigate to project directory
cd /path/to/Hi-

# Build and deploy to Cloud Run
gcloud run deploy brand-ambassador-agent \
  --source . \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --service-account brand-ambassador-sa@brand-ambassador-prod.iam.gserviceaccount.com \
  --set-env-vars GOOGLE_CLOUD_PROJECT=brand-ambassador-prod,STORAGE_BUCKET=${BUCKET_NAME},VERTEX_AI_LOCATION=us-central1 \
  --memory 512Mi \
  --timeout 300

# Get the Cloud Run URL
export CLOUD_RUN_URL=$(gcloud run services describe brand-ambassador-agent --region us-central1 --format='value(status.url)')
echo "Cloud Run URL: ${CLOUD_RUN_URL}"
```

### Deploy the API Server (Optional)

If you want to host the API server on Cloud Run as well:

```bash
gcloud run deploy brand-ambassador-api \
  --source . \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --service-account brand-ambassador-sa@brand-ambassador-prod.iam.gserviceaccount.com \
  --set-env-vars GOOGLE_CLOUD_PROJECT=brand-ambassador-prod,STORAGE_BUCKET=${BUCKET_NAME},VERTEX_AI_LOCATION=us-central1,PORT=8080 \
  --memory 512Mi \
  --command node \
  --args src/api/server.js
```

## Step 7: Set Up Cloud Scheduler

```bash
# Create the scheduler job
gcloud scheduler jobs create http brand-ambassador-scheduler \
  --location us-central1 \
  --schedule="*/5 * * * *" \
  --uri="${CLOUD_RUN_URL}/execute" \
  --http-method=POST \
  --time-zone="America/New_York" \
  --oidc-service-account-email=brand-ambassador-sa@brand-ambassador-prod.iam.gserviceaccount.com

# Test the scheduler
gcloud scheduler jobs run brand-ambassador-scheduler --location us-central1
```

## Step 8: Deploy Frontend

### Option A: Firebase Hosting

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase
firebase init hosting

# Deploy
firebase deploy --only hosting
```

### Option B: Cloud Storage Static Hosting

```bash
# Create a bucket for static hosting
gsutil mb -p brand-ambassador-prod gs://brand-ambassador-web

# Make bucket public
gsutil iam ch allUsers:objectViewer gs://brand-ambassador-web

# Upload frontend files
gsutil -m cp -r frontend/* gs://brand-ambassador-web/

# Set default page
gsutil web set -m index.html gs://brand-ambassador-web

# Get the public URL
echo "Website URL: https://storage.googleapis.com/brand-ambassador-web/index.html"
```

## Step 9: Configure Social Media APIs

Update your environment variables with social media API credentials:

```bash
# Update Cloud Run service with social media credentials
gcloud run services update brand-ambassador-agent \
  --region us-central1 \
  --update-env-vars \
TWITTER_API_KEY=your_key,\
TWITTER_API_SECRET=your_secret,\
FACEBOOK_ACCESS_TOKEN=your_token,\
INSTAGRAM_ACCESS_TOKEN=your_token
```

## Step 10: Verify Deployment

### Test the API

```bash
# Health check
curl ${CLOUD_RUN_URL}/health

# Test content generation (requires authentication in production)
curl -X POST ${CLOUD_RUN_URL}/api/content/generate \
  -H "Content-Type: application/json" \
  -d '{"topic": "Test post", "platform": "twitter"}'
```

### Monitor Logs

```bash
# View Cloud Run logs
gcloud run services logs read brand-ambassador-agent --region us-central1 --limit 50

# View Cloud Scheduler logs
gcloud logging read "resource.type=cloud_scheduler_job" --limit 20
```

## Security Best Practices

### 1. Restrict API Access

Update Cloud Run to require authentication:

```bash
gcloud run services update brand-ambassador-agent \
  --region us-central1 \
  --no-allow-unauthenticated
```

### 2. Deploy Firestore Security Rules

```bash
# Create firestore.rules file (already provided in config/)
gcloud firestore deploy --rules config/firestore.rules
```

### 3. Deploy Storage Security Rules

```bash
# Using Firebase CLI
firebase deploy --only storage:rules
```

### 4. Set Up Secret Manager for API Keys

```bash
# Store Twitter API key
echo -n "your_twitter_api_key" | gcloud secrets create twitter-api-key --data-file=-

# Grant access to service account
gcloud secrets add-iam-policy-binding twitter-api-key \
  --member="serviceAccount:brand-ambassador-sa@brand-ambassador-prod.iam.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"

# Update Cloud Run to use secrets
gcloud run services update brand-ambassador-agent \
  --region us-central1 \
  --update-secrets=TWITTER_API_KEY=twitter-api-key:latest
```

## Monitoring and Alerting

### Set Up Cloud Monitoring

```bash
# Create alert for Cloud Run errors
gcloud alpha monitoring policies create \
  --notification-channels=YOUR_CHANNEL_ID \
  --display-name="Brand Ambassador Errors" \
  --condition-display-name="High error rate" \
  --condition-expression='
    resource.type="cloud_run_revision" AND
    resource.labels.service_name="brand-ambassador-agent" AND
    metric.type="run.googleapis.com/request_count" AND
    metric.labels.response_code_class="5xx"'
```

### View Metrics

```bash
# View in Cloud Console
# https://console.cloud.google.com/monitoring

# Or use gcloud
gcloud monitoring dashboards list
```

## Scaling Configuration

### Adjust Cloud Run Scaling

```bash
gcloud run services update brand-ambassador-agent \
  --region us-central1 \
  --min-instances 0 \
  --max-instances 10 \
  --concurrency 80
```

### Adjust Scheduler Frequency

```bash
# Update to run every 15 minutes instead of 5
gcloud scheduler jobs update http brand-ambassador-scheduler \
  --location us-central1 \
  --schedule="*/15 * * * *"
```

## Cost Optimization

1. **Use Cloud Run's scale-to-zero**: Automatically scales down when not in use
2. **Optimize Scheduler frequency**: Reduce frequency if not posting often
3. **Set Firestore indexes**: Only create indexes you need
4. **Use Storage lifecycle policies**: Delete old media files automatically

```bash
# Set up lifecycle policy for Cloud Storage
cat > lifecycle.json <<EOF
{
  "lifecycle": {
    "rule": [
      {
        "action": {"type": "Delete"},
        "condition": {
          "age": 90,
          "matchesPrefix": ["generated-images/"]
        }
      }
    ]
  }
}
EOF

gsutil lifecycle set lifecycle.json gs://${BUCKET_NAME}
```

## Backup and Disaster Recovery

### Firestore Backups

```bash
# Enable automated backups
gcloud firestore backups schedules create \
  --database='(default)' \
  --recurrence=daily \
  --retention=7d
```

### Cloud Storage Backups

```bash
# Enable versioning
gsutil versioning set on gs://${BUCKET_NAME}
```

## Troubleshooting

### Check Cloud Run Status

```bash
gcloud run services describe brand-ambassador-agent --region us-central1
```

### View Recent Errors

```bash
gcloud logging read "severity>=ERROR" --limit 50 --format json
```

### Test Scheduler Manually

```bash
gcloud scheduler jobs run brand-ambassador-scheduler --location us-central1
```

## Cleanup

To delete all resources:

```bash
# Delete Cloud Run services
gcloud run services delete brand-ambassador-agent --region us-central1
gcloud run services delete brand-ambassador-api --region us-central1

# Delete Cloud Scheduler job
gcloud scheduler jobs delete brand-ambassador-scheduler --location us-central1

# Delete Cloud Storage buckets
gsutil -m rm -r gs://${BUCKET_NAME}

# Delete service account
gcloud iam service-accounts delete brand-ambassador-sa@brand-ambassador-prod.iam.gserviceaccount.com

# Delete project (optional - removes everything)
gcloud projects delete brand-ambassador-prod
```

## Next Steps

1. Configure social media API integrations
2. Customize the UI to match your brand
3. Add authentication for the web interface
4. Set up monitoring and alerts
5. Test the full workflow end-to-end
6. Train your team on using the system

## Support

For issues and questions:
- Check the logs: `gcloud run services logs read brand-ambassador-agent`
- Review the README.md file
- Check Google Cloud documentation: https://cloud.google.com/docs