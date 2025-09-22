const Contentstack = require('contentstack');

class ContentstackService {
  constructor() {
    this.stack = Contentstack.Stack({
      api_key: process.env.CONTENTSTACK_API_KEY,
      delivery_token: process.env.CONTENTSTACK_DELIVERY_TOKEN,
      environment: process.env.CONTENTSTACK_ENVIRONMENT,
      region: process.env.CONTENTSTACK_REGION || 'us'
    });

    // Debug: Log available methods
    console.log('🔍 Contentstack Stack methods:', Object.getOwnPropertyNames(this.stack));
    console.log('🔍 Contentstack Stack prototype methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(this.stack)));
  }

  async getAllEntries(contentType = null, locale = null) {
    try {
      const targetContentType = contentType || 'blogpost';

      console.log(`🔍 Querying Contentstack for content type: ${targetContentType}`);
      console.log(`🌍 Locale: ${locale || 'default'}`);

      const pageSize = 50;
      let skip = 0;
      const allEntries = [];

      const fetchPage = async (useToJSON) => {
        const Query = this.stack.ContentType(targetContentType).Query();
        if (locale) {
          Query.locale(locale);
        }
        Query.limit(pageSize).skip(skip);
        const exec = useToJSON ? Query.toJSON().find() : Query.find();
        const result = await exec;
        console.log(`🔎 Page @ skip=${skip} useToJSON=${useToJSON} raw:`, result);

        // Flatten into an array of entries
        let entries = [];
        if (Array.isArray(result) && Array.isArray(result[0])) {
          entries = result[0];
        } else if (Array.isArray(result)) {
          entries = result;
        } else if (result && result.entries) {
          entries = result.entries;
        } else if (result && result.items) {
          entries = result.items;
        } else if (result && result[0]) {
          entries = [result[0]];
        }

        return entries;
      };

      // First try with toJSON() pagination, then fallback
      let useToJSON = true;
      while (true) {
        let batch = [];
        try {
          batch = await fetchPage(useToJSON);
        } catch (err) {
          console.log(`❌ Page fetch failed with toJSON=${useToJSON}: ${err.message}`);
          if (useToJSON) {
            useToJSON = false;
            continue; // retry this page without toJSON
          } else {
            throw err;
          }
        }

        console.log(`📄 Retrieved ${batch.length} entries at skip ${skip}`);
        allEntries.push(...batch);

        if (batch.length < pageSize) {
          break; // last page
        }
        skip += pageSize;
        await new Promise(r => setTimeout(r, 200)); // gentle pacing
      }

      // Ensure each entry has a content_type field populated
      const normalized = allEntries.map(e => ({
        ...e,
        content_type: e.content_type || e._content_type_uid || targetContentType
      }));

      console.log(`✅ Final result: ${normalized.length} entries for content type: ${targetContentType}`);
      if (normalized.length > 0) {
        console.log(`📝 Sample entry titles: ${normalized.slice(0, 3).map(e => e.title || 'No title').join(', ')}`);
      }
      return normalized;
    } catch (error) {
      console.error('Error fetching entries:', error);
      return [];
    }
  }

  async getEntry(uid, contentType, locale = null) {
    try {
      let query = this.stack.ContentType(contentType).Entry(uid);

      if (locale) {
        query = query.locale(locale);
      }

      const result = await query.fetch();
      return result[0];
    } catch (error) {
      console.error('Error fetching entry:', error);
      // Return null if entry not found
      return null;
    }
  }

  async getContentTypes() {
    try {
      // With delivery token we cannot list content types dynamically.
      // Read from env or use sensible defaults.
      const configured = process.env.CONTENTSTACK_CONTENT_TYPES;
      if (configured) {
        const uids = configured.split(',').map(s => s.trim()).filter(Boolean);
        return uids.map(uid => ({ uid, title: uid.charAt(0).toUpperCase() + uid.slice(1), schema: {} }));
      }

      // Defaults: support blogpost and products
      console.log('Using default content types: blogpost, products');
      return [
        { uid: 'blogpost', title: 'BlogPost', schema: {} },
        { uid: 'products', title: 'Products', schema: {} }
      ];
    } catch (error) {
      console.error('Error fetching content types:', error);
      return [
        { uid: 'blogpost', title: 'BlogPost', schema: {} },
        { uid: 'products', title: 'Products', schema: {} }
      ];
    }
  }

  async getLocales() {
    try {
      // Try different API methods for Contentstack SDK v3
      let result;
      if (typeof this.stack.getLocales === 'function') {
        result = await this.stack.getLocales();
      } else if (typeof this.stack.locales === 'function') {
        result = await this.stack.locales();
      } else {
        // Fallback: return default locale
        console.log('No locales API method found, using default');
        return [{
          code: 'en-us',
          name: 'English (United States)',
          fallback_locale: null
        }];
      }

      return result.map(locale => ({
        code: locale.code,
        name: locale.name,
        fallback_locale: locale.fallback_locale
      }));
    } catch (error) {
      console.error('Error fetching locales:', error);
      // Return default locale if API fails
      return [{
        code: 'en-us',
        name: 'English (United States)',
        fallback_locale: null
      }];
    }
  }

  extractSearchableText(entry) {
    const searchableFields = [];

    // Extract text from common field types
    const extractText = (obj, prefix = '') => {
      if (typeof obj === 'string') {
        searchableFields.push(obj);
      } else if (typeof obj === 'object' && obj !== null) {
        if (Array.isArray(obj)) {
          obj.forEach((item, index) => {
            extractText(item, `${prefix}[${index}]`);
          });
        } else {
          Object.keys(obj).forEach(key => {
            if (key === 'text' || key === 'title' || key === 'description' ||
              key === 'content' || key === 'name' || key === 'value') {
              extractText(obj[key], `${prefix}.${key}`);
            } else if (typeof obj[key] === 'string') {
              searchableFields.push(obj[key]);
            } else {
              extractText(obj[key], `${prefix}.${key}`);
            }
          });
        }
      }
    };

    extractText(entry);
    const text = searchableFields.join(' ').trim();
    return this.redactSensitive(text);
  }

  getEntryMetadata(entry) {
    return {
      uid: entry.uid,
      title: entry.title || 'Untitled',
      // Fallbacks: webhook payloads include content_type; entries from queries may not
      contentType: entry.content_type || entry.contentType || entry._content_type_uid || entry._content_type || null,
      locale: entry.locale,
      createdAt: entry.created_at,
      updatedAt: entry.updated_at,
      url: entry.url || null
    };
  }

  // Prefer a concise preview for UI rendering, with sensitive values redacted
  createPreview(entry, fallbackText) {
    const source = entry.description || entry.summary || entry.body || fallbackText || '';
    const clean = this.redactSensitive(typeof source === 'string' ? source : String(source));
    const maxLen = 240;
    if (clean.length <= maxLen) return clean;
    return clean.slice(0, maxLen) + '…';
  }

  // Redact potential API keys, tokens, secrets from text
  redactSensitive(text) {
    if (!text) return '';
    let redacted = text;
    // Common long token patterns (32+ hex/base64ish)
    redacted = redacted.replace(/[A-Za-z0-9_\-]{32,}/g, '[REDACTED]');
    // Key/value style patterns
    redacted = redacted.replace(/(api[_-]?key|access[_-]?key|secret|token)\s*[:=]\s*[^\s"']+/gi, '$1: [REDACTED]');
    return redacted;
  }
}

module.exports = ContentstackService;
