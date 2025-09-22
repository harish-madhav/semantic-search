# Quick Start Guide

## 🚀 Get Started in 5 Minutes

### 1. Configure Environment
```bash
# Copy the example environment file
cp env.example .env

# Edit .env with your credentials
# - Contentstack API Key, Delivery Token, Environment
# - OpenAI API Key
# - Webhook Secret
```

### 2. Install & Build
```bash
# Install dependencies
npm install

# Build frontend
npm run build

# Test the setup
node test.js
```

### 3. Start the Server
```bash
# Start the application
npm start

# Or for development with hot reload
npm run dev
```

### 4. Initialize Search Index
```bash
# Initialize the search index with your Contentstack content
curl -X POST http://localhost:3000/api/initialize-index
```

### 5. Configure Contentstack Webhooks
In your Contentstack stack settings:
- **Webhook URL:** `https://your-domain.com/api/webhook`
- **Events:** Entry publish, unpublish, delete, Asset publish, unpublish, delete
- **Secret:** Use the same value as `WEBHOOK_SECRET` in your `.env` file

### 6. Start Searching!
Visit `http://localhost:3000` and try these example queries:
- "red high top sneakers with stripes"
- "marketing strategies for e-commerce"
- "user authentication best practices"
- "mobile app development tips"

## 🎯 Key Features Implemented

✅ **Semantic Search Engine** - AI-powered natural language search
✅ **CMS Sync & Indexing** - Real-time content synchronization
✅ **Marketplace App UI** - Modern, responsive interface
✅ **Vector Storage** - Efficient similarity search
✅ **Content Filtering** - Filter by type and locale
✅ **Webhook Integration** - Automatic content updates

## 📊 API Endpoints

- `GET /api/health` - Health check
- `POST /api/search` - Semantic search
- `GET /api/content-types` - List content types
- `GET /api/locales` - List locales
- `POST /api/initialize-index` - Initialize search index
- `POST /api/webhook` - Contentstack webhooks

## 🔧 Troubleshooting

**Empty search results?** Make sure to initialize the index first.

**Webhook errors?** Check your webhook URL and secret configuration.

**API rate limits?** The app handles batching automatically.

## 📚 Next Steps

1. Deploy to your hosting platform
2. Configure Contentstack Launch
3. Set up production webhooks
4. Customize the UI to match your brand
5. Add additional content types as needed

Happy searching! 🎉
