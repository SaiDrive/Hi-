# Usage Examples

This document provides practical examples of using the Brand Ambassador app.

## Table of Contents

- [Basic Workflow](#basic-workflow)
- [API Examples](#api-examples)
- [Advanced Use Cases](#advanced-use-cases)
- [Troubleshooting Examples](#troubleshooting-examples)

## Basic Workflow

### Example 1: Generate a Simple Post

**Scenario**: Generate a Twitter post about a product launch

1. **Input**:
   - Topic: "Exciting new product launch - our revolutionary smart home device"
   - Platform: Twitter

2. **AI Generation**:
   ```json
   {
     "text": "🚀 Introducing our revolutionary smart home device! Transform your living space with cutting-edge technology that learns and adapts to your lifestyle. Pre-order now and be among the first to experience the future of home automation! #SmartHome #Innovation #TechLaunch",
     "imageUrl": "https://storage.googleapis.com/bucket/generated-images/uuid.png"
   }
   ```

3. **Review & Approve**: User reviews the content and approves

4. **Schedule**: Set posting time to tomorrow at 9:00 AM

5. **Automated Post**: Cloud Run agent posts at scheduled time

### Example 2: Multi-Platform Campaign

**Scenario**: Create posts for Twitter, Facebook, and Instagram about the same topic

```javascript
// Generate Twitter post
POST /api/content/generate
{
  "topic": "Company milestone - 1 million customers",
  "platform": "twitter"
}

// Generate Facebook post (longer format)
POST /api/content/generate
{
  "topic": "Company milestone - 1 million customers celebration",
  "platform": "facebook"
}

// Generate Instagram post (visual focus)
POST /api/content/generate
{
  "topic": "Company milestone - 1 million customers visual celebration",
  "platform": "instagram"
}
```

## API Examples

### Generate Content

```bash
curl -X POST http://localhost:3000/api/content/generate \
  -H "Content-Type: application/json" \
  -d '{
    "topic": "New blog post about AI trends",
    "platform": "twitter"
  }'
```

**Response**:
```json
{
  "contentId": "abc123",
  "topic": "New blog post about AI trends",
  "platform": "twitter",
  "text": "🤖 Diving deep into AI trends that are shaping 2024...",
  "imageUrl": "https://storage.googleapis.com/bucket/generated-images/xyz.png",
  "status": "pending_review"
}
```

### List Pending Content

```bash
curl http://localhost:3000/api/content?status=pending_review
```

**Response**:
```json
{
  "content": [
    {
      "id": "abc123",
      "topic": "New blog post about AI trends",
      "platform": "twitter",
      "text": "🤖 Diving deep into AI trends...",
      "status": "pending_review",
      "createdAt": {
        "_seconds": 1234567890,
        "_nanoseconds": 0
      }
    }
  ],
  "count": 1
}
```

### Approve Content

```bash
curl -X PATCH http://localhost:3000/api/content/abc123/approve
```

**Response**:
```json
{
  "contentId": "abc123",
  "status": "approved",
  "message": "Content approved successfully"
}
```

### Schedule Post

```bash
curl -X POST http://localhost:3000/api/schedule \
  -H "Content-Type: application/json" \
  -d '{
    "contentId": "abc123",
    "scheduledTime": "2024-01-15T09:00:00Z",
    "platform": "twitter",
    "socialAccountId": "my_twitter_account"
  }'
```

**Response**:
```json
{
  "scheduleId": "def456",
  "contentId": "abc123",
  "scheduledTime": "2024-01-15T09:00:00Z",
  "status": "scheduled",
  "message": "Post scheduled successfully"
}
```

### View Scheduled Posts

```bash
curl http://localhost:3000/api/schedule?posted=false
```

**Response**:
```json
{
  "scheduledPosts": [
    {
      "id": "def456",
      "contentId": "abc123",
      "scheduledTime": {
        "_seconds": 1234567890,
        "_nanoseconds": 0
      },
      "platform": "twitter",
      "text": "🤖 Diving deep into AI trends...",
      "posted": false,
      "status": "scheduled"
    }
  ],
  "count": 1
}
```

## Advanced Use Cases

### Use Case 1: Batch Content Generation

Generate multiple posts for a content calendar:

```javascript
const topics = [
  "Monday motivation quote",
  "Tuesday tech tip",
  "Wednesday product feature highlight",
  "Thursday customer testimonial",
  "Friday fun fact"
];

for (const topic of topics) {
  const response = await fetch('http://localhost:3000/api/content/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, platform: 'twitter' })
  });
  
  const data = await response.json();
  console.log(`Generated: ${data.contentId}`);
}
```

### Use Case 2: Scheduled Content Series

Create a week-long campaign:

```javascript
const baseDate = new Date('2024-01-15T10:00:00Z');
const topics = [
  'Day 1: Product announcement teaser',
  'Day 2: Feature showcase',
  'Day 3: Customer benefits',
  'Day 4: Behind the scenes',
  'Day 5: Launch day celebration'
];

for (let i = 0; i < topics.length; i++) {
  // Generate content
  const generateResponse = await fetch('http://localhost:3000/api/content/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      topic: topics[i], 
      platform: 'twitter' 
    })
  });
  
  const content = await generateResponse.json();
  
  // Auto-approve (in production, add review step)
  await fetch(`http://localhost:3000/api/content/${content.contentId}/approve`, {
    method: 'PATCH'
  });
  
  // Schedule for next day
  const scheduledDate = new Date(baseDate);
  scheduledDate.setDate(scheduledDate.getDate() + i);
  
  await fetch('http://localhost:3000/api/schedule', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contentId: content.contentId,
      scheduledTime: scheduledDate.toISOString(),
      platform: 'twitter'
    })
  });
}
```

### Use Case 3: Custom Content Modification

Generate and modify content before approval:

```javascript
// Generate initial content
const response = await fetch('http://localhost:3000/api/content/generate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    topic: 'Summer sale announcement', 
    platform: 'twitter' 
  })
});

