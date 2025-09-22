const { Pinecone } = require('@pinecone-database/pinecone');

class PineconeService {
  constructor() {
    this.usePinecone = String(process.env.USE_PINECONE || 'false').toLowerCase() === 'true';
    this.indexName = process.env.PINECONE_INDEX;
    this.client = null;
    this.index = null;
  }

  async init() {
    if (!this.usePinecone) return false;
    if (!process.env.PINECONE_API_KEY || !this.indexName) {
      throw new Error('Pinecone not configured. Set PINECONE_API_KEY and PINECONE_INDEX');
    }
    if (this.client && this.index) return true;

    this.client = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
    this.index = this.client.Index(this.indexName);
    return true;
  }

  async upsertVectors(vectors, namespace = undefined) {
    await this.init();
    if (!this.usePinecone) return;
    const formatted = vectors.map(v => ({
      id: v.id,
      values: v.values,
      metadata: this.sanitizeMetadata(v.metadata)
    }));
    const target = namespace ? this.index.namespace(namespace) : this.index;
    await target.upsert(formatted);
  }

  sanitizeMetadata(metadata) {
    const clean = {};
    if (!metadata || typeof metadata !== 'object') return clean;
    for (const key of Object.keys(metadata)) {
      const value = metadata[key];
      if (value === null || value === undefined) continue;
      const t = typeof value;
      if (t === 'string' || t === 'number' || t === 'boolean') {
        clean[key] = value;
      } else if (Array.isArray(value)) {
        // Pinecone allows list of strings
        const asStrings = value
          .filter(v => v !== null && v !== undefined)
          .map(v => String(v));
        if (asStrings.length > 0) clean[key] = asStrings;
      } else if (t === 'object') {
        // Flatten trivial objects to strings to avoid rejection
        try {
          clean[key] = JSON.stringify(value);
        } catch (_) {
          // skip non-serializable
        }
      }
    }
    return clean;
  }

  async deleteByIds(ids, namespace = undefined) {
    await this.init();
    if (!this.usePinecone) return;
    const target = namespace ? this.index.namespace(namespace) : this.index;
    await target.deleteMany(ids);
  }

  async query(vector, topK = 10, filter = undefined, namespace = undefined) {
    await this.init();
    if (!this.usePinecone) return { matches: [] };
    const target = namespace ? this.index.namespace(namespace) : this.index;
    const res = await target.query({
      vector,
      topK,
      includeValues: false,
      includeMetadata: true,
      filter
    });
    return res;
  }
}

module.exports = PineconeService;


