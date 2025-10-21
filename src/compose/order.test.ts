/**
 * Type Ordering Tests
 */

import { describe, it, expect } from 'vitest';
import { sortByType, deduplicateById, orderItems } from './order.js';
import type { AnyArsenalItem } from '../models/arsenal.js';

describe('Type Ordering', () => {
  const createItem = (id: string, type: AnyArsenalItem['type'], path: string): AnyArsenalItem => ({
    id,
    type,
    title: `${type} ${id}`,
    tags: [],
    modified: new Date(),
    filePath: path,
    body: 'body',
  });

  describe('sortByType', () => {
    it('should sort by type precedence', () => {
      const items: AnyArsenalItem[] = [
        createItem('1', 'script', '/test/1.sh'),
        createItem('2', 'memory', '/test/2.md'),
        createItem('3', 'workflow', '/test/3.md'),
        createItem('4', 'prompt', '/test/4.md'),
        createItem('5', 'rule', '/test/5.md'),
      ];

      const sorted = sortByType(items);

      expect(sorted.map((i) => i.type)).toEqual([
        'memory',
        'rule',
        'prompt',
        'workflow',
        'script',
      ]);
    });

    it('should sort by path within same type', () => {
      const items: AnyArsenalItem[] = [
        createItem('1', 'memory', '/test/z.md'),
        createItem('2', 'memory', '/test/a.md'),
        createItem('3', 'memory', '/test/m.md'),
      ];

      const sorted = sortByType(items);

      expect(sorted.map((i) => i.filePath)).toEqual([
        '/test/a.md',
        '/test/m.md',
        '/test/z.md',
      ]);
    });

    it('should not mutate original array', () => {
      const items: AnyArsenalItem[] = [
        createItem('1', 'script', '/test/1.sh'),
        createItem('2', 'memory', '/test/2.md'),
      ];

      const original = [...items];
      sortByType(items);

      expect(items).toEqual(original);
    });
  });

  describe('deduplicateById', () => {
    it('should keep first occurrence of duplicate IDs', () => {
      const items: AnyArsenalItem[] = [
        createItem('dup', 'memory', '/test/1.md'),
        createItem('dup', 'memory', '/test/2.md'),
        createItem('unique', 'rule', '/test/3.md'),
      ];

      const deduped = deduplicateById(items);

      expect(deduped).toHaveLength(2);
      expect(deduped[0].filePath).toBe('/test/1.md');
      expect(deduped[1].id).toBe('unique');
    });

    it('should handle empty array', () => {
      const deduped = deduplicateById([]);
      expect(deduped).toEqual([]);
    });

    it('should handle array with no duplicates', () => {
      const items: AnyArsenalItem[] = [
        createItem('1', 'memory', '/test/1.md'),
        createItem('2', 'rule', '/test/2.md'),
      ];

      const deduped = deduplicateById(items);
      expect(deduped).toEqual(items);
    });
  });

  describe('orderItems', () => {
    it('should sort and deduplicate', () => {
      const items: AnyArsenalItem[] = [
        createItem('dup', 'script', '/test/1.sh'),
        createItem('dup', 'script', '/test/2.sh'),
        createItem('unique', 'memory', '/test/3.md'),
      ];

      const ordered = orderItems(items);

      expect(ordered).toHaveLength(2);
      expect(ordered[0].type).toBe('memory');
      expect(ordered[1].type).toBe('script');
      expect(ordered[1].filePath).toBe('/test/1.sh');
    });
  });
});
