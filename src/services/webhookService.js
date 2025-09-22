const crypto = require('crypto');

class WebhookService {
  constructor(contentstackService, embeddingsService, vectorSearchService) {
    this.contentstackService = contentstackService;
    this.embeddingsService = embeddingsService;
    this.vectorSearchService = vectorSearchService;
    this.webhookSecret = process.env.WEBHOOK_SECRET;
  }

  async handleWebhook(payload) {
    try {
      // Verify webhook signature if secret is provided
      if (this.webhookSecret && !this.verifyWebhookSignature(payload)) {
        throw new Error('Invalid webhook signature');
      }

      const { event, data } = payload;
      
      console.log(`📡 Webhook received: ${event} for ${data.uid}`);

      switch (event) {
        case 'entry.publish':
        case 'entry.unpublish':
          await this.handleEntryUpdate(data);
          break;
        case 'entry.delete':
          await this.handleEntryDelete(data);
          break;
        case 'asset.publish':
        case 'asset.unpublish':
          await this.handleAssetUpdate(data);
          break;
        case 'asset.delete':
          await this.handleAssetDelete(data);
          break;
        default:
          console.log(`⚠️ Unhandled webhook event: ${event}`);
      }
    } catch (error) {
      console.error('Webhook processing error:', error);
      throw error;
    }
  }

  async handleEntryUpdate(data) {
    try {
      const { uid, content_type, locale } = data;
      
      // Get the full entry from Contentstack
      const entry = await this.contentstackService.getEntry(uid, content_type, locale);
      
      if (!entry) {
        console.log(`Entry ${uid} not found, skipping indexing`);
        return;
      }

      // Extract searchable text
      const searchableText = this.contentstackService.extractSearchableText(entry);
      
      if (!searchableText.trim()) {
        console.log(`No searchable text found for entry ${uid}, skipping`);
        return;
      }

      // Generate embedding
      const embedding = await this.embeddingsService.getEmbedding(searchableText);
      
      // Prepare metadata
      const metadata = {
        ...this.contentstackService.getEntryMetadata(entry),
        searchableText: searchableText.substring(0, 500) + (searchableText.length > 500 ? '...' : ''),
        indexedAt: new Date().toISOString()
      };

      // Add to vector index (local or Pinecone)
      this.vectorSearchService.addEntry(embedding, metadata);
      
      console.log(`✅ Indexed entry: ${uid} (${content_type})`);
    } catch (error) {
      console.error(`Error processing entry update for ${data.uid}:`, error);
    }
  }

  async handleEntryDelete(data) {
    try {
      const { uid } = data;
      
      const removed = this.vectorSearchService.removeEntry(uid);
      
      if (removed) {
        console.log(`🗑️ Removed entry from index: ${uid}`);
      } else {
        console.log(`⚠️ Entry not found in index: ${uid}`);
      }
    } catch (error) {
      console.error(`Error processing entry deletion for ${data.uid}:`, error);
    }
  }

  async handleAssetUpdate(data) {
    try {
      // Assets might not need semantic search, but we can index their metadata
      const { uid, title, description } = data;
      
      if (!title && !description) {
        return;
      }

      const searchableText = [title, description].filter(Boolean).join(' ');
      const embedding = await this.embeddingsService.getEmbedding(searchableText);
      
      const metadata = {
        uid,
        title: title || 'Untitled Asset',
        contentType: 'asset',
        locale: data.locale || 'en-us',
        url: data.url,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
        searchableText: searchableText.substring(0, 500),
        indexedAt: new Date().toISOString()
      };

      this.vectorSearchService.addEntry(embedding, metadata);
      console.log(`✅ Indexed asset: ${uid}`);
    } catch (error) {
      console.error(`Error processing asset update for ${data.uid}:`, error);
    }
  }

  async handleAssetDelete(data) {
    try {
      const { uid } = data;
      const removed = this.vectorSearchService.removeEntry(uid);
      
      if (removed) {
        console.log(`🗑️ Removed asset from index: ${uid}`);
      }
    } catch (error) {
      console.error(`Error processing asset deletion for ${data.uid}:`, error);
    }
  }

  async initializeIndex() {
    try {
      console.log('🚀 Initializing search index...');
      
      // Clear existing index
      this.vectorSearchService.clearIndex();
      
      // Get all content types
      const contentTypes = await this.contentstackService.getContentTypes();
      console.log(`📋 Found ${contentTypes.length} content types`);
      
      let totalIndexed = 0;
      
      // Process each content type
      for (const contentType of contentTypes) {
        try {
          console.log(`📝 Processing content type: ${contentType.title}`);
          
          // Get all entries for this content type
          const entries = await this.contentstackService.getAllEntries(contentType.uid);
          console.log(`📄 Found ${entries.length} entries for ${contentType.title}`);
          
          // Process entries in batches
          const batchSize = 10;
          for (let i = 0; i < entries.length; i += batchSize) {
            const batch = entries.slice(i, i + batchSize);
            await this.processBatch(batch);
            totalIndexed += batch.length;
            
            console.log(`📊 Progress: ${totalIndexed} entries indexed`);
            
            // Add delay to avoid rate limits
            if (i + batchSize < entries.length) {
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
          }
        } catch (error) {
          console.error(`Error processing content type ${contentType.title}:`, error);
        }
      }
      
      console.log(`✅ Index initialization complete! ${totalIndexed} entries indexed`);
      return { totalIndexed, contentTypes: contentTypes.length };
    } catch (error) {
      console.error('Index initialization error:', error);
      throw error;
    }
  }

  async processBatch(entries) {
    const batchData = [];
    
    for (const entry of entries) {
      try {
        const searchableText = this.contentstackService.extractSearchableText(entry);
        
        if (!searchableText.trim()) {
          continue;
        }

        const baseMeta = this.contentstackService.getEntryMetadata(entry);
        const metadata = {
          ...baseMeta,
          // Ensure contentType UID is present for frontend filtering
          contentType: baseMeta.contentType || entry.content_type || 'blogpost',
          searchableText: this.contentstackService.createPreview(entry, searchableText),
          indexedAt: new Date().toISOString()
        };

        batchData.push({
          text: searchableText,
          metadata
        });
      } catch (error) {
        console.error(`Error processing entry ${entry.uid}:`, error);
      }
    }

    if (batchData.length === 0) {
      return;
    }

    try {
      const texts = batchData.map(item => item.text);
      const embeddings = await this.embeddingsService.getBatchEmbeddings(texts);

      const entries = batchData.map((item, index) => ({
        embedding: embeddings[index],
        metadata: item.metadata
      }));

      if (this.vectorSearchService.usePinecone) {
        const vectors = entries.map(e => ({ id: e.metadata.uid, values: this.vectorSearchService.normalizeEmbedding(e.embedding), metadata: e.metadata }));
        await this.vectorSearchService.pinecone.upsertVectors(vectors);
      } else {
        this.vectorSearchService.addEntries(entries);
      }
    } catch (error) {
      console.error('Error processing batch:', error);
    }
  }

  verifyWebhookSignature(payload) {
    if (!this.webhookSecret) {
      return true; // Skip verification if no secret is set
    }

    const signature = payload.headers?.['x-contentstack-signature'];
    if (!signature) {
      return false;
    }

    const expectedSignature = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(JSON.stringify(payload.body))
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }

  getIndexStats() {
    return this.vectorSearchService.getStats();
  }
}

module.exports = WebhookService;
