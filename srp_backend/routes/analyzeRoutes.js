const express = require('express');
const router = express.Router();
const axios = require('axios');

// Flask ML service URL
const FLASK_ML_SERVICE = process.env.FLASK_URL || 'http://localhost:5001';

// Analyze product reviews endpoint
router.post('/analyze', async (req, res) => {
  try {
    const { url } = req.body;

    // Validation
    if (!url) {
      return res.status(400).json({ 
        success: false,
        error: 'URL is required' 
      });
    }

    // Validate URL format
    const urlPattern = /^https?:\/\/.+/i;
    if (!urlPattern.test(url)) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid URL format. Please provide a valid HTTP/HTTPS URL.' 
      });
    }

    console.log(`[Analysis Request] Analyzing URL: ${url}`);

    // Forward request to Flask ML service
    const response = await axios.post(
      `${FLASK_ML_SERVICE}/api/analyze`, 
      { url },
      { 
        timeout: 30000, // 30 second timeout
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    console.log(`[Analysis Success] ASIN: ${response.data.asin}, Total Reviews: ${response.data.summary?.total}`);

    // Return Flask response to frontend
    res.json(response.data);

  } catch (error) {
    console.error('[Analysis Error]:', error.message);

    // Handle Flask service errors
    if (error.response) {
      // Flask returned an error
      return res.status(error.response.status).json({
        success: false,
        error: error.response.data.error || 'Analysis failed',
        details: error.response.data.details,
        asin: error.response.data.asin
      });
    }

    // Handle connection errors
    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({
        success: false,
        error: 'ML service is currently unavailable',
        details: 'Cannot connect to analysis service. Please try again later.'
      });
    }

    // Handle timeout
    if (error.code === 'ETIMEDOUT') {
      return res.status(504).json({
        success: false,
        error: 'Analysis is taking too long',
        details: 'Request timeout. Please try again.'
      });
    }

    // Generic error
    res.status(500).json({
      success: false,
      error: 'Failed to analyze product',
      details: error.message
    });
  }
});

// Health check endpoint
router.get('/health', async (req, res) => {
  try {
    const response = await axios.get(`${FLASK_ML_SERVICE}/api/health`, {
      timeout: 5000
    });
    res.json({
      node: 'healthy',
      flask: response.data,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      node: 'healthy',
      flask: 'unavailable',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;