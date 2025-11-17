# Brand Ambassador 🎯

An AI-powered content workflow for automated social media posting using Google Cloud services.

## Overview

Brand Ambassador is an intelligent agent that creates and publishes content to social media on your behalf. It leverages Google Cloud's powerful AI and infrastructure services to provide an automated, user-reviewed social media posting workflow.

## Architecture

### Core Services

1. **Content Generation**
   - **Gemini (Vertex AI)**: Generates engaging text content for social media posts
   - **Imagen (Vertex AI)**: Creates eye-catching images to accompany posts

2. **Storage**
   - **Cloud Firestore**: Stores content metadata, schedules, and post status
   - **Cloud Storage**: Stores generated media files (images, videos)

3. **Automation**
   - **Cloud Scheduler**: Triggers the posting agent at regular intervals
   - **Cloud Run**: Hosts the agent that automatically posts scheduled content

### Workflow

```
User Input → AI Generation → User Review/Approval → Scheduling → Automated Posting
```

1. **Generate**: User provides a topic, AI generates text and image content
2. **Review**: User reviews and approves/rejects the generated content
3. **Schedule**: User schedules approved content for future posting
4. **Post**: Cloud Scheduler triggers Cloud Run agent to post at scheduled time

## Features

- 🤖 AI-powered content generation with Gemini and Imagen
- 📝 Multi-platform support (Twitter, Facebook, Instagram)
- ✅ Manual review and approval workflow
- 📅 Flexible scheduling system
- 🔄 Automated posting via Cloud Run agent
- 💾 Persistent storage with Firestore and Cloud Storage
- 🎨 User-friendly web interface

## Prerequisites

- Google Cloud Platform account
- Node.js 18+ installed
- Google Cloud Project with the following APIs enabled:
  - Vertex AI API
  - Cloud Firestore API
  - Cloud Storage API
  - Cloud Run API
  - Cloud Scheduler API

## Setup

### 1. Clone the Repository

```bash
git clone https://github.com/SaiDrive/Hi-.git
cd Hi-
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Google Cloud

```bash
# Set your project ID
export GOOGLE_CLOUD_PROJECT=your-project-id

# Authenticate with Google Cloud
gcloud auth application-default login

# Enable required APIs
gcloud services enable \
  aiplatform.googleapis.com \
  firestore.googleapis.com \
  storage.googleapis.com \
  run.googleapis.com \
  cloudscheduler.googleapis.com
```

### 4. Create Cloud Storage Bucket

```bash
gsutil mb -p ${GOOGLE_CLOUD_PROJECT} -l us-central1 gs://your-bucket-name
gsutil iam ch allUsers:objectViewer gs://your-bucket-name
```

### 5. Initialize Firestore

```bash
gcloud firestore databases create --location=us-central1
```

### 6. Configure Environment Variables

Copy `.env.example` to `.env` and update with your values:

```bash
cp .env.example .env
```

Edit `.env`:
```
GOOGLE_CLOUD_PROJECT=your-project-id
GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account-key.json
VERTEX_AI_LOCATION=us-central1
STORAGE_BUCKET=your-bucket-name
PORT=3000
```

### 7. Deploy Cloud Run Agent

```bash
# Build and deploy to Cloud Run
gcloud run deploy brand-ambassador-agent \
  --source ./functions \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars GOOGLE_CLOUD_PROJECT=${GOOGLE_CLOUD_PROJECT},STORAGE_BUCKET=your-bucket-name
```

### 8. Set Up Cloud Scheduler

```bash
# Get Cloud Run URL
CLOUD_RUN_URL=$(gcloud run services describe brand-ambassador-agent --region us-central1 --format='value(status.url)')

# Create scheduler job (runs every 5 minutes)
gcloud scheduler jobs create http brand-ambassador-scheduler \
  --location us-central1 \
  --schedule="*/5 * * * *" \
  --uri="${CLOUD_RUN_URL}/execute" \
  --http-method=POST \
  --time-zone="America/New_York"
```

## Usage

### Start the API Server

```bash
npm start
```

The API server will run on `http://localhost:3000`

### Access the Web UI

