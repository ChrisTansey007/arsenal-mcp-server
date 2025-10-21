/**
 * Hybrid Search Engine
 * 
 * Combines BM25 keyword search and vector semantic search
 */

import type Database from 'better-sqlite3';
import type { ItemType, SearchResultItem } from '../models/arsenal.js';
import { keywordSearch, normalizeScores } from './keyword.js';
import { EmbeddingEngine } from './embeddings.js';
import { SearchCache } from './cache.js';
import { logger } from '../utils/logger.js';

/**
 * Search parameters
 */
export interface SearchParams {
  q: string;
  type?: ItemType[];
  tags?: string[];
  limit?: number;
}

/**
 * Search options
 */
export interface SearchOptions {
  useCache?: boolean;
  bm25Weight?: number;
  vectorWeight?: number;
}

/**
 * Default search options
 */
const DEFAULT_OPTIONS: Required<SearchOptions> = {
  useCache: true,
  bm25Weight: 0.6,
  vectorWeight: 0.4,
};

/**
 * Hybrid Search Engine
 */
export class HybridSearchEngine {
  private db: Database.Database;
  private embeddingEngine: EmbeddingEngine;
  private cache: SearchCache;

  constructor(db: Database.Database, embeddingEngine: EmbeddingEngine) {
    this.db = db;
    this.embeddingEngine = embeddingEngine;
    this.cache = new SearchCache(100);
  }

  /**
   * Perform hybrid search
   * 
   * Combines keyword (BM25) and vector (semantic) search results
   */
  async search(
    params: SearchParams,
    options: SearchOptions = {}
  ): Promise<SearchResultItem[]> {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const limit = params.limit || 10;
    const startTime = Date.now();

    // Check cache first
    if (opts.useCache) {
      const cached = this.cache.get({ ...params, limit });
      if (cached) {
        logger.debug({ duration_ms: Date.now() - startTime }, 'Search from cache');
        return cached;
      }
    }

    // Perform keyword search
    const keywordResults = keywordSearch(this.db, {
      q: params.q,
      type: params.type,
      tags: params.tags,
      limit: Math.min(limit * 2, 50), // Get more results for merging
    });

    logger.debug({ count: keywordResults.length }, 'Keyword search complete');

    // Try vector search if available
    let vectorResults: SearchResultItem[] = [];
    if (this.embeddingEngine.isAvailable()) {
      vectorResults = await this.embeddingEngine.vectorSearch({
        q: params.q,
        type: params.type,
        tags: params.tags,
        limit: Math.min(limit * 2, 50),
      });
      logger.debug({ count: vectorResults.length }, 'Vector search complete');
    }

    // Merge and rank results
    let finalResults: SearchResultItem[];
    if (vectorResults.length > 0) {
      // Hybrid mode: combine both
      finalResults = this.mergeResults(
        keywordResults,
        vectorResults,
        opts.bm25Weight,
        opts.vectorWeight
      );
    } else {
      // Keyword-only mode
      finalResults = normalizeScores(keywordResults);
    }

    // Take top N results
    finalResults = finalResults.slice(0, limit);

    // Cache results
    if (opts.useCache) {
      this.cache.set({ ...params, limit }, finalResults);
    }

    const duration_ms = Date.now() - startTime;
    logger.debug({ count: finalResults.length, duration_ms }, 'Hybrid search complete');

    return finalResults;
  }

  /**
   * Merge keyword and vector search results
   * 
   * Uses weighted score fusion
   */
  private mergeResults(
    keywordResults: SearchResultItem[],
    vectorResults: SearchResultItem[],
    bm25Weight: number,
    vectorWeight: number
  ): SearchResultItem[] {
    // Normalize scores in both result sets
    const normalizedKeyword = normalizeScores(keywordResults);
    const normalizedVector = normalizeScores(vectorResults);

    // Create a map of combined scores
    const scoreMap = new Map<string, { item: SearchResultItem; score: number }>();

    // Add keyword results
    for (const item of normalizedKeyword) {
      scoreMap.set(item.id, {
        item: { ...item, mode: 'hybrid' },
        score: item.score * bm25Weight,
      });
    }

    // Merge vector results
    for (const item of normalizedVector) {
      const existing = scoreMap.get(item.id);
      if (existing) {
        // Combine scores
        existing.score += item.score * vectorWeight;
      } else {
        // Add new result
        scoreMap.set(item.id, {
          item: { ...item, mode: 'hybrid' },
          score: item.score * vectorWeight,
        });
      }
    }

    // Convert map to array and sort by combined score
    const merged = Array.from(scoreMap.values())
      .map(({ item, score }) => ({ ...item, score }))
      .sort((a, b) => b.score - a.score);

    return merged;
  }

  /**
   * Clear search cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; maxSize: number } {
    return this.cache.getStats();
  }

  /**
   * Get embedding statistics
   */
  getEmbeddingStats(): { total: number; byModel: Record<string, number> } {
    return this.embeddingEngine.getStats();
  }
}
