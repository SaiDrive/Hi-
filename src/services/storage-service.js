const { Storage } = require('@google-cloud/storage');
const { v4: uuidv4 } = require('uuid');

class StorageService {
  constructor() {
    this.storage = new Storage({
      projectId: process.env.GOOGLE_CLOUD_PROJECT
    });
    this.bucketName = process.env.STORAGE_BUCKET;
    this.bucket = this.storage.bucket(this.bucketName);
  }

  /**
   * Upload media file to Cloud Storage
   * @param {Buffer} fileBuffer - File buffer
   * @param {string} mimeType - MIME type of the file
   * @param {string} folder - Folder path in bucket
   * @returns {Promise<Object>} Object containing file path and public URL
   */
  async uploadMedia(fileBuffer, mimeType, folder = 'media') {
    try {
      const fileId = uuidv4();
      const extension = this.getExtensionFromMimeType(mimeType);
      const fileName = `${folder}/${fileId}.${extension}`;
      
      const file = this.bucket.file(fileName);
      
      await file.save(fileBuffer, {
        metadata: {
          contentType: mimeType,
          cacheControl: 'public, max-age=31536000'
        }
      });

      // Make file publicly accessible
      await file.makePublic();

      const publicUrl = `https://storage.googleapis.com/${this.bucketName}/${fileName}`;

      return {
        fileName,
        publicUrl,
        mimeType
      };
    } catch (error) {
      console.error('Error uploading media to Cloud Storage:', error);
      throw new Error(`Failed to upload media: ${error.message}`);
    }
  }

  /**
   * Download media file from Cloud Storage
   * @param {string} fileName - File name/path in bucket
   * @returns {Promise<Buffer>} File buffer
   */
  async downloadMedia(fileName) {
    try {
      const file = this.bucket.file(fileName);
      const [buffer] = await file.download();
      return buffer;
    } catch (error) {
      console.error('Error downloading media from Cloud Storage:', error);
      throw new Error(`Failed to download media: ${error.message}`);
    }
  }

  /**
   * Delete media file from Cloud Storage
   * @param {string} fileName - File name/path in bucket
   * @returns {Promise<void>}
   */
  async deleteMedia(fileName) {
    try {
      const file = this.bucket.file(fileName);
      await file.delete();
    } catch (error) {
      console.error('Error deleting media from Cloud Storage:', error);
      throw new Error(`Failed to delete media: ${error.message}`);
    }
  }

  /**
   * Get file extension from MIME type
   * @param {string} mimeType - MIME type
   * @returns {string} File extension
   */
  getExtensionFromMimeType(mimeType) {
    const mimeMap = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/gif': 'gif',
      'image/webp': 'webp',
      'video/mp4': 'mp4',
      'video/mpeg': 'mpeg',
      'video/quicktime': 'mov'
    };
    return mimeMap[mimeType] || 'bin';
  }

  /**
   * List files in a folder
   * @param {string} folder - Folder path
   * @returns {Promise<Array>} Array of file objects
   */
  async listFiles(folder = 'media') {
    try {
      const [files] = await this.bucket.getFiles({
        prefix: folder
      });

      return files.map(file => ({
        name: file.name,
        size: file.metadata.size,
        contentType: file.metadata.contentType,
        created: file.metadata.timeCreated,
        publicUrl: `https://storage.googleapis.com/${this.bucketName}/${file.name}`
      }));
    } catch (error) {
      console.error('Error listing files from Cloud Storage:', error);
      throw new Error(`Failed to list files: ${error.message}`);
    }
  }
}

module.exports = StorageService;
