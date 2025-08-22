const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');

const transcriptionService = require('../services/transcriptionService');
const aiService = require('../services/aiService');

const router = express.Router();

// Configure multer for file uploads
const uploadDir = path.join(__dirname, '../../uploads');
fs.ensureDirSync(uploadDir);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 25 * 1024 * 1024 // 25MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /\.(mp3|wav|m4a|ogg|flac|aac|webm|mp4|mov|avi)$/i;
    if (allowedTypes.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Please upload audio or video files only.'));
    }
  }
});

// Upload and process audio endpoint
router.post('/upload', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No audio file provided'
      });
    }

    const filePath = req.file.path;
    const language = req.body.language || 'gujarati';

    console.log(`Processing audio file: ${req.file.originalname}`);
    console.log(`File path: ${filePath}`);
    console.log(`Language: ${language}`);

    // Step 1: Transcribe audio
    const transcription = await transcriptionService.transcribeAudio(filePath, language);

    if (!transcription || !transcription.text) {
      throw new Error('Failed to transcribe audio');
    }

    console.log('Transcription completed');

    // Step 2: Process with AI to extract structured information
    const aiAnalysis = await aiService.processTranscription(transcription.text, language);
    console.log("aiAnalysis :----------------------------------------------", aiAnalysis)

    console.log('AI analysis completed');

    // Clean up uploaded file
    await fs.remove(filePath);

    // Return structured response
    res.json({
      success: true,
      data: {
        transcription: transcription.text,
        originalTranscription: aiAnalysis.originalTranscription || transcription.text,
        englishTranscription: aiAnalysis.englishTranscription || transcription.text,
        summary: aiAnalysis.summary,
        keyPoints: aiAnalysis.keyPoints,
        actionItems: aiAnalysis.actionItems,
        participants: aiAnalysis.participants,
        language: language,
        sourceLanguage: aiAnalysis.sourceLanguage || language,
        processedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Error processing audio:', error);
    
    // Clean up file if it exists
    if (req.file && req.file.path) {
      try {
        await fs.remove(req.file.path);
      } catch (cleanupError) {
        console.error('Error cleaning up file:', cleanupError);
      }
    }

    res.status(500).json({
      success: false,
      message: 'Failed to process audio file',
      error: error.message
    });
  }
});

// Get supported languages
router.get('/languages', (req, res) => {
  const supportedLanguages = transcriptionService.getSupportedLanguages();
  
  res.json({
    success: true,
    data: {
      supported: supportedLanguages,
      default: 'gujarati',
      provider: 'Sarvam AI'
    }
  });
});

module.exports = router;
