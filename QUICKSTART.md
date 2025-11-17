# Quick Start Guide

Get up and running with Brand Ambassador in 10 minutes!

## Prerequisites

- Google Cloud Platform account
- Node.js 18+ installed
- `gcloud` CLI installed

## 5-Minute Local Setup

### 1. Clone and Install

```bash
git clone https://github.com/SaiDrive/Hi-.git
cd Hi-
npm install
```

### 2. Set Up Google Cloud

```bash
# Login to Google Cloud
gcloud auth application-default login

# Set your project
export PROJECT_ID="your-gcp-project-id"
gcloud config set project $PROJECT_ID

# Enable required APIs
gcloud services enable aiplatform.googleapis.com firestore.googleapis.com storage.googleapis.com
```

### 3. Create Required Resources

```bash
# Create Firestore database
gcloud firestore databases create --location=us-central1

# Create Cloud Storage bucket
export BUCKET_NAME="${PROJECT_ID}-media"
gsutil mb -l us-central1 gs://$BUCKET_NAME
gsutil iam ch allUsers:objectViewer gs://$BUCKET_NAME
```

### 4. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:
```env
GOOGLE_CLOUD_PROJECT=your-gcp-project-id
VERTEX_AI_LOCATION=us-central1
STORAGE_BUCKET=your-gcp-project-id-media
PORT=3000
```

### 5. Start the Server

```bash
npm start
```

Server runs at: `http://localhost:3000`

### 6. Open the UI

```bash
cd frontend
python3 -m http.server 8080
```

Open browser: `http://localhost:8080`

## First Post

1. **Generate Content**
   - Enter topic: "Welcome to our new product"
   - Select platform: Twitter
   - Click "Generate with AI"

2. **Review**
   - Check the generated text and image
   - Click "✓ Approve"

3. **Schedule**
   - Pick a date/time (or use current time for immediate testing)
   - Click "Schedule Post"

4. **Test Agent** (Local Testing)
   ```bash
   # In a new terminal
   npm run agent
   ```

   This will check for due posts and process them.

## Production Deployment (15 minutes)

### Deploy to Cloud Run

```bash
# Deploy the scheduler agent
gcloud run deploy brand-ambassador-agent \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GOOGLE_CLOUD_PROJECT=$PROJECT_ID,STORAGE_BUCKET=$BUCKET_NAME
```

### Set Up Cloud Scheduler

```bash
# Get Cloud Run URL
CLOUD_RUN_URL=$(gcloud run services describe brand-ambassador-agent --region us-central1 --format='value(status.url)')

# Create scheduler (runs every 5 minutes)
gcloud scheduler jobs create http brand-ambassador-scheduler \
  --location us-central1 \
  --schedule="*/5 * * * *" \
  --uri="${CLOUD_RUN_URL}/execute" \
  --http-method=POST
```

### Deploy API Server (Optional)

```bash
gcloud run deploy brand-ambassador-api \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GOOGLE_CLOUD_PROJECT=$PROJECT_ID,STORAGE_BUCKET=$BUCKET_NAME,PORT=8080 \
  --command node \
  --args src/api/server.js
```

### Deploy Frontend (Optional)

Using Cloud Storage:
```bash
# Create website bucket
gsutil mb gs://${PROJECT_ID}-web
gsutil iam ch allUsers:objectViewer gs://${PROJECT_ID}-web

# Upload files
gsutil -m cp -r frontend/* gs://${PROJECT_ID}-web/

# Set website configuration
gsutil web set -m index.html gs://${PROJECT_ID}-web

# Access at:
echo "https://storage.googleapis.com/${PROJECT_ID}-web/index.html"
```

## Verify Everything Works

```bash
# 1. Test API health
curl http://localhost:3000/health

# 2. Generate test content
curl -X POST http://localhost:3000/api/content/generate \
  -H "Content-Type: application/json" \
  -d '{"topic":"Hello World","platform":"twitter"}'

# 3. Check Cloud Run agent (if deployed)
curl -X POST $CLOUD_RUN_URL/execute

# 4. View logs
gcloud run services logs read brand-ambassador-agent --region us-central1 --limit 20
```

## Common Issues

### "Permission Denied" Errors

```bash
# Ensure you're authenticated
gcloud auth application-default login

# Check project is set
gcloud config get-value project

# Verify APIs are enabled
gcloud services list --enabled
```

### "Bucket Not Found"

```bash
# List your buckets
gsutil ls

# Create if missing
gsutil mb -l us-central1 gs://$BUCKET_NAME
```

### "Firestore Not Initialized"

```bash
# Check Firestore status
gcloud firestore databases list

# Create if needed
gcloud firestore databases create --location=us-central1
```

### Content Generation Fails

Check that Vertex AI API is enabled:
```bash
gcloud services enable aiplatform.googleapis.com
```

Verify your project has Vertex AI access:
```bash
gcloud projects describe $PROJECT_ID
```

## Next Steps

1. **Configure Social Media** - Add your API credentials to `.env`
2. **Customize UI** - Edit `frontend/` files to match your brand
3. **Set Up Monitoring** - Configure Cloud Monitoring alerts
4. **Read Full Docs** - Check out `README.md` and `DEPLOYMENT.md`
5. **Explore Examples** - See `EXAMPLES.md` for advanced use cases

## Cost Estimate

For light usage (10 posts/day):
- Vertex AI (Gemini + Imagen): ~$1-2/day
- Cloud Storage: ~$0.01/day
- Firestore: ~$0.10/day
- Cloud Run: ~$0.05/day
- Cloud Scheduler: ~$0.10/month

**Total**: ~$30-60/month for moderate usage

Optimize costs by:
- Reducing scheduler frequency
- Implementing content caching
- Using Cloud Run's scale-to-zero
- Setting up budget alerts

## Get Help

- **Issues**: [GitHub Issues](https://github.com/SaiDrive/Hi-/issues)
- **Docs**: See `README.md` and other documentation files
- **Examples**: Check `EXAMPLES.md` for code samples

## Security Reminder

Before going to production:
1. ✓ Set up authentication for API endpoints
2. ✓ Deploy Firestore security rules
3. ✓ Configure CORS properly
4. ✓ Use Secret Manager for API keys
5. ✓ Enable audit logging
6. ✓ Set up budget alerts

See `DEPLOYMENT.md` for detailed security configuration.

---

**Ready to create amazing content? Let's go! 🚀**
