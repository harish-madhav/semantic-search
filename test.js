// Simple test script to verify the application setup
const express = require('express');
const path = require('path');

// Set test environment variables
process.env.CONTENTSTACK_API_KEY = process.env.CONTENTSTACK_API_KEY || 'test_api_key';
process.env.CONTENTSTACK_DELIVERY_TOKEN = process.env.CONTENTSTACK_DELIVERY_TOKEN || 'test_delivery_token';
process.env.CONTENTSTACK_ENVIRONMENT = process.env.CONTENTSTACK_ENVIRONMENT || 'test_environment';
process.env.CONTENTSTACK_REGION = process.env.CONTENTSTACK_REGION || 'us';
process.env.OPENAI_API_KEY = process.env.OPENAI_API_KEY || 'test_openai_key';
process.env.PORT = process.env.PORT || '3000';
process.env.NODE_ENV = process.env.NODE_ENV || 'development';
process.env.WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'test_webhook_secret';

// Test if all required modules can be loaded
try {
  console.log('🧪 Testing module imports...');
  
  const ContentstackService = require('./src/services/contentstackService');
  const EmbeddingsService = require('./src/services/embeddingsService');
  const VectorSearchService = require('./src/services/vectorSearchService');
  const WebhookService = require('./src/services/webhookService');
  
  console.log('✅ All services imported successfully');
  
  // Test service instantiation
  const contentstackService = new ContentstackService();
  const embeddingsService = new EmbeddingsService();
  const vectorSearchService = new VectorSearchService();
  const webhookService = new WebhookService(contentstackService, embeddingsService, vectorSearchService);
  
  console.log('✅ All services instantiated successfully');
  
  // Test vector search stats
  const stats = vectorSearchService.getStats();
  console.log('📊 Vector search stats:', stats);
  
  console.log('🎉 All tests passed! The application is ready to run.');
  console.log('');
  console.log('📋 Next steps:');
  console.log('   1. Configure your .env file with real credentials');
  console.log('   2. Run: npm run build (to build frontend)');
  console.log('   3. Run: npm start (to start the server)');
  console.log('   4. Visit: http://localhost:3000');
  
} catch (error) {
  console.error('❌ Test failed:', error.message);
  process.exit(1);
}
