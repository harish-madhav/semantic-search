const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const bodyParser = require('body-parser');

const app = express();

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true }));

// Store webhook requests
let webhookRequests = [];

// Webhook endpoint
app.post('/webhook', (req, res) => {
  const webhookData = {
    id: Date.now(),
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.url,
    headers: req.headers,
    body: req.body
  };
  
  webhookRequests.unshift(webhookData); // Add to beginning
  webhookRequests = webhookRequests.slice(0, 100); // Keep only last 100
  
  console.log('📨 Webhook received:', webhookData);
  
  // Send success response
  res.json({ 
    status: 'success', 
    id: webhookData.id,
    message: 'Webhook received successfully'
  });
});

// Get webhook requests
app.get('/webhooks', (req, res) => {
  res.json(webhookRequests);
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    webhooks: webhookRequests.length,
    timestamp: new Date().toISOString()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Contentstack Webhook Server',
    endpoints: {
      webhook: 'POST /webhook',
      webhooks: 'GET /webhooks',
      health: 'GET /health'
    },
    totalWebhooks: webhookRequests.length
  });
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`🌐 Webhook Server running on port ${PORT}`);
  console.log(`📡 Webhook endpoint: http://localhost:${PORT}/webhook`);
  console.log(`📋 View webhooks: http://localhost:${PORT}/webhooks`);
  console.log(`💚 Health check: http://localhost:${PORT}/health`);
});

module.exports = app;