Open `frontend/index.html` in your browser or serve it with a static file server:

```bash
cd frontend
python3 -m http.server 8000
```

Then visit `http://localhost:8000`

### Generate Content

1. Enter a topic or theme in the web UI
2. Select the target platform (Twitter, Facebook, Instagram)
3. Click "Generate with AI"
4. Review the generated text and image

### Approve and Schedule

1. Click "✓ Approve" to approve the content
2. Select a date and time for posting
3. Click "Schedule Post"

### Automated Posting

The Cloud Scheduler will automatically trigger the Cloud Run agent every 5 minutes. The agent will:
1. Query Firestore for posts due to be published
2. Download media from Cloud Storage
3. Post to the configured social media platforms
4. Mark posts as published in Firestore

## API Endpoints

### Content Generation

- `POST /api/content/generate` - Generate new content
- `GET /api/content` - List all content
- `GET /api/content/:id` - Get specific content
- `PATCH /api/content/:id/approve` - Approve content
- `PATCH /api/content/:id/reject` - Reject content

### Scheduling

- `POST /api/schedule` - Schedule a post
- `GET /api/schedule` - List scheduled posts
- `GET /api/schedule/due` - Get posts due for posting
- `DELETE /api/schedule/:id` - Cancel scheduled post

## Project Structure

```
.
├── src/
│   ├── api/
│   │   ├── server.js              # Express API server
│   │   └── routes/
│   │       ├── content-routes.js  # Content generation endpoints
│   │       └── schedule-routes.js # Scheduling endpoints
│   └── services/
│       ├── vertexai-service.js    # Vertex AI integration
│       ├── firestore-service.js   # Firestore operations
│       ├── storage-service.js     # Cloud Storage operations
│       └── social-media-service.js # Social media posting
├── functions/
│   └── scheduler-agent.js         # Cloud Run agent
├── frontend/
│   ├── index.html                 # Web UI
│   ├── style.css                  # Styles
│   └── app.js                     # Frontend logic
├── config/
│   ├── cloud-scheduler.yaml       # Scheduler configuration
│   ├── firestore.rules           # Firestore security rules
│   └── storage.rules             # Storage security rules
├── Dockerfile                     # Cloud Run container
└── package.json                   # Dependencies

```

## Development

### Run in Development Mode

```bash
npm run dev
```

### Test the Scheduler Agent Locally

```bash
npm run agent
```

## Security

- Firestore and Cloud Storage security rules are provided in the `config/` directory
- Deploy security rules:

```bash
# Deploy Firestore rules
firebase deploy --only firestore:rules

# Deploy Storage rules
firebase deploy --only storage:rules
```

## Social Media Integration

The `social-media-service.js` includes placeholder implementations for posting to social media platforms. To integrate with actual platforms:

1. **Twitter**: Use the Twitter API v2 client library
2. **Facebook**: Use the Facebook Graph API
3. **Instagram**: Use the Instagram Graph API

Update the `.env` file with your API credentials for each platform.

## Monitoring

- View Cloud Run logs: `gcloud run services logs read brand-ambassador-agent --region us-central1`
- View Cloud Scheduler logs: `gcloud scheduler jobs describe brand-ambassador-scheduler --location us-central1`
- Monitor in Google Cloud Console: [Cloud Run](https://console.cloud.google.com/run), [Cloud Scheduler](https://console.cloud.google.com/cloudscheduler)

## Cost Optimization

- Adjust Cloud Scheduler frequency based on your posting needs
- Use Cloud Run's automatic scaling (scales to zero when not in use)
- Set reasonable limits on content generation API calls
- Consider using Cloud Storage lifecycle policies for old media files

## Troubleshooting

### Vertex AI errors
- Ensure Vertex AI API is enabled
- Check service account has `aiplatform.user` role
- Verify location is supported for Vertex AI

### Firestore errors
- Ensure Firestore is initialized in your project
- Check security rules allow your operations
- Verify service account has `datastore.user` role

### Cloud Storage errors
- Ensure bucket exists and is accessible
- Check service account has `storage.objectAdmin` role
- Verify bucket permissions allow public read if needed

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

See [LICENSE](LICENSE) file for details.