const content = await response.json();

// Get content details
const detailResponse = await fetch(`http://localhost:3000/api/content/${content.contentId}`);
const details = await detailResponse.json();

// Modify text (in your application logic)
const modifiedText = details.text + '\n\nUse code: SUMMER2024 for 20% off!';

// Update in Firestore (would need to add an update endpoint)
// Then approve and schedule
```

### Use Case 4: Cross-Platform Posting

Post the same content to multiple platforms at once:

```javascript
const topic = 'New partnership announcement';
const platforms = ['twitter', 'facebook', 'instagram'];
const scheduleTime = '2024-01-15T14:00:00Z';

const contentIds = {};

// Generate content for each platform
for (const platform of platforms) {
  const response = await fetch('http://localhost:3000/api/content/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, platform })
  });
  
  const content = await response.json();
  contentIds[platform] = content.contentId;
  
  // Approve
  await fetch(`http://localhost:3000/api/content/${content.contentId}/approve`, {
    method: 'PATCH'
  });
  
  // Schedule
  await fetch('http://localhost:3000/api/schedule', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contentId: content.contentId,
      scheduledTime: scheduleTime,
      platform
    })
  });
}

console.log('Scheduled across all platforms:', contentIds);
```

## Troubleshooting Examples

### Check Scheduler Agent Status

```bash
# View recent logs
gcloud run services logs read brand-ambassador-agent \
  --region us-central1 \
  --limit 50

# Test the agent manually
curl -X POST https://your-cloud-run-url/execute
```

### Debug Failed Posts

```javascript
// Check for due posts that weren't posted
const response = await fetch('http://localhost:3000/api/schedule/due');
const duePosts = await response.json();

console.log('Posts that should have been posted:', duePosts);

// Check the status of specific scheduled post
const scheduleResponse = await fetch('http://localhost:3000/api/schedule');
const scheduled = await scheduleResponse.json();

