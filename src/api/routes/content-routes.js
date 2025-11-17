const express = require('express');
const router = express.Router();
const VertexAIService = require('../../services/vertexai-service');
const FirestoreService = require('../../services/firestore-service');
const StorageService = require('../../services/storage-service');

const vertexAI = new VertexAIService();
const firestore = new FirestoreService();
const storage = new StorageService();

/**
 * POST /api/content/generate
 * Generate new content with AI
 */
router.post('/generate', async (req, res, next) => {
  try {
    const { topic, platform } = req.body;

    if (!topic) {
      return res.status(400).json({ error: 'Topic is required' });
    }

    // Generate content using Vertex AI
    const generatedContent = await vertexAI.generateSocialMediaPost(
      topic,
      platform || 'twitter'
    );

    // Upload image to Cloud Storage
    const imageUpload = await storage.uploadMedia(
      generatedContent.image,
      'image/png',
      'generated-images'
    );

    // Save metadata to Firestore
    const contentId = await firestore.saveContent({
      topic,
      platform: generatedContent.platform,
      text: generatedContent.text,
      imageUrl: imageUpload.publicUrl,
      imagePath: imageUpload.fileName
    });

    res.json({
      contentId,
      topic,
      platform: generatedContent.platform,
      text: generatedContent.text,
      imageUrl: imageUpload.publicUrl,
      status: 'pending_review'
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/content
 * List all content
 */
router.get('/', async (req, res, next) => {
  try {
    const { status, platform, limit } = req.query;

    const filters = {};
    if (status) filters.status = status;
    if (platform) filters.platform = platform;
    if (limit) filters.limit = parseInt(limit);

    const content = await firestore.listContent(filters);

    res.json({
      content,
      count: content.length
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/content/:id
 * Get specific content by ID
 */
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const content = await firestore.getContent(id);

    res.json(content);
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/content/:id/approve
 * Approve content for scheduling
 */
router.patch('/:id/approve', async (req, res, next) => {
  try {
    const { id } = req.params;

    await firestore.updateContentStatus(id, 'approved');

    res.json({
      contentId: id,
      status: 'approved',
      message: 'Content approved successfully'
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/content/:id/reject
 * Reject content
 */
router.patch('/:id/reject', async (req, res, next) => {
  try {
    const { id } = req.params;

    await firestore.updateContentStatus(id, 'rejected');

    res.json({
      contentId: id,
      status: 'rejected',
      message: 'Content rejected'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
