# TalkScribe - From Audio to Action

TalkScribe is a powerful Node.js application that transforms Gujarati, Hindi, and English audio recordings into structured, actionable insights. Powered by **Sarvam AI** for superior Indian language processing, upload audio files or record directly in the browser to get automatic transcription, meeting summaries, key discussion points, and organized action items.

## ✨ Features

- **🇮🇳 Sarvam AI Powered**: Specialized Indian AI for superior Gujarati, Hindi, and English processing
- **Multi-language Support**: Supports Gujarati (ગુજરાતી), Hindi (हिन्दी), and English with high accuracy
- **Audio Upload**: Support for multiple audio formats (MP3, WAV, M4A, OGG, FLAC, AAC, WebM)
- **Live Recording**: Record audio directly in the browser
- **AI-Powered Analysis**: Advanced transcription and intelligent content analysis optimized for Indian languages
- **Structured Output**:
  - 📝 Meeting summaries
  - 🔑 Key discussion points
  - ✅ Action items with owners and priorities
  - 👥 Participant identification
  - 📄 Full transcription
- **Export Options**: Export results as text files or copy to clipboard
- **Beautiful UI**: Modern, responsive web interface
- **File Size Support**: Handle files up to 25MB

## 🚀 Quick Start

### Prerequisites

- Node.js (v16 or higher)
- Sarvam AI API key (Get from [Sarvam AI Dashboard](https://sarvam.digital/))
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd talkscribe
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   # Copy the example config file
   cp config.example.env .env
   
   # Edit .env and add your Sarvam AI API key
   SARVAM_API_KEY=your_sarvam_api_key_here
   PORT=3000
   NODE_ENV=development
   SARVAM_STT_MODEL=saarika:v2
   SARVAM_TEXT_MODEL=sarvam-m
   ```

4. **Start the application**
   ```bash
   # Development mode with auto-reload
   npm run dev
   
   # Or production mode
   npm start
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000`

## 🎯 How to Use

### Method 1: Upload Audio File
1. Click "Choose File" or drag & drop your audio file
2. Select the language (Gujarati, Hindi, or English)
3. Click upload and wait for processing
4. View your structured results!

### Method 2: Live Recording
1. Click "Start Recording" (allow microphone access)
2. Speak your content
3. Click "Stop Recording" when done
4. Select language and process

### Supported File Formats
- **Audio**: MP3, WAV, M4A, OGG, FLAC, AAC, WebM (optimized for Sarvam AI)
- **Size Limit**: 25MB maximum
- **Languages**: Gujarati (gu-IN), Hindi (hi-IN), English (en-IN)

## 🛠️ API Documentation

### Health Check
```http
GET /api/health
```

**Response:**
```json
{
  "success": true,
  "message": "TalkScribe API is running",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "version": "1.0.0"
}
```

### Supported Languages
```http
GET /api/transcription/languages
```

**Response:**
```json
{
  "success": true,
  "data": {
    "supported": [
      { "code": "gujarati", "name": "Gujarati", "native": "ગુજરાતી", "sarvamCode": "gu-IN" },
      { "code": "hindi", "name": "Hindi", "native": "हिन्दी", "sarvamCode": "hi-IN" },
      { "code": "english", "name": "English", "native": "English", "sarvamCode": "en-IN" }
    ],
    "default": "gujarati",
    "provider": "Sarvam AI"
  }
}
```

### Upload and Process Audio
```http
POST /api/transcription/upload
Content-Type: multipart/form-data

audio: [audio file]
language: gujarati|hindi|english
```

**Response:**
```json
{
  "success": true,
  "data": {
    "transcription": "Full transcribed text...",
    "summary": "Brief summary of the content",
    "keyPoints": [
      "Key discussion point 1",
      "Key discussion point 2"
    ],
    "actionItems": [
      {
        "task": "Task description",
        "owner": "Person name or null",
        "priority": "high|medium|low"
      }
    ],
    "participants": ["Name 1", "Name 2"],
    "language": "gujarati",
    "processedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

## 📁 Project Structure

```
talkscribe/
├── src/
│   ├── app.js                 # Main Express application
│   ├── routes/
│   │   ├── health.js          # Health check endpoints
│   │   └── transcription.js   # Audio processing endpoints
│   └── services/
│       ├── transcriptionService.js  # OpenAI Whisper integration
│       └── aiService.js             # AI analysis service
├── public/
│   ├── index.html            # Main web interface
│   ├── styles.css            # UI styling
│   └── app.js                # Frontend JavaScript
├── uploads/                  # Temporary file storage (auto-created)
├── package.json              # Project configuration
├── config.example.env        # Environment variables template
└── README.md                 # This file
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `SARVAM_API_KEY` | Your Sarvam AI API key | - | ✅ |
| `PORT` | Server port | 3000 | ❌ |
| `NODE_ENV` | Environment mode | development | ❌ |
| `SARVAM_STT_MODEL` | Sarvam STT model | saarika:v2 | ❌ |
| `SARVAM_TEXT_MODEL` | Sarvam text model | sarvam-m | ❌ |
| `MAX_FILE_SIZE` | Maximum upload size | 25MB | ❌ |
| `UPLOAD_DIR` | Upload directory | uploads | ❌ |

### Sarvam AI API Setup

1. Go to [Sarvam AI Dashboard](https://sarvam.digital/)
2. Create an account or sign in
3. Navigate to API Keys section
4. Create a new API key
5. Add the key to your `.env` file

**Note**: The application uses Sarvam AI's Saarika model for transcription and their text generation models for analysis. Sarvam AI specializes in Indian languages for superior accuracy with Gujarati, Hindi, and English content.

## 🎨 Features in Detail

### Audio Processing
- Uses Sarvam AI's Saarika model for high-quality transcription optimized for Indian languages
- Superior accuracy for Gujarati, Hindi, and English speech recognition
- Handles various audio formats: MP3, WAV, M4A, FLAC, OGG, AAC, WebM
- Optimized for meeting recordings, conversations, and mixed-language content (Hinglish)

### AI Analysis
- **Summary Generation**: Creates concise summaries of discussions
- **Key Points Extraction**: Identifies main topics and decisions
- **Action Item Detection**: Finds tasks, assignments, and follow-ups
- **Participant Recognition**: Identifies speakers mentioned in conversation
- **Priority Assessment**: Assigns priority levels to action items

### User Interface
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Drag & Drop**: Easy file upload with visual feedback
- **Live Recording**: Browser-based audio recording
- **Progress Tracking**: Visual processing steps
- **Export Options**: Download results or copy to clipboard
- **Error Handling**: Clear error messages and retry options

## 🧪 Testing

### Manual Testing
1. Start the application: `npm run dev`
2. Open `http://localhost:3000`
3. Test with sample audio files in different languages
4. Try the recording feature
5. Verify all export options work

### Sample Test Cases
- Upload a Gujarati meeting recording
- Record a short Hindi conversation
- Test with English audio files
- Try mixed language content (Hinglish)
- Test error scenarios (invalid files, network issues)

## 🚀 Deployment

### Development
```bash
npm run dev
```

### Production
```bash
# Set production environment
export NODE_ENV=production

# Start the server
npm start
```

### Docker (Optional)
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🛡️ Security Considerations

- Files are temporarily stored and automatically deleted after processing
- API key should be kept secure and not exposed in client-side code
- Consider implementing rate limiting for production use
- Validate file types and sizes to prevent abuse
- Use HTTPS in production

## 🐛 Troubleshooting

### Common Issues

**"Sarvam AI API error"**
- Check if your API key is valid
- Ensure you have sufficient Sarvam AI credits
- Verify internet connection
- Confirm you're using supported file formats

**"Unable to access microphone"**
- Grant microphone permissions in browser
- Check if microphone is working in other applications
- Try refreshing the page

**"File size too large"**
- Compress your audio file
- Use a different format (MP3 is usually smaller)
- Split long recordings into smaller segments

**"Processing failed"**
- Check file format is supported
- Ensure audio quality is good
- Try with a shorter file first

### Log Files
Check console output for detailed error messages:
```bash
npm run dev
# Watch the console for error details
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -am 'Add new feature'`
4. Push to branch: `git push origin feature-name`
5. Submit a pull request

## 📄 License

This project is licensed under the ISC License. See the LICENSE file for details.

## 🙏 Acknowledgments

- Sarvam AI for their excellent Indian language processing APIs
- Font Awesome for icons
- The Node.js and Express.js communities

## 📞 Support

For issues, questions, or contributions:
1. Check existing issues in the repository
2. Create a new issue with detailed description
3. Include error logs and steps to reproduce

---

**TalkScribe** - Transform your conversations into actionable insights! 🎙️✨