scheduled.scheduledPosts.forEach(post => {
  const scheduledTime = new Date(post.scheduledTime._seconds * 1000);
  const now = new Date();
  
  if (scheduledTime < now && !post.posted) {
    console.log('Failed to post:', post.id, 'scheduled for:', scheduledTime);
  }
});
```

### Verify Content Generation

```javascript
// Test Vertex AI connection
const testGeneration = async () => {
  try {
    const response = await fetch('http://localhost:3000/api/content/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        topic: 'Test post', 
        platform: 'twitter' 
      })
    });
    
    if (!response.ok) {
      console.error('Generation failed:', await response.text());
      return;
    }
    
    const data = await response.json();
    console.log('✓ Generation successful:', data.contentId);
    console.log('Text length:', data.text.length);
    console.log('Image URL:', data.imageUrl);
  } catch (error) {
    console.error('Error:', error.message);
  }
};

testGeneration();
```

### Monitor Storage Usage

```bash
# Check bucket size
gsutil du -sh gs://your-bucket-name

# List recent uploads
gsutil ls -l gs://your-bucket-name/generated-images/ | tail -20

# Check specific file
gsutil stat gs://your-bucket-name/generated-images/filename.png
```

### Firestore Query Examples

```javascript
// Using the Firestore service directly
const FirestoreService = require('./src/services/firestore-service');
const firestore = new FirestoreService();

// Get all content created today
const today = new Date();
today.setHours(0, 0, 0, 0);

const content = await firestore.listContent();
const todayContent = content.filter(item => {
  const created = new Date(item.createdAt._seconds * 1000);
  return created >= today;
});

console.log(`Created today: ${todayContent.length} items`);

// Check for stuck posts (scheduled but not posted after 1 hour)
const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
const scheduled = await firestore.listScheduledPosts({ posted: false });

const stuckPosts = scheduled.filter(post => {
  const scheduledTime = new Date(post.scheduledTime._seconds * 1000);
  return scheduledTime < oneHourAgo;
});

console.log('Stuck posts:', stuckPosts.length);
```

## Integration Examples

### Slack Notification on Post

```javascript
// Add to functions/scheduler-agent.js after successful post
const notifySlack = async (postResult) => {
  await fetch(process.env.SLACK_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: `✓ Posted to ${postResult.platform}: ${postResult.postId}`
    })
  });
};
```

### Email Digest of Pending Content

```javascript
// Weekly digest of pending content
const sendWeeklyDigest = async () => {
  const pending = await firestore.listContent({ status: 'pending_review' });
  
  const emailContent = `
    <h2>Weekly Content Review</h2>
    <p>You have ${pending.length} posts pending review:</p>
    <ul>
      ${pending.map(item => `
        <li>
          <strong>${item.topic}</strong> (${item.platform})
          <br>Created: ${new Date(item.createdAt._seconds * 1000).toLocaleDateString()}
        </li>
      `).join('')}
    </ul>
  `;
  
  // Send email using your preferred service
};
```

## Testing Checklist

Use this checklist to verify your setup:

```bash
# 1. Health check
curl http://localhost:3000/health

# 2. Generate content
curl -X POST http://localhost:3000/api/content/generate \
  -H "Content-Type: application/json" \
  -d '{"topic":"Test","platform":"twitter"}'

# 3. List content
curl http://localhost:3000/api/content

# 4. Check scheduled posts
curl http://localhost:3000/api/schedule

# 5. Test Cloud Run agent (if deployed)
curl -X POST https://your-cloud-run-url/execute
```

## Best Practices

1. **Always review AI-generated content** before approval
2. **Schedule posts during optimal times** for your audience
3. **Monitor the scheduler agent logs** for failures
4. **Use consistent naming** for topics to track campaigns
5. **Implement rate limiting** to avoid API quota issues
6. **Regular backups** of Firestore data
7. **Test in development** before scheduling to production accounts

## Additional Resources

- [Google Vertex AI Documentation](https://cloud.google.com/vertex-ai/docs)
- [Firestore Documentation](https://cloud.google.com/firestore/docs)
- [Cloud Run Documentation](https://cloud.google.com/run/docs)
- [Cloud Scheduler Documentation](https://cloud.google.com/scheduler/docs)