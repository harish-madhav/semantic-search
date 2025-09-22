const fs = require('fs');
const path = require('path');

class VectorSearchService {
  constructor() {
    this.indexPath = path.join(__dirname, '../../data/vectorIndex.json');
    this.embeddings = [];
    this.metadata = [];
    // Must match the embedding model output dimensions
    // Xenova/all-MiniLM-L6-v2 outputs 384-d vectors
    this.dimensions = 384;
    this.usePinecone = String(process.env.USE_PINECONE || 'false').toLowerCase() === 'true';
    if (this.usePinecone) {
      const PineconeService = require('./pineconeService');
      this.pinecone = new PineconeService();
    }
    this.ensureDataDirectory();
    this.loadIndex();
  }

  ensureDataDirectory() {
    const dataDir = path.dirname(this.indexPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }

  loadIndex() {
    try {
      if (fs.existsSync(this.indexPath)) {
        const data = JSON.parse(fs.readFileSync(this.indexPath, 'utf8'));
        this.embeddings = data.embeddings || [];
        this.metadata = data.metadata || [];
        console.log(`📊 Loaded vector index with ${this.embeddings.length} entries`);
      } else {
        console.log('📊 No existing vector index found, starting fresh');
      }
    } catch (error) {
      console.error('Error loading vector index:', error);
      this.embeddings = [];
      this.metadata = [];
    }
  }

  saveIndex() {
    try {
      const data = {
        embeddings: this.embeddings,
        metadata: this.metadata,
        dimensions: this.dimensions,
        lastUpdated: new Date().toISOString()
      };
      
      fs.writeFileSync(this.indexPath, JSON.stringify(data, null, 2));
      console.log(`💾 Vector index saved with ${this.embeddings.length} entries`);
    } catch (error) {
      console.error('Error saving vector index:', error);
    }
  }

  addEntry(embedding, metadata) {
    if (this.usePinecone) {
      const normalized = this.normalizeEmbedding(embedding);
      const vector = { id: metadata.uid, values: normalized, metadata };
      // Fire and forget; caller batches trigger save
      this.pinecone.upsertVectors([vector]).catch(() => {});
      return;
    }
    const normalized = this.normalizeEmbedding(embedding);
    if (!this.validateEmbedding(normalized)) {
      throw new Error('Invalid embedding format');
    }

    if (!metadata || !metadata.uid) {
      throw new Error('Metadata must include uid');
    }

    // Check if entry already exists
    const existingIndex = this.metadata.findIndex(m => m.uid === metadata.uid);
    
    if (existingIndex !== -1) {
      // Update existing entry
      this.embeddings[existingIndex] = normalized;
      this.metadata[existingIndex] = {
        ...this.metadata[existingIndex],
        ...metadata,
        lastIndexed: new Date().toISOString()
      };
    } else {
      // Add new entry
      this.embeddings.push(normalized);
      this.metadata.push({
        ...metadata,
        lastIndexed: new Date().toISOString()
      });
    }

    this.saveIndex();
  }

  removeEntry(uid) {
    if (this.usePinecone) {
      this.pinecone.deleteByIds([uid]).catch(() => {});
      return true;
    }
    const index = this.metadata.findIndex(m => m.uid === uid);
    
    if (index !== -1) {
      this.embeddings.splice(index, 1);
      this.metadata.splice(index, 1);
      this.saveIndex();
      return true;
    }
    
    return false;
  }

  search(queryEmbedding, options = {}) {
    const {
      contentType = null,
      locale = null,
      limit = 10,
      minSimilarity = 0.1
    } = options;

    if (this.usePinecone) {
      const filter = {};
      if (contentType) filter.contentType = { $eq: contentType };
      if (locale) filter.locale = { $eq: locale };
      return this.pinecone.query(this.normalizeEmbedding(queryEmbedding), limit, Object.keys(filter).length ? filter : undefined)
        .then(res => {
          const matches = res.matches || [];
          return matches.map(m => ({
            ...(m.metadata || {}),
            similarity: m.score,
            similarityScore: Math.round((m.score || 0) * 100) / 100
          }));
        });
    }

    if (this.embeddings.length === 0) {
      return [];
    }

    // Calculate similarities
    const similarities = this.embeddings.map((embedding, index) => ({
      index,
      similarity: this.calculateCosineSimilarity(queryEmbedding, embedding),
      metadata: this.metadata[index]
    }));

    // Filter by content type and locale
    let filteredSimilarities = similarities;
    
    if (contentType) {
      filteredSimilarities = filteredSimilarities.filter(
        item => item.metadata.contentType === contentType
      );
    }
    
    if (locale) {
      filteredSimilarities = filteredSimilarities.filter(
        item => item.metadata.locale === locale
      );
    }

    // Filter by minimum similarity
    filteredSimilarities = filteredSimilarities.filter(
      item => item.similarity >= minSimilarity
    );

    // Sort by similarity (descending)
    filteredSimilarities.sort((a, b) => b.similarity - a.similarity);

    // Return top results
    return filteredSimilarities
      .slice(0, limit)
      .map(item => ({
        ...item.metadata,
        similarity: item.similarity,
        similarityScore: Math.round(item.similarity * 100) / 100
      }));
  }

  calculateCosineSimilarity(vecA, vecB) {
    if (vecA.length !== vecB.length) {
      return 0;
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }

    if (normA === 0 || normB === 0) {
      return 0;
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  validateEmbedding(embedding) {
    if (!Array.isArray(embedding)) {
      return false;
    }
    
    if (embedding.length !== this.dimensions) {
      return false;
    }
    
    return embedding.every(val => typeof val === 'number' && !isNaN(val));
  }

  getStats() {
    return {
      totalEntries: this.embeddings.length,
      dimensions: this.dimensions,
      lastUpdated: this.metadata.length > 0 
        ? Math.max(...this.metadata.map(m => new Date(m.lastIndexed).getTime()))
        : null
    };
  }

  clearIndex() {
    this.embeddings = [];
    this.metadata = [];
    this.saveIndex();
  }

  // Batch operations for efficiency
  addEntries(entries) {
    const validEntries = entries.map(entry => ({
      embedding: this.normalizeEmbedding(entry.embedding),
      metadata: entry.metadata
    })).filter(entry => 
      this.validateEmbedding(entry.embedding) && 
      entry.metadata && 
      entry.metadata.uid
    );

    validEntries.forEach(entry => {
      this.addEntry(entry.embedding, entry.metadata);
    });

    return validEntries.length;
  }

  normalizeEmbedding(embedding) {
    // Accept both Arrays and TypedArrays (e.g., Float32Array)
    if (Array.isArray(embedding)) return embedding;
    if (embedding && typeof embedding.length === 'number' && embedding.BYTES_PER_ELEMENT) {
      return Array.from(embedding);
    }
    return [];
  }
}

module.exports = VectorSearchService;
