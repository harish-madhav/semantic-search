const axios = require('axios');

// Configuration
const WEBHOOK_SITE_URL = 'http://localhost:3002'; // Local webhook test server
const LOCAL_APP_URL = 'http://localhost:3001/api/webhook';
const POLL_INTERVAL = 5000; // Check every 5 seconds

// Instructions for setup
console.log('📋 SETUP INSTRUCTIONS:');
console.log('1. Go to https://webhook.site');
console.log('2. Copy your unique URL');
console.log('3. Replace "your-unique-id-here" in this file with your actual URL');
console.log('4. Restart this script');
console.log('');

console.log('🔄 Webhook Forwarder Started');
console.log(`📡 Monitoring: ${WEBHOOK_SITE_URL}`);
console.log(`🎯 Forwarding to: ${LOCAL_APP_URL}`);
console.log('');

let lastProcessedId = null;

async function checkForNewWebhooks() {
  try {
    // Get webhook data from local server
    const response = await axios.get(`${WEBHOOK_SITE_URL}/webhooks`);
    const requests = response.data;
    
    if (!requests || requests.length === 0) {
      return;
    }
    
    // Get the latest request
    const latestRequest = requests[0];
    
    // Skip if we've already processed this request
    if (lastProcessedId === latestRequest.id) {
      return;
    }
    
    console.log(`📨 New webhook received: ${latestRequest.method || 'POST'} ${latestRequest.url || '/webhook'}`);
    console.log(`⏰ Time: ${new Date(latestRequest.timestamp || Date.now()).toLocaleString()}`);
    
    // Parse the webhook data
    let webhookData = {};
    try {
      webhookData = typeof latestRequest.body === 'string' ? JSON.parse(latestRequest.body) : latestRequest.body;
    } catch (e) {
      webhookData = latestRequest.body || {};
    }
    
    // Prepare the webhook payload for your app
    const webhookPayload = {
      event: webhookData.event || latestRequest.headers?.['x-contentstack-event'] || 'entry.publish',
      data: webhookData.data || webhookData,
      headers: latestRequest.headers || {}
    };
    
    console.log(`📋 Webhook data:`, JSON.stringify(webhookPayload, null, 2));
    
    // Forward to your local app
    try {
      const forwardResponse = await axios.post(LOCAL_APP_URL, webhookPayload, {
        headers: {
          'Content-Type': 'application/json',
          'X-Contentstack-Signature': process.env.WEBHOOK_SECRET || 'test-secret'
        }
      });
      
      console.log(`✅ Forwarded successfully: ${forwardResponse.status}`);
      lastProcessedId = latestRequest.id;
      
    } catch (forwardError) {
      console.error(`❌ Forward failed: ${forwardError.message}`);
    }
    
  } catch (error) {
    console.error(`❌ Error checking webhooks: ${error.message}`);
  }
}

// Start polling
console.log('⏰ Starting webhook polling...');
setInterval(checkForNewWebhooks, POLL_INTERVAL);

// Check immediately
checkForNewWebhooks();
