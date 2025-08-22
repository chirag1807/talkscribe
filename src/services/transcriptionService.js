const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

class TranscriptionService {
  constructor() {
    if (!process.env.SARVAM_API_KEY) {
      throw new Error('SARVAM_API_KEY is required in environment variables');
    }

    this.apiKey = process.env.SARVAM_API_KEY;
    this.baseURL = 'https://api.sarvam.ai';
    this.sttModel = process.env.SARVAM_STT_MODEL || 'saarika:v2';
  }

  /**
   * Transcribe audio file to text using Sarvam AI STT
   * @param {string} filePath - Path to the audio file
   * @param {string} language - Language code (gujarati, hindi, english)
   * @returns {Promise<Object>} Transcription result
   */
  async transcribeAudio(filePath, language = 'gujarati') {
    try {
      console.log(`Starting Sarvam AI transcription for file: ${filePath}`);
      console.log(`Language: ${language}`);

      // Check if file exists
      if (!fs.existsSync(filePath)) {
        throw new Error(`Audio file not found: ${filePath}`);
      }

      // Map language codes to Sarvam AI language codes
      const languageMap = {
        'gujarati': 'gu-IN',
        'hindi': 'hi-IN',
        'english': 'en-IN'
      };

      const sarvamLanguage = languageMap[language] || 'gu-IN';

      // Create form data for multipart/form-data request
      const formData = new FormData();
      formData.append('file', fs.createReadStream(filePath));
      formData.append('model', this.sttModel);
      formData.append('language_code', sarvamLanguage);

      // Call Sarvam AI STT API
      const response = await axios.post(`${this.baseURL}/speech-to-text`, formData, {
        headers: {
          ...formData.getHeaders(),
          'api-subscription-key': this.apiKey,
        },
        timeout: 300000 // 5 minutes timeout
      });
      console.log("response :----------------------------------------------", response.data)
      if (!response.data || !response.data.transcript) {
        throw new Error('Invalid response from Sarvam AI API');
      }

      const transcription = response.data;
      
      console.log('Sarvam AI transcription successful');
      console.log(`Transcribed text length: ${transcription.transcript?.length || 0} characters`);

      return {
        text: transcription.transcript,
        language: sarvamLanguage,
        duration: transcription.duration || null,
        confidence: transcription.confidence || null,
        segments: transcription.segments || []
      };

    } catch (error) {
      console.error('Sarvam AI transcription error:', error);
      
      if (error.response) {
        console.error('Sarvam AI API error:', error.response.data);
        const errorMessage = error.response.data?.message || error.response.data?.error || 'Unknown API error';
        throw new Error(`Sarvam AI API error: ${errorMessage}`);
      }
      
      if (error.code === 'ECONNABORTED') {
        throw new Error('Transcription timeout - file may be too large or processing is taking too long');
      }
      
      throw new Error(`Transcription failed: ${error.message}`);
    }
  }

  /**
   * Get supported audio formats for Sarvam AI
   * @returns {Array} List of supported formats
   */
  getSupportedFormats() {
    return [
      'mp3', 'wav', 'm4a', 'flac', 'ogg', 'aac', 'webm'
    ];
  }

  /**
   * Validate audio file format
   * @param {string} filename - Name of the file
   * @returns {boolean} Whether the format is supported
   */
  isValidFormat(filename) {
    const supportedFormats = this.getSupportedFormats();
    const extension = filename.split('.').pop()?.toLowerCase();
    return supportedFormats.includes(extension);
  }

  /**
   * Get supported languages for Sarvam AI
   * @returns {Array} List of supported language codes
   */
  getSupportedLanguages() {
    return [
      { code: 'gujarati', name: 'Gujarati', native: 'ગુજરાતી', sarvamCode: 'gu-IN' },
      { code: 'hindi', name: 'Hindi', native: 'हिन्दी', sarvamCode: 'hi-IN' },
      { code: 'english', name: 'English', native: 'English', sarvamCode: 'en-IN' }
    ];
  }
}

module.exports = new TranscriptionService();
