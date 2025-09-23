# Contentstack Semantic Search App

A smart, embeddings-based search application for Contentstack that understands the meaning behind user search queries, returning relevant content even if the exact words don't match.

## Features

✅ **Semantic Search Engine** - Natural language search with AI-powered embeddings  
✅ **CMS Sync & Indexing** - Automatic content synchronization with Contentstack webhooks  
✅ **Marketplace App UI** - Modern, responsive interface hosted via Contentstack Launch  
✅ **Vector Storage** - Efficient similarity search using **Pinecone** (with optional FAISS for local dev)  
✅ **Content Filtering** - Filter by content type and locale  
✅ **Real-time Updates** - Low-latency content indexing  

## Architecture

The application consists of several key components:

### Backend Services
- **ContentstackService** - Handles Contentstack API interactions  
- **EmbeddingsService** - Generates AI embeddings using OpenAI  
- **VectorSearchService** - Manages vector storage and similarity search (Pinecone / FAISS)  
- **PineconeService** - Handles Pinecone API operations  
- **WebhookService** - Processes Contentstack webhooks for real-time updates  

### Frontend
- **Modern React-like UI** - Built with vanilla JavaScript and modern CSS  
- **Responsive Design** - Works on desktop and mobile devices  
- **Real-time Search** - Instant search results with similarity scores  
- **Advanced Filtering** - Filter by content type, locale, and result count  

## Prerequisites

- Node.js 16+  
- Contentstack account with API access  
- OpenAI API key  
- Pinecone account + API key  
- Contentstack webhook configuration  

## Installation

1. **Clone and install dependencies:**
```bash
npm install
```

2. **Configure environment variables:**
```bash
cp env.example .env
```

Edit `.env` with your credentials:
```env
# Contentstack Configuration
CONTENTSTACK_API_KEY=your_api_key_here
CONTENTSTACK_DELIVERY_TOKEN=your_delivery_token_here
CONTENTSTACK_ENVIRONMENT=your_environment_here
CONTENTSTACK_REGION=us

# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Pinecone Configuration
PINECONE_API_KEY=your_pinecone_api_key_here
PINECONE_INDEX_NAME=contentstack-semantic-search

# Server Configuration
PORT=3000
NODE_ENV=development

# Webhook Configuration
WEBHOOK_SECRET=your_webhook_secret_here
```

3. **Build the frontend:**
```bash
npm run build
```

4. **Start the server:**
```bash
npm start
```

For development with hot reload:
```bash
npm run dev
```

## Usage

### 1. Initialize the Search Index
Before using the search, initialize the index with your Contentstack content:
```bash
curl -X POST http://localhost:3000/api/initialize-index
```

### 2. Configure Contentstack Webhooks
Set up webhooks in your Contentstack stack to keep the search index updated:

- **Webhook URL:** `https://your-domain.com/api/webhook`  
- **Events:** Entry publish, unpublish, delete, Asset publish, unpublish, delete  
- **Secret:** Use the same secret from your `.env` file  

### 3. Search Your Content
Use natural language queries to search your content:

- "red high top sneakers with stripes"  
- "marketing strategies for e-commerce"  
- "user authentication best practices"  
- "mobile app development tips"  

## API Endpoints

### Search
```http
POST /api/search
Content-Type: application/json

{
  "query": "your search query",
  "contentType": "optional_content_type",
  "locale": "optional_locale",
  "limit": 10
}
```

### Content Types
```http
GET /api/content-types
```

### Locales
```http
GET /api/locales
```

### Health Check
```http
GET /api/health
```
Returns both **app health** and **Pinecone index stats**.

### Initialize Index
```http
POST /api/initialize-index
```

### Webhook
```http
POST /api/webhook
Content-Type: application/json

{
  "event": "entry.publish",
  "data": { ... }
}
```

## Deployment

### Contentstack Launch
1. Build the application:
```bash
npm run build
```

2. Upload the `dist` folder to Contentstack Launch  
3. Configure your webhook URL to point to your deployed server  
4. Set up environment variables in your hosting platform  

### Environment Variables for Production
Ensure these are set in your production environment:
- All Contentstack credentials  
- OpenAI API key  
- Pinecone API key + index name  
- Webhook secret  
- Any additional security configurations  

## Customization

### Adding New Content Types
The app automatically detects and indexes all content types. To customize indexing:
1. Modify `extractSearchableText()` in `ContentstackService`  
2. Update the search UI filters as needed  

### Custom Embeddings
To use different embedding models:
1. Update `EmbeddingsService` with your preferred provider  
2. Adjust dimensions in `VectorSearchService`  
3. Update the model configuration  

### UI Customization
The frontend is built with vanilla JavaScript and CSS:
- Modify `src/styles.css` for styling  
- Update `src/app.js` for functionality  
- Customize `src/index.html` for layout  

## Performance Optimization

- **Batch Processing** - Content is indexed in batches to avoid rate limits  
- **Vector Caching** - Embeddings are cached to avoid redundant API calls  
- **Efficient Search** - Pinecone provides scalable similarity search  
- **Lazy Loading** - Results are loaded progressively  

## Troubleshooting

### Common Issues
1. **Empty search results** - Ensure the index is initialized  
2. **Webhook errors** - Check webhook URL and secret configuration  
3. **API rate limits** - Adjust batch sizes in webhook processing  
4. **Pinecone index issues** - Check index name & region in Pinecone dashboard  
5. **Memory issues** - For large datasets, Pinecone is recommended over FAISS  

### Debug Mode
Enable debug logging by setting:
```env
NODE_ENV=development
```

## Contributing

1. Fork the repository  
2. Create a feature branch  
3. Make your changes  
4. Test thoroughly  
5. Submit a pull request  

## License

MIT License - see LICENSE file for details  

## Support

For issues and questions:
- Check the troubleshooting section  
- Review Contentstack + Pinecone documentation  
- Open an issue in the repository  
