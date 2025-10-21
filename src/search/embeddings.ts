/**
 * Embedding Search Engine
 * 
 * Semantic search using vector embeddings
 * Note: For v0.1 MVP, this is a stub. Full implementation in v0.3.
 */

import type Database from 'better-sqlite3';
import type { ItemType, SearchResultItem } from '../models/arsenal.js';
import { logger } from '../utils/logger.js';

/**
 * Embedding provider type
 */
export type EmbeddingProvider = 'local' | 'openai' | 'none';

/**
 * Embedding configuration
 */
export interface EmbeddingConfig {
  provider: EmbeddingProvider;
  model?: string;
}

/**
 * Vector search parameters
 */
export interface VectorSearchParams {
  q: string;
  type?: ItemType[];
  tags?: string[];
  limit: number;
}

/**
 * Embedding engine class
 */
export class EmbeddingEngine {
  private db: Database.Database;
  private config: EmbeddingConfig;

  constructor(db: Database.Database, config: EmbeddingConfig) {
    this.db = db;
    this.config = config;
  }

  /**
   * Check if embeddings are available
   */
  isAvailable(): boolean {
    return this.config.provider !== 'none';
  }

  /**
   * Generate embedding for a query
   * 
   * @param query - Text to embed
   * @returns Float32Array of embeddings or null if not available
   */
  async embedQuery(query: string): Promise<Float32Array | null> {
    if (this.config.provider === 'none') {
      return null;
    }

    // TODO: Implement in v0.3
    // - Local: Use @xenova/transformers with gte-small
    // - OpenAI: Call OpenAI embeddings API
    
    logger.debug({ provider: this.config.provider }, 'Embedding generation not yet implemented');
    return null;
  }

  /**
   * Generate embedding for an item and store it
   * 
   * @param id - Item ID
   * @param text - Text to embed (typically title + body)
   */
  async embedItem(id: string, text: string): Promise<void> {
    if (this.config.provider === 'none') {
      return;
    }

    const embedding = await this.embedQuery(text);
    if (!embedding) {
      return;
    }

    // Store in database
    const stmt = this.db.prepare(
      'INSERT OR REPLACE INTO embeddings (id, embedding, model) VALUES (?, ?, ?)'
    );
    
    const buffer = Buffer.from(embedding.buffer);
    stmt.run(id, buffer, this.config.model || 'unknown');
  }

  /**
   * Perform vector similarity search
   * 
   * @param params - Search parameters
   * @returns Search results or empty array if embeddings not available
   */
  async vectorSearch(params: VectorSearchParams): Promise<SearchResultItem[]> {
    if (this.config.provider === 'none') {
      logger.debug('Vector search skipped - embeddings not enabled');
      return [];
    }

    const queryEmbedding = await this.embedQuery(params.q);
    if (!queryEmbedding) {
      return [];
    }

    // TODO: Implement in v0.3
    // - Load all embeddings from database
    // - Calculate cosine similarity
    // - Filter by type and tags
    // - Sort by similarity and return top N
    
    logger.debug('Vector search not yet implemented');
    return [];
  }

  /**
   * Calculate cosine similarity between two vectors
   */
  private cosineSimilarity(a: Float32Array, b: Float32Array): number {
    if (a.length !== b.length) {
      throw new Error('Vectors must have same length');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    if (normA === 0 || normB === 0) {
      return 0;
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Get embedding statistics
   */
  getStats(): { total: number; byModel: Record<string, number> } {
    const totalStmt = this.db.prepare('SELECT COUNT(*) as count FROM embeddings');
    const total = (totalStmt.get() as { count: number }).count;

    const byModelStmt = this.db.prepare(
      'SELECT model, COUNT(*) as count FROM embeddings GROUP BY model'
    );
    const rows = byModelStmt.all() as Array<{ model: string; count: number }>;

    const byModel: Record<string, number> = {};
    for (const row of rows) {
      byModel[row.model] = row.count;
    }

    return { total, byModel };
  }
}
