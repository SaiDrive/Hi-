const { Firestore } = require('@google-cloud/firestore');

class FirestoreService {
  constructor() {
    this.db = new Firestore({
      projectId: process.env.GOOGLE_CLOUD_PROJECT
    });
    this.contentCollection = process.env.FIRESTORE_CONTENT_COLLECTION || 'content';
    this.scheduleCollection = process.env.FIRESTORE_SCHEDULE_COLLECTION || 'scheduled_posts';
  }

  /**
   * Save generated content metadata
   * @param {Object} content - Content object
   * @returns {Promise<string>} Document ID
   */
  async saveContent(content) {
    try {
      const docRef = await this.db.collection(this.contentCollection).add({
        ...content,
        createdAt: Firestore.Timestamp.now(),
        status: 'pending_review'
      });
      return docRef.id;
    } catch (error) {
      console.error('Error saving content to Firestore:', error);
      throw new Error(`Failed to save content: ${error.message}`);
    }
  }

  /**
   * Get content by ID
   * @param {string} contentId - Content document ID
   * @returns {Promise<Object>} Content object
   */
  async getContent(contentId) {
    try {
      const doc = await this.db.collection(this.contentCollection).doc(contentId).get();
      if (!doc.exists) {
        throw new Error('Content not found');
      }
      return { id: doc.id, ...doc.data() };
    } catch (error) {
      console.error('Error getting content from Firestore:', error);
      throw new Error(`Failed to get content: ${error.message}`);
    }
  }

  /**
   * List all content with optional filters
   * @param {Object} filters - Filter options
   * @returns {Promise<Array>} Array of content objects
   */
  async listContent(filters = {}) {
    try {
      let query = this.db.collection(this.contentCollection);

      if (filters.status) {
        query = query.where('status', '==', filters.status);
      }

      if (filters.platform) {
        query = query.where('platform', '==', filters.platform);
      }

      query = query.orderBy('createdAt', 'desc').limit(filters.limit || 50);

      const snapshot = await query.get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error listing content from Firestore:', error);
      throw new Error(`Failed to list content: ${error.message}`);
    }
  }

  /**
   * Update content status
   * @param {string} contentId - Content document ID
   * @param {string} status - New status
   * @returns {Promise<void>}
   */
  async updateContentStatus(contentId, status) {
    try {
      await this.db.collection(this.contentCollection).doc(contentId).update({
        status,
        updatedAt: Firestore.Timestamp.now()
      });
    } catch (error) {
      console.error('Error updating content status:', error);
      throw new Error(`Failed to update content status: ${error.message}`);
    }
  }

  /**
   * Schedule a post
   * @param {Object} schedule - Schedule object
   * @returns {Promise<string>} Schedule document ID
   */
  async schedulePost(schedule) {
    try {
      const docRef = await this.db.collection(this.scheduleCollection).add({
        ...schedule,
        createdAt: Firestore.Timestamp.now(),
        status: 'scheduled',
        posted: false
      });
      return docRef.id;
    } catch (error) {
      console.error('Error scheduling post:', error);
      throw new Error(`Failed to schedule post: ${error.message}`);
    }
  }

  /**
   * Get scheduled posts that are due
   * @returns {Promise<Array>} Array of due posts
   */
  async getDuePosts() {
    try {
      const now = Firestore.Timestamp.now();
      const snapshot = await this.db.collection(this.scheduleCollection)
        .where('scheduledTime', '<=', now)
        .where('posted', '==', false)
        .get();

      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error getting due posts:', error);
      throw new Error(`Failed to get due posts: ${error.message}`);
    }
  }

  /**
   * Mark post as posted
   * @param {string} scheduleId - Schedule document ID
   * @returns {Promise<void>}
   */
  async markAsPosted(scheduleId) {
    try {
      await this.db.collection(this.scheduleCollection).doc(scheduleId).update({
        posted: true,
        postedAt: Firestore.Timestamp.now(),
        status: 'posted'
      });
    } catch (error) {
      console.error('Error marking post as posted:', error);
      throw new Error(`Failed to mark post as posted: ${error.message}`);
    }
  }

  /**
   * List scheduled posts
   * @param {Object} filters - Filter options
   * @returns {Promise<Array>} Array of scheduled posts
   */
  async listScheduledPosts(filters = {}) {
    try {
      let query = this.db.collection(this.scheduleCollection);

      if (filters.posted !== undefined) {
        query = query.where('posted', '==', filters.posted);
      }

      query = query.orderBy('scheduledTime', 'desc').limit(filters.limit || 50);

      const snapshot = await query.get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error listing scheduled posts:', error);
      throw new Error(`Failed to list scheduled posts: ${error.message}`);
    }
  }
}

module.exports = FirestoreService;
