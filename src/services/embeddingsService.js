class EmbeddingsService {
  constructor() {
    this.model = null;
    this.dimensions = 384;
    this.initialized = false;
    this.pipeline = null;
  }

  async init() {
    if (!this.initialized) {
      const { pipeline } = await import('@xenova/transformers');
      this.pipeline = pipeline;
      this.model = await this.pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
      this.initialized = true;
    }
  }

  async getEmbedding(text) {
    await this.init();
    if (!text || typeof text !== 'string') {
      throw new Error('Invalid text input for embedding');
    }
    const embeddings = await this.model(text, { pooling: 'mean', normalize: true });
    return embeddings.data;
  }

  async getBatchEmbeddings(texts) {
    await this.init();
    if (!Array.isArray(texts) || texts.length === 0) {
      throw new Error('Invalid texts array for batch embedding');
    }
    const results = [];
    for (const text of texts) {
      const embedding = await this.getEmbedding(text);
      results.push(embedding);
    }
    return results;
  }



  generateMockEmbedding(text) {
    // Generate a mock 1536-dimensional embedding based on text content
    const hash = this.simpleHash(text);
    const embedding = [];

    for (let i = 0; i < this.dimensions; i++) {
      // Create a pseudo-random but deterministic embedding
      const seed = (hash + i) * 0.0001;
      embedding.push(Math.sin(seed) * 0.5);
    }

    return embedding;
  }

  simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }



  truncateText(text, maxTokens) {
    // Rough estimation: 1 token ≈ 4 characters
    const maxChars = maxTokens * 4;

    if (text.length <= maxChars) {
      return text;
    }

    // Truncate and add ellipsis
    return text.substring(0, maxChars - 3) + '...';
  }

  calculateSimilarity(embedding1, embedding2) {
    if (!embedding1 || !embedding2 ||
      embedding1.length !== embedding2.length) {
      return 0;
    }

    // Calculate cosine similarity
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < embedding1.length; i++) {
      dotProduct += embedding1[i] * embedding2[i];
      norm1 += embedding1[i] * embedding1[i];
      norm2 += embedding2[i] * embedding2[i];
    }

    if (norm1 === 0 || norm2 === 0) {
      return 0;
    }

    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  }

  async validateEmbedding(embedding) {
    if (!Array.isArray(embedding)) {
      return false;
    }

    if (embedding.length !== this.dimensions) {
      return false;
    }

    // Check if all values are numbers
    return embedding.every(val => typeof val === 'number' && !isNaN(val));
  }
}

module.exports = EmbeddingsService;
