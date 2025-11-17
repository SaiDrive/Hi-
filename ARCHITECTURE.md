# Architecture Documentation

## System Architecture

The Brand Ambassador app is built on Google Cloud Platform using a serverless architecture that enables automated, AI-powered social media content creation and posting.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                          User Interface                          │
│                    (Web App - frontend/)                         │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ HTTPS
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                         API Server                               │
│                    (Express - src/api/)                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │   Content    │  │  Schedule    │  │   Health     │         │
│  │   Routes     │  │   Routes     │  │   Check      │         │
│  └──────────────┘  └──────────────┘  └──────────────┘         │
└───────┬──────────────────────┬──────────────────┬──────────────┘
        │                      │                  │
        │                      │                  │
        ▼                      ▼                  ▼
┌───────────────┐    ┌─────────────────┐    ┌──────────────┐
│  Vertex AI    │    │   Firestore     │    │Cloud Storage │
│   Service     │    │    Service      │    │   Service    │
│               │    │                 │    │              │
│ ┌───────────┐ │    │ ┌─────────────┐ │    │ ┌──────────┐ │
│ │  Gemini   │ │    │ │  Content    │ │    │ │Generated │ │
│ │  (Text)   │ │    │ │ Collection  │ │    │ │  Images  │ │
│ └───────────┘ │    │ └─────────────┘ │    │ └──────────┘ │
│               │    │                 │    │              │
│ ┌───────────┐ │    │ ┌─────────────┐ │    │ ┌──────────┐ │
│ │  Imagen   │ │    │ │ Scheduled   │ │    │ │  Media   │ │
│ │ (Images)  │ │    │ │   Posts     │ │    │ │  Files   │ │
│ └───────────┘ │    │ └─────────────┘ │    │ └──────────┘ │
└───────────────┘    └─────────────────┘    └──────────────┘
                              ▲
                              │
                              │ Query Due Posts
                              │
┌─────────────────────────────────────────────────────────────────┐
│                      Cloud Scheduler                             │
│                   (Periodic Trigger)                             │
│                    Every 5 minutes                               │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ HTTP POST
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Cloud Run Agent                              │
│                (functions/scheduler-agent.js)                    │
│                                                                  │
│  1. Query Firestore for due posts                               │
│  2. Download media from Cloud Storage                           │
│  3. Post to social media platforms                              │
│  4. Mark posts as completed in Firestore                        │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ API Calls
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Social Media Platforms                         │
│                                                                  │
│    ┌──────────┐      ┌──────────┐      ┌──────────┐           │
│    │ Twitter  │      │ Facebook │      │Instagram │           │
│    │   API    │      │   API    │      │   API    │           │
│    └──────────┘      └──────────┘      └──────────┘           │
└─────────────────────────────────────────────────────────────────┘
```

## Component Details

### 1. Frontend (Web UI)

**Location**: `frontend/`

**Technology**: HTML, CSS, JavaScript

**Responsibilities**:
- User interface for content generation
- Display AI-generated content for review
- Content approval/rejection workflow
- Scheduling interface
- View pending and scheduled posts

**Key Features**:
- Responsive design
- Real-time status updates
- Image preview
- Date/time picker for scheduling

### 2. API Server

**Location**: `src/api/`

**Technology**: Node.js, Express

**Endpoints**:

#### Content Endpoints
- `POST /api/content/generate` - Generate new content with AI
- `GET /api/content` - List all content with filters
- `GET /api/content/:id` - Get specific content
- `PATCH /api/content/:id/approve` - Approve content
- `PATCH /api/content/:id/reject` - Reject content

#### Schedule Endpoints
- `POST /api/schedule` - Schedule a post
- `GET /api/schedule` - List scheduled posts
- `GET /api/schedule/due` - Get posts due for posting
- `DELETE /api/schedule/:id` - Cancel scheduled post

### 3. Services Layer

#### Vertex AI Service

**Location**: `src/services/vertexai-service.js`

**Functions**:
- `generateText(prompt, options)` - Generate text using Gemini
- `generateImage(prompt, options)` - Generate images using Imagen
- `generateSocialMediaPost(topic, platform)` - Complete post generation

**Vertex AI Models**:
- **Gemini 1.5 Flash**: Fast text generation for social media posts
- **Imagen**: High-quality image generation

**Platform-Specific Optimizations**:
- Twitter: 280 character limit, 16:9 images
- Facebook: 63,206 character limit, 1.91:1 images
- Instagram: 2,200 character limit, 1:1 images

#### Firestore Service

**Location**: `src/services/firestore-service.js`

**Collections**:

1. **content** - Stores generated content metadata
   ```javascript
   {
     topic: string,
     platform: string,
     text: string,
     imageUrl: string,
     imagePath: string,
     status: 'pending_review' | 'approved' | 'rejected',
     createdAt: Timestamp,
     updatedAt: Timestamp
   }
   ```

2. **scheduled_posts** - Stores scheduled post information
   ```javascript
   {
     contentId: string,
     scheduledTime: Timestamp,
     platform: string,
     text: string,
     imageUrl: string,
     socialAccountId: string,
     status: 'scheduled' | 'posted',
     posted: boolean,
     postedAt: Timestamp,
     createdAt: Timestamp
   }
   ```

**Functions**:
- `saveContent(content)` - Save generated content
- `getContent(contentId)` - Retrieve specific content
- `listContent(filters)` - List content with filters
- `updateContentStatus(contentId, status)` - Update content status
- `schedulePost(schedule)` - Create scheduled post
- `getDuePosts()` - Get posts ready for publishing
- `markAsPosted(scheduleId)` - Mark post as published

#### Cloud Storage Service

**Location**: `src/services/storage-service.js`

**Bucket Structure**:
```
gs://bucket-name/
├── generated-images/
│   ├── {uuid}.png
│   └── {uuid}.jpg
└── media/
    └── {uuid}.{ext}
