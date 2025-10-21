/**
 * Search Result Cache
 * 
 * LRU cache for search results to improve performance
 */

import { LRUCache } from 'lru-cache';
import type { SearchResultItem } from '../models/arsenal.js';
import { logger } from '../utils/logger.js';

/**
 * Cache key for search queries
 */
interface CacheKey {
  q: string;
  type?: string[];
  tags?: string[];
  limit: number;
}

/**
 * Search result cache using LRU strategy
 */
export class SearchCache {
  private cache: LRUCache<string, SearchResultItem[]>;

  constructor(maxSize = 100) {
    this.cache = new LRUCache<string, SearchResultItem[]>({
      max: maxSize,
      ttl: 1000 * 60 * 5, // 5 minutes TTL
      updateAgeOnGet: true,
    });
    
    logger.debug({ maxSize }, 'Search cache initialized');
  }

  /**
   * Generate cache key from search parameters
   */
  private getCacheKey(params: CacheKey): string {
    const parts = [
      `q:${params.q}`,
      params.type ? `type:${params.type.sort().join(',')}` : '',
      params.tags ? `tags:${params.tags.sort().join(',')}` : '',
      `limit:${params.limit}`,
    ];
    
    return parts.filter(Boolean).join('|');
  }

  /**
   * Get cached search results
   */
  get(params: CacheKey): SearchResultItem[] | undefined {
    const key = this.getCacheKey(params);
    const result = this.cache.get(key);
    
    if (result) {
      logger.debug({ key }, 'Cache hit');
    } else {
      logger.debug({ key }, 'Cache miss');
    }
    
    return result;
  }

  /**
   * Store search results in cache
   */
  set(params: CacheKey, results: SearchResultItem[]): void {
    const key = this.getCacheKey(params);
    this.cache.set(key, results);
    logger.debug({ key, resultCount: results.length }, 'Cache set');
  }

  /**
   * Check if results are cached
   */
  has(params: CacheKey): boolean {
    const key = this.getCacheKey(params);
    return this.cache.has(key);
  }

  /**
   * Clear all cached results
   */
  clear(): void {
    this.cache.clear();
    logger.debug('Cache cleared');
  }

  /**
   * Get cache statistics
   */
  getStats(): { size: number; maxSize: number; hitRate?: number } {
    return {
      size: this.cache.size,
      maxSize: this.cache.max,
    };
  }
}
