const axios = require('axios');

class AIService {
  constructor() {
    if (!process.env.SARVAM_API_KEY) {
      throw new Error('SARVAM_API_KEY is required in environment variables');
    }

    this.apiKey = process.env.SARVAM_API_KEY;
    this.baseURL = 'https://api.sarvam.ai/v1';
    this.textModel = process.env.SARVAM_TEXT_MODEL || 'sarvam-m';
  }

  /**
   * Process transcription to extract structured information
   * @param {string} transcription - The transcribed text
   * @param {string} language - The source language
   * @returns {Promise<Object>} Structured analysis
   */
  async processTranscription(transcription, language = 'gujarati') {
    try {
      console.log('Starting OpenRouter AI analysis of transcription...');
      console.log(`Text length: ${transcription.length} characters`);
      console.log(`Source language: ${language}`);

      // Step 1: Translate to English if not already in English
      let englishTranscription = transcription;
      if (language !== 'english') {
        console.log('Translating transcription to English for better analysis...');
        const correctedGujaratiTranscription = await this.translateToGujarati(transcription, language);
        console.log('Corrected Gujarati transcription:', correctedGujaratiTranscription);
        englishTranscription = await this.translateToEnglish(correctedGujaratiTranscription, language);
        console.log('Translation completed. English text length:', englishTranscription.length);
      } else {
        console.log('Transcription is already in English, proceeding with analysis...');
      }

      // Step 2: Generate analysis prompt with English text
      const prompt = this.getAnalysisPrompt(englishTranscription, 'english');

      // OpenRouter API configuration
      const openRouterURL = 'https://openrouter.ai/api/v1/chat/completions';
      const openRouterKey = process.env.OPENROUTER_API_KEY || this.apiKey;
      
      console.log(`Making analysis request to: ${openRouterURL}`);
      console.log(`Using model: gpt-4o-mini`);

      const response = await axios.post(openRouterURL, {
        model: 'openai/gpt-4o-mini',
        messages: [
          {
            role: "user",
            content: prompt
          }
        ],
        max_tokens: 2000,
        temperature: 0.3
      }, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openRouterKey}`,
          'HTTP-Referer': 'http://localhost:3000',
          'X-Title': 'TalkScribe'
        },
        timeout: 60000 // 1 minute timeout
      });

      if (!response.data || !response.data.choices || !response.data.choices[0]) {
        throw new Error('Invalid response from OpenRouter API');
      }

      const aiResponse = response.data.choices[0].message.content;
      console.log('OpenRouter AI analysis completed');

      // Parse the structured response
      const result = this.parseAIResponse(aiResponse);
      
      // Add the original and translated transcriptions to the result
      result.originalTranscription = transcription;
      result.englishTranscription = englishTranscription;
      result.sourceLanguage = language;

      return result;

    } catch (error) {
      console.error('OpenRouter processing error:', error.message);
      
      if (error.response) {
        console.error('Response status:', error.response.status);
        console.error('Response data:', error.response.data);
        console.error('Response headers:', error.response.headers);
        
        if (error.response.status === 404) {
          throw new Error(`OpenRouter endpoint not found. Please check your API key and model availability.`);
        }
        
        if (error.response.status === 401) {
          throw new Error(`OpenRouter authentication failed. Please check your OPENROUTER_API_KEY.`);
        }
        
        const errorMessage = error.response.data?.error?.message || error.response.data?.message || `HTTP ${error.response.status}`;
        throw new Error(`OpenRouter API error: ${errorMessage}`);
      }
      
      if (error.code === 'ECONNABORTED') {
        throw new Error('AI processing timeout - text may be too long');
      }
      
      throw new Error(`AI processing failed: ${error.message}`);
    }
  }

  /**
   * Translate transcription to English for better analysis
   * @param {string} transcription - The transcribed text
   * @param {string} sourceLanguage - The source language
   * @returns {Promise<string>} English translation
   */
  async translateToEnglish(transcription, sourceLanguage) {
    try {
      console.log(`Translating ${sourceLanguage} text to English...`);

      // Language mapping for better context
      const languageNames = {
        'gujarati': 'Gujarati (ગુજરાતી)',
        'hindi': 'Hindi (हिन्दी)',
        'english': 'English'
      };

      const sourceLangName = languageNames[sourceLanguage] || sourceLanguage;

      // OpenRouter API configuration
      const openRouterURL = 'https://openrouter.ai/api/v1/chat/completions';
      const openRouterKey = process.env.OPENROUTER_API_KEY || this.apiKey;

      const translationPrompt = `You are a professional translator specializing in Indian languages. Please translate the following ${sourceLangName} text to clear, natural English. 

IMPORTANT INSTRUCTIONS:
- Maintain the original meaning and context
- Preserve technical terms, names, and specific details
- Keep the conversational tone and structure
- For mixed language content (Hinglish), translate appropriately
- Ensure business/meeting terminology is accurately translated
- Do not add explanations or notes, just provide the clean English translation

Text to translate:
"""
${transcription}
"""

Please provide only the English translation:`;

      const response = await axios.post(openRouterURL, {
        model: 'openai/gpt-4o-mini',
        messages: [
          {
            role: "user",
            content: translationPrompt
          }
        ],
        max_tokens: Math.min(transcription.length * 2, 3000), // Allow for translation expansion
        temperature: 0.2 // Lower temperature for more consistent translation
      }, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openRouterKey}`,
          'HTTP-Referer': 'http://localhost:3000',
          'X-Title': 'TalkScribe'
        },
        timeout: 90000 // 1.5 minute timeout for translation
      });

      if (!response.data || !response.data.choices || !response.data.choices[0]) {
        throw new Error('Invalid response from OpenRouter translation API');
      }

      const englishText = response.data.choices[0].message.content.trim();
      
      // Validate translation quality
      if (englishText.length < 10) {
        throw new Error('Translation appears to be too short, possibly failed');
      }

      if (englishText.toLowerCase().includes('i cannot translate') || 
          englishText.toLowerCase().includes('translation failed')) {
        throw new Error('Translation service indicated it cannot translate the text');
      }

      console.log('Translation completed successfully');
      console.log(`Original length: ${transcription.length}, English length: ${englishText.length}`);

      return englishText;

    } catch (error) {
      console.error('Translation error:', error.message);
      
      // Fallback: if translation fails, use original text with a warning
      console.warn('Translation failed, proceeding with original text for analysis');
      return transcription;
    }
  }



   async translateToGujarati(transcription, sourceLanguage) {
    try {
      console.log(`correcting text to gujarati ...`);
      // OpenRouter API configuration
      const openRouterURL = 'https://openrouter.ai/api/v1/chat/completions';
      const openRouterKey = process.env.OPENROUTER_API_KEY || this.apiKey;

      const translationPrompt = `You are a professional translator specializing in Indian languages. Please translate the following Gujarati text into clear, natural, and grammatically correct Gujarati.
Ensure that the translation uses only valid Gujarati words and conveys accurate meaning with proper grammar.
Text to correct:
"""
${transcription}
"""`;

      const response = await axios.post(openRouterURL, {
        model: 'openai/gpt-4o-mini',
        messages: [
          {
            role: "user",
            content: translationPrompt
          }
        ],
        max_tokens: Math.min(transcription.length * 2, 3000), // Allow for translation expansion
        temperature: 0.2 // Lower temperature for more consistent translation
      }, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openRouterKey}`,
          'HTTP-Referer': 'http://localhost:3000',
          'X-Title': 'TalkScribe'
        },
        timeout: 90000 // 1.5 minute timeout for translation
      });

      if (!response.data || !response.data.choices || !response.data.choices[0]) {
        throw new Error('Invalid response from OpenRouter translation API');
      }

      const gujaratiText = response.data.choices[0].message.content.trim();
      
      // Validate translation quality
      if (gujaratiText.length < 10) {
        throw new Error('Translation appears to be too short, possibly failed');
      }

      if (gujaratiText.toLowerCase().includes('i cannot translate') || 
          gujaratiText.toLowerCase().includes('translation failed')) {
        throw new Error('Translation service indicated it cannot translate the text');
      }

      console.log('Translation completed successfully');
      console.log(`Original length: ${transcription.length}, English length: ${gujaratiText.length}`);

      return gujaratiText;

    } catch (error) {
      console.error('Translation error:', error.message);
      
      // Fallback: if translation fails, use original text with a warning
      console.warn('Translation failed, proceeding with original text for analysis');
      return transcription;
    }
  }

  /**
   * Get analysis prompt for Sarvam AI
   * @param {string} transcription - The transcribed text
   * @param {string} language - The language of the content
   * @returns {string} Complete analysis prompt
   */
  getAnalysisPrompt(transcription, language) {
    const languageMap = {
      'gujarati': 'Gujarati (ગુજરાતી)',
      'hindi': 'Hindi (हिन्दी)', 
      'english': 'English'
    };

    const langName = languageMap[language] || 'Gujarati (ગુજરાતી)';

    return `You are a professional meeting assistant specialized in processing english audio transcriptions. Analyze the following meeting transcript and extract structured information.

Please respond with a valid JSON object containing:
- summary: A concise 2-3 sentence summary of the main discussion
- keyPoints: Array of main discussion points (3-7 points)
- actionItems: Array of action items with task, owner (if mentioned), and priority
- participants: Array of participant names mentioned (if any)

Guidelines:
- For action items, extract specific tasks, decisions, or follow-ups mentioned
- If owners/assignees are mentioned, include them
- Assign priority levels: high, medium, or low
- Extract participant names if mentioned in the conversation
- Respond ONLY with valid JSON, no additional text

Transcription to analyze:
"""
${transcription}
"""

Required JSON format:
{
  "summary": "Brief summary of the meeting content",
  "keyPoints": ["Key point 1", "Key point 2", "Key point 3"],
  "actionItems": [
    {"task": "Task description", "owner": "Person name or null", "priority": "high/medium/low"}
  ],
  "participants": ["Name 1", "Name 2"]
}`;
  }

  /**
   * Parse AI response and validate structure
   * @param {string} response - Raw AI response
   * @returns {Object} Parsed structured data
   */
  parseAIResponse(response) {
    try {
      // Clean the response (remove any non-JSON content)
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      const jsonString = jsonMatch ? jsonMatch[0] : response;
      
      const parsed = JSON.parse(jsonString);

      // Validate and provide defaults
      return {
        summary: parsed.summary || 'No summary available',
        keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
        actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems.map(item => ({
          task: item.task || item,
          owner: item.owner || null,
          priority: item.priority || 'medium'
        })) : [],
        participants: Array.isArray(parsed.participants) ? parsed.participants : []
      };

    } catch (error) {
      console.error('Error parsing AI response:', error);
      console.error('Raw response:', response);

      // Return fallback structure
      return {
        summary: 'Unable to generate summary - please check transcription quality',
        keyPoints: ['Transcription processed but structured analysis failed'],
        actionItems: [],
        participants: []
      };
    }
  }

  /**
   * Generate a quick summary for short transcriptions
   * @param {string} transcription - The transcribed text
   * @returns {Promise<string>} Quick summary
   */
  async generateQuickSummary(transcription) {
    try {
      console.log(`Making quick summary request to: ${this.baseURL}/chat/completions`);
      
      const response = await axios.post(`${this.baseURL}/chat/completions`, {
        model: this.textModel,
        messages: [
          {
            role: "user",
            content: `Provide a concise 1-2 sentence summary of this conversation or meeting:\n\n${transcription}`
          }
        ],
        max_completion_tokens: 150,
        reasoning_effort: "medium",
        temperature: 0.3
      }, {
        headers: {
          'Content-Type': 'application/json',
          'api-subscription-key': this.apiKey,
        },
        timeout: 30000 // 30 seconds timeout
      });

      if (response.data && response.data.choices && response.data.choices[0]) {
        return response.data.choices[0].message.content;
      }

      return 'Summary unavailable';

    } catch (error) {
      console.error('Sarvam AI quick summary error:', error);
      return 'Summary unavailable';
    }
  }
}

module.exports = new AIService();
