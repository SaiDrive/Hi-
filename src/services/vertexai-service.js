const { VertexAI } = require('@google-cloud/vertexai');

class VertexAIService {
  constructor() {
    this.projectId = process.env.GOOGLE_CLOUD_PROJECT;
    this.location = process.env.VERTEX_AI_LOCATION || 'us-central1';
    this.vertexAI = new VertexAI({
      project: this.projectId,
      location: this.location
    });
  }

  /**
   * Generate text content using Gemini
   * @param {string} prompt - The prompt for content generation
   * @param {Object} options - Additional options for generation
   * @returns {Promise<string>} Generated text content
   */
  async generateText(prompt, options = {}) {
    try {
      const model = this.vertexAI.getGenerativeModel({
        model: 'gemini-1.5-flash'
      });

      const request = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: options.maxOutputTokens || 2048,
          temperature: options.temperature || 0.7,
          topP: options.topP || 0.8,
        }
      };

      const result = await model.generateContent(request);
      const response = result.response;
      return response.candidates[0].content.parts[0].text;
    } catch (error) {
      console.error('Error generating text with Gemini:', error);
      throw new Error(`Failed to generate text: ${error.message}`);
    }
  }

  /**
   * Generate image using Imagen
   * @param {string} prompt - The prompt for image generation
   * @param {Object} options - Additional options for image generation
   * @returns {Promise<Buffer>} Generated image as buffer
   */
  async generateImage(prompt, options = {}) {
    try {
      const model = this.vertexAI.preview.getGenerativeModel({
        model: 'imagegeneration@006'
      });

      const request = {
        contents: [{
          role: 'user',
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          sampleCount: options.sampleCount || 1,
          aspectRatio: options.aspectRatio || '1:1'
        }
      };

      const result = await model.generateContent(request);
      
      // Extract image data from response
      const imageData = result.response.candidates[0].content.parts[0].inlineData;
      return Buffer.from(imageData.data, 'base64');
    } catch (error) {
      console.error('Error generating image with Imagen:', error);
      throw new Error(`Failed to generate image: ${error.message}`);
    }
  }

  /**
   * Generate social media post with text and image
   * @param {string} topic - Topic for the post
   * @param {string} platform - Social media platform (twitter, facebook, instagram)
   * @returns {Promise<Object>} Object containing text and image buffer
   */
  async generateSocialMediaPost(topic, platform = 'twitter') {
    const platformLimits = {
      twitter: { maxChars: 280, imageSize: '16:9' },
      facebook: { maxChars: 63206, imageSize: '1.91:1' },
      instagram: { maxChars: 2200, imageSize: '1:1' }
    };

    const limits = platformLimits[platform] || platformLimits.twitter;

    // Generate text content
    const textPrompt = `Create an engaging ${platform} post about: ${topic}. 
Keep it under ${limits.maxChars} characters. 
Include relevant hashtags and make it engaging for the audience.`;
    
    const text = await this.generateText(textPrompt, {
      maxOutputTokens: 500,
      temperature: 0.8
    });

    // Generate accompanying image
    const imagePrompt = `Professional, eye-catching image for a social media post about: ${topic}. 
High quality, vibrant colors, suitable for ${platform}.`;
    
    const image = await this.generateImage(imagePrompt, {
      aspectRatio: limits.imageSize
    });

    return {
      text,
      image,
      platform,
      topic
    };
  }
}

module.exports = VertexAIService;
