require('dotenv').config();
const FirestoreService = require('../src/services/firestore-service');
const StorageService = require('../src/services/storage-service');
const SocialMediaService = require('../src/services/social-media-service');

const firestore = new FirestoreService();
const storage = new StorageService();
const socialMedia = new SocialMediaService();

/**
 * Main function for the scheduler agent
 * This is triggered by Cloud Scheduler periodically
 */
async function processScheduledPosts() {
  console.log('Scheduler agent started at:', new Date().toISOString());

  try {
    // Get all posts that are due to be posted
    const duePosts = await firestore.getDuePosts();
    console.log(`Found ${duePosts.length} posts due for posting`);

    if (duePosts.length === 0) {
      console.log('No posts to process');
      return { processed: 0, success: 0, failed: 0 };
    }

    const results = {
      processed: duePosts.length,
      success: 0,
      failed: 0,
      errors: []
    };

    // Process each post
    for (const post of duePosts) {
      try {
        console.log(`Processing post ${post.id} for platform ${post.platform}`);

        // Download media if needed
        let mediaBuffer = null;
        if (post.imageUrl) {
          const fileName = post.imageUrl.split('/').pop();
          mediaBuffer = await storage.downloadMedia(`generated-images/${fileName}`);
        }

        // Post to social media
        const postResult = await socialMedia.post(
          post.platform,
          post.text,
          mediaBuffer,
          post.socialAccountId
        );

        console.log(`Successfully posted ${post.id}:`, postResult);

        // Mark as posted in Firestore
        await firestore.markAsPosted(post.id);

        results.success++;
      } catch (error) {
        console.error(`Error posting ${post.id}:`, error);
        results.failed++;
        results.errors.push({
          postId: post.id,
          error: error.message
        });
      }
    }

    console.log('Scheduler agent completed:', results);
    return results;
  } catch (error) {
    console.error('Fatal error in scheduler agent:', error);
    throw error;
  }
}

/**
 * Express handler for Cloud Run
 */
async function handleRequest(req, res) {
  try {
    const results = await processScheduledPosts();
    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      results
    });
  } catch (error) {
    console.error('Error in scheduler agent:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
}

// For Cloud Run deployment
if (require.main === module) {
  const express = require('express');
  const app = express();
  const PORT = process.env.PORT || 8080;

  app.post('/execute', handleRequest);
  app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.listen(PORT, () => {
    console.log(`Scheduler agent listening on port ${PORT}`);
  });
} else {
  // For direct execution (local testing)
  processScheduledPosts()
    .then(results => {
      console.log('Completed successfully:', results);
      process.exit(0);
    })
    .catch(error => {
      console.error('Failed:', error);
      process.exit(1);
    });
}

module.exports = { processScheduledPosts, handleRequest };
