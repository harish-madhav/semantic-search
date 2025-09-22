const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

const ContentstackService = require('./src/services/contentstackService');
const EmbeddingsService = require('./src/services/embeddingsService');
const VectorSearchService = require('./src/services/vectorSearchService');
const WebhookService = require('./src/services/webhookService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, 'dist')));

// Initialize services
const contentstackService = new ContentstackService();
const embeddingsService = new EmbeddingsService();
const vectorSearchService = new VectorSearchService();
const webhookService = new WebhookService(contentstackService, embeddingsService, vectorSearchService);

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Search endpoint
app.post('/api/search', async (req, res) => {
  try {
    const { query, contentType, locale, limit = 10 } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    // Get query embedding
    const queryEmbedding = await embeddingsService.getEmbedding(query);
    
    // Perform vector search
    const searchResults = await vectorSearchService.search(queryEmbedding, {
      contentType,
      locale,
      limit: parseInt(limit)
    });

    res.json({
      query,
      results: searchResults,
      total: searchResults.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get content types
app.get('/api/content-types', async (req, res) => {
  try {
    const contentTypes = await contentstackService.getContentTypes();
    res.json(contentTypes);
  } catch (error) {
    console.error('Content types error:', error);
    res.status(500).json({ error: 'Failed to fetch content types' });
  }
});

// Get locales
app.get('/api/locales', async (req, res) => {
  try {
    const locales = await contentstackService.getLocales();
    res.json(locales);
  } catch (error) {
    console.error('Locales error:', error);
    res.status(500).json({ error: 'Failed to fetch locales' });
  }
});

// Webhook endpoint for content updates
app.post('/api/webhook', async (req, res) => {
  try {
    await webhookService.handleWebhook(req.body);
    res.json({ status: 'success' });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// Initialize search index
app.post('/api/initialize-index', async (req, res) => {
  try {
    await webhookService.initializeIndex();
    res.json({ status: 'Index initialized successfully' });
  } catch (error) {
    console.error('Index initialization error:', error);
    res.status(500).json({ error: 'Failed to initialize index' });
  }
});

// Serve the main app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Contentstack Semantic Search App running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔍 Search API: http://localhost:${PORT}/api/search`);
});

module.exports = app;