```

**Functions**:
- `uploadMedia(fileBuffer, mimeType, folder)` - Upload media files
- `downloadMedia(fileName)` - Download media files
- `deleteMedia(fileName)` - Delete media files
- `listFiles(folder)` - List files in folder

#### Social Media Service

**Location**: `src/services/social-media-service.js`

**Functions**:
- `post(platform, text, mediaBuffer, accountId)` - Generic post function
- `postTwitter(text, mediaBuffer, accountId)` - Twitter-specific posting
- `postFacebook(text, mediaBuffer, accountId)` - Facebook-specific posting
- `postInstagram(text, mediaBuffer, accountId)` - Instagram-specific posting

**Integration Points**:
- Twitter API v2
- Facebook Graph API
- Instagram Graph API

### 4. Cloud Run Agent

**Location**: `functions/scheduler-agent.js`

**Trigger**: HTTP POST from Cloud Scheduler (every 5 minutes)

**Workflow**:
1. Receive trigger from Cloud Scheduler
2. Query Firestore for posts with `scheduledTime <= now` and `posted = false`
3. For each due post:
   - Download media from Cloud Storage
   - Call Social Media Service to post
   - Update Firestore to mark as posted
4. Return execution summary

**Configuration**:
- Memory: 512Mi
- Timeout: 300 seconds
- Concurrency: 1 (sequential processing)
- Scale to zero when not in use

### 5. Cloud Scheduler

**Configuration**: `config/cloud-scheduler.yaml`

**Schedule**: Every 5 minutes (`*/5 * * * *`)

**Purpose**: Trigger the Cloud Run agent periodically

**Benefits**:
- Reliable execution
- Automatic retry on failure
- Configurable schedule
- Serverless (no infrastructure management)

## Data Flow

### Content Generation Flow

```
1. User submits topic → API Server
2. API Server → Vertex AI Service (Gemini) → Generate text
3. API Server → Vertex AI Service (Imagen) → Generate image
4. Vertex AI Service → Returns generated content
5. API Server → Storage Service → Upload image to Cloud Storage
6. API Server → Firestore Service → Save metadata
7. API Server → Returns content to user
8. User reviews content in UI
```

### Approval and Scheduling Flow

```
1. User approves content → API Server
2. API Server → Firestore Service → Update status to 'approved'
3. User schedules post → API Server
4. API Server → Firestore Service → Create scheduled post entry
5. Confirmation returned to user
```

### Automated Posting Flow

```
1. Cloud Scheduler triggers → Cloud Run Agent (every 5 minutes)
2. Cloud Run Agent → Firestore Service → Query for due posts
3. For each due post:
   a. Cloud Run Agent → Storage Service → Download media
   b. Cloud Run Agent → Social Media Service → Post to platform
   c. Cloud Run Agent → Firestore Service → Mark as posted
4. Cloud Run Agent → Returns execution summary
```

## Security Architecture

### Authentication & Authorization

- **API Server**: Can be configured with authentication middleware
- **Cloud Run**: Uses OIDC tokens for scheduler authentication
- **Firestore**: Security rules restrict access to authenticated users
- **Cloud Storage**: Public read for published media, write requires authentication

### Service Account Permissions

The service account requires the following IAM roles:
- `roles/aiplatform.user` - Access Vertex AI APIs
- `roles/datastore.user` - Read/write Firestore
- `roles/storage.objectAdmin` - Manage Cloud Storage objects

### Secrets Management

Sensitive data stored in:
- Google Secret Manager (recommended for production)
- Environment variables (development)

## Scalability Considerations

### Horizontal Scaling

- **API Server**: Can be deployed to Cloud Run for automatic scaling
- **Cloud Run Agent**: Processes posts sequentially but can handle multiple concurrent requests
- **Firestore**: Automatically scales with load
- **Cloud Storage**: Automatically scales

### Performance Optimizations

1. **Caching**: Consider adding Redis for frequently accessed content
2. **Batch Processing**: Agent processes multiple posts in a single invocation
3. **Async Operations**: Non-blocking I/O for external API calls
4. **Connection Pooling**: Reuse Firestore and Storage connections

### Rate Limiting

Consider implementing rate limiting for:
- Content generation requests (prevent abuse)
- Social media API calls (respect platform limits)
- Storage operations (cost control)

## Monitoring & Observability

### Metrics to Monitor

1. **Content Generation**
   - Generation success rate
   - Average generation time
   - Cost per generation

2. **Posting Success**
   - Posts delivered vs. scheduled
   - Delivery latency
   - Failure rate by platform

3. **System Health**
   - API response times
   - Error rates
   - Resource utilization

### Logging

All components log to Cloud Logging:
- API Server: Request/response logs, errors
- Cloud Run Agent: Execution logs, posting results
- Services: Operation logs, errors

### Alerting

Recommended alerts:
- High error rate in content generation
- Failed posts exceeding threshold
- Cloud Run agent execution failures
- Budget alerts for cost control

## Cost Optimization

### Cost Breakdown

1. **Vertex AI**: Pay per request
   - Gemini: ~$0.001 per request
   - Imagen: ~$0.02 per image

2. **Cloud Storage**: Pay for storage and operations
   - Storage: $0.02 per GB/month
   - Operations: Minimal

3. **Firestore**: Pay for reads/writes
   - Reads: $0.06 per 100K
   - Writes: $0.18 per 100K

4. **Cloud Run**: Pay for execution time
   - $0.00002400 per vCPU-second
   - Scales to zero when idle

5. **Cloud Scheduler**: Minimal cost
   - $0.10 per job per month

### Cost Optimization Strategies

1. Implement caching for generated content
2. Adjust scheduler frequency based on needs
3. Use Cloud Storage lifecycle policies
4. Monitor and set budget alerts
5. Consider batch processing for high volumes

## Disaster Recovery

### Backup Strategy

1. **Firestore**: Automated daily backups
2. **Cloud Storage**: Versioning enabled
3. **Configuration**: Version controlled in Git

### Recovery Procedures

1. **Data Loss**: Restore from Firestore backups
2. **Service Outage**: Cloud Run auto-restarts
3. **Configuration Error**: Rollback deployment

## Future Enhancements

1. **Multi-language support**: Generate content in multiple languages
2. **Content analytics**: Track post performance
3. **A/B testing**: Generate multiple variants
4. **User authentication**: Multi-user support
5. **Advanced scheduling**: Optimal posting times
6. **Content calendar**: Visual planning interface
7. **Template library**: Reusable content templates
8. **Approval workflows**: Multi-level approvals