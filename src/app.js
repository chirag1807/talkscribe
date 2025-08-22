const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const transcriptionRoutes = require('./routes/transcription');
const healthRoutes = require('./routes/health');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve static files
app.use(express.static(path.join(__dirname, '../public')));

console.log("------------as")
// Routes
app.use('/api/health', healthRoutes);
app.use('/api/transcription', transcriptionRoutes);

// Serve main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Error:', error);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🎙️  TalkScribe server running on http://localhost:${PORT}`);
  console.log(`📝 Upload Gujarati audio files and get structured action items!`);
});

module.exports = app;
