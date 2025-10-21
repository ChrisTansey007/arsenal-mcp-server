/**
 * Search Cache Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { SearchCache } from './cache.js';
import type { SearchResultItem } from '../models/arsenal.js';

describe('SearchCache', () => {
  let cache: SearchCache;

  beforeEach(() => {
    cache = new SearchCache(10);
  });

  const mockResults: SearchResultItem[] = [
    {
      id: 'test.1',
      type: 'prompt',
      title: 'Test Item 1',
      tags: ['test'],
      modified: new Date().toISOString(),
      snippet: 'Test snippet',
      score: 0.9,
      mode: 'hybrid',
    },
  ];

  it('should store and retrieve cached results', () => {
    const params = { q: 'test query', limit: 10 };
    
    cache.set(params, mockResults);
    const retrieved = cache.get(params);

    expect(retrieved).toEqual(mockResults);
  });

  it('should return undefined for cache miss', () => {
    const params = { q: 'nonexistent query', limit: 10 };
    const retrieved = cache.get(params);

    expect(retrieved).toBeUndefined();
  });

  it('should handle different query parameters', () => {
    const params1 = { q: 'query1', limit: 10 };
    const params2 = { q: 'query2', limit: 10 };

    cache.set(params1, mockResults);
    cache.set(params2, []);

    expect(cache.get(params1)).toEqual(mockResults);
    expect(cache.get(params2)).toEqual([]);
  });

  it('should handle type filters in cache key', () => {
    const params1 = { q: 'test', type: ['prompt'], limit: 10 };
    const params2 = { q: 'test', type: ['rule'], limit: 10 };

    cache.set(params1, mockResults);
    cache.set(params2, []);

    expect(cache.get(params1)).toEqual(mockResults);
    expect(cache.get(params2)).toEqual([]);
  });

  it('should handle tag filters in cache key', () => {
    const params1 = { q: 'test', tags: ['tag1'], limit: 10 };
    const params2 = { q: 'test', tags: ['tag2'], limit: 10 };

    cache.set(params1, mockResults);
    cache.set(params2, []);

    expect(cache.get(params1)).toEqual(mockResults);
    expect(cache.get(params2)).toEqual([]);
  });

  it('should normalize array order in cache key', () => {
    const params1 = { q: 'test', type: ['prompt', 'rule'], limit: 10 };
    const params2 = { q: 'test', type: ['rule', 'prompt'], limit: 10 };

    cache.set(params1, mockResults);

    // Should hit cache even with different order
    expect(cache.get(params2)).toEqual(mockResults);
  });

  it('should check if key exists', () => {
    const params = { q: 'test', limit: 10 };

    expect(cache.has(params)).toBe(false);
    
    cache.set(params, mockResults);
    
    expect(cache.has(params)).toBe(true);
  });

  it('should clear all cached results', () => {
    const params1 = { q: 'query1', limit: 10 };
    const params2 = { q: 'query2', limit: 10 };

    cache.set(params1, mockResults);
    cache.set(params2, mockResults);

    cache.clear();

    expect(cache.get(params1)).toBeUndefined();
    expect(cache.get(params2)).toBeUndefined();
  });

  it('should return cache statistics', () => {
    const stats = cache.getStats();

    expect(stats).toHaveProperty('size');
    expect(stats).toHaveProperty('maxSize');
    expect(stats.maxSize).toBe(10);
  });

  it('should respect max size limit', () => {
    const smallCache = new SearchCache(2);

    smallCache.set({ q: 'query1', limit: 10 }, mockResults);
    smallCache.set({ q: 'query2', limit: 10 }, mockResults);
    smallCache.set({ q: 'query3', limit: 10 }, mockResults);

    const stats = smallCache.getStats();
    expect(stats.size).toBeLessThanOrEqual(2);
  });
});
