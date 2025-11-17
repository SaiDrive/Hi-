const express = require('express');
const router = express.Router();
const FirestoreService = require('../../services/firestore-service');
const { Timestamp } = require('@google-cloud/firestore');

const firestore = new FirestoreService();

/**
 * POST /api/schedule
 * Schedule a post
 */
router.post('/', async (req, res, next) => {
  try {
    const { contentId, scheduledTime, platform, socialAccountId } = req.body;

    if (!contentId || !scheduledTime) {
      return res.status(400).json({
        error: 'contentId and scheduledTime are required'
      });
    }

    // Verify content exists and is approved
    const content = await firestore.getContent(contentId);
    if (content.status !== 'approved') {
      return res.status(400).json({
        error: 'Content must be approved before scheduling'
      });
    }

    // Convert scheduled time to Firestore Timestamp
    const scheduledTimestamp = Timestamp.fromDate(new Date(scheduledTime));

    const scheduleId = await firestore.schedulePost({
      contentId,
      scheduledTime: scheduledTimestamp,
      platform: platform || content.platform,
      socialAccountId,
      text: content.text,
      imageUrl: content.imageUrl
    });

    res.json({
      scheduleId,
      contentId,
      scheduledTime,
      status: 'scheduled',
      message: 'Post scheduled successfully'
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/schedule
 * List scheduled posts
 */
router.get('/', async (req, res, next) => {
  try {
    const { posted, limit } = req.query;

    const filters = {};
    if (posted !== undefined) {
      filters.posted = posted === 'true';
    }
    if (limit) {
      filters.limit = parseInt(limit);
    }

    const scheduledPosts = await firestore.listScheduledPosts(filters);

    res.json({
      scheduledPosts,
      count: scheduledPosts.length
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/schedule/due
 * Get posts that are due to be posted
 */
router.get('/due', async (req, res, next) => {
  try {
    const duePosts = await firestore.getDuePosts();

    res.json({
      duePosts,
      count: duePosts.length
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/schedule/:id
 * Cancel a scheduled post
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    // Get the scheduled post
    const doc = await firestore.db.collection(firestore.scheduleCollection).doc(id).get();
    
    if (!doc.exists) {
      return res.status(404).json({ error: 'Scheduled post not found' });
    }

    if (doc.data().posted) {
      return res.status(400).json({ error: 'Cannot cancel a post that has already been posted' });
    }

    // Delete the schedule
    await firestore.db.collection(firestore.scheduleCollection).doc(id).delete();

    res.json({
      scheduleId: id,
      message: 'Scheduled post cancelled successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
