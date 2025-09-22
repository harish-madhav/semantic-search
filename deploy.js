#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🚀 Contentstack Semantic Search App - Deployment Helper');
console.log('=====================================================\n');

// Check if .env file exists
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
  console.log('⚠️  .env file not found. Please copy env.example to .env and configure your credentials.');
  console.log('   cp env.example .env');
  console.log('');
}

// Check if dist directory exists
const distPath = path.join(__dirname, 'dist');
if (!fs.existsSync(distPath)) {
  console.log('📦 Building frontend assets...');
  console.log('   Run: npm run build');
  console.log('');
}

// Display configuration checklist
console.log('📋 Pre-deployment Checklist:');
console.log('   □ Configure .env with your Contentstack credentials');
console.log('   □ Set up OpenAI API key');
console.log('   □ Build frontend assets (npm run build)');
console.log('   □ Configure Contentstack webhooks');
console.log('   □ Set up webhook secret');
console.log('   □ Test the application locally');
console.log('');

// Display webhook configuration
console.log('🔗 Webhook Configuration:');
console.log('   URL: https://your-domain.com/api/webhook');
console.log('   Events: entry.publish, entry.unpublish, entry.delete, asset.publish, asset.unpublish, asset.delete');
console.log('   Secret: Use the same value as WEBHOOK_SECRET in your .env file');
console.log('');

// Display API endpoints
console.log('🌐 API Endpoints:');
console.log('   GET  /api/health - Health check');
console.log('   POST /api/search - Semantic search');
console.log('   GET  /api/content-types - List content types');
console.log('   GET  /api/locales - List locales');
console.log('   POST /api/initialize-index - Initialize search index');
console.log('   POST /api/webhook - Contentstack webhooks');
console.log('');

console.log('✨ Ready for deployment!');
console.log('   Start the server: npm start');
console.log('   Development mode: npm run dev');
