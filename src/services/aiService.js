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

      const prompt = this.getAnalysisPrompt(transcription, language);

      // OpenRouter API configuration
      const openRouterURL = 'https://openrouter.ai/api/v1/chat/completions';
      const openRouterKey = process.env.OPENROUTER_API_KEY || this.apiKey;
      
      console.log(`Making request to: ${openRouterURL}`);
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
      return this.parseAIResponse(aiResponse);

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

    return `You are a professional meeting assistant specialized in processing ${langName} audio transcriptions. Analyze the following meeting transcript and extract structured information.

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
