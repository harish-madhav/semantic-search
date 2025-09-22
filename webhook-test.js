const express = require('express');
const app = express();

app.use(express.json());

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
  webhookRequests = webhookRequests.slice(0, 10); // Keep only last 10
  
  console.log('📨 Webhook received:', webhookData);
  res.json({ status: 'success', id: webhookData.id });
});

// Get webhook requests
app.get('/webhooks', (req, res) => {
  res.json(webhookRequests);
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', webhooks: webhookRequests.length });
});

const PORT = 3002;
app.listen(PORT, () => {
  console.log(`🧪 Webhook Test Server running on port ${PORT}`);
  console.log(`📡 Webhook endpoint: http://localhost:${PORT}/webhook`);
  console.log(`📋 View webhooks: http://localhost:${PORT}/webhooks`);
});
