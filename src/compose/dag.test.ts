/**
 * DAG Resolver Tests
 */

import { describe, it, expect } from 'vitest';
import { resolveDependencies, detectCycles } from './dag.js';
import type { AnyArsenalItem } from '../models/arsenal.js';

describe('DAG Resolver', () => {
  const mockItems: Record<string, AnyArsenalItem> = {
    'mem.overview': {
      id: 'mem.overview',
      type: 'memory',
      title: 'Overview',
      tags: [],
      modified: new Date(),
      filePath: '/test/mem.overview.md',
      body: 'Memory content',
    },
    'rule.style': {
      id: 'rule.style',
      type: 'rule',
      title: 'Style Guide',
      tags: [],
      modified: new Date(),
      filePath: '/test/rule.style.md',
      body: 'Rule content',
    },
    'prm.changelog': {
      id: 'prm.changelog',
      type: 'prompt',
      title: 'Changelog',
      tags: [],
      modified: new Date(),
      filePath: '/test/prm.changelog.md',
      body: 'Prompt content',
      merge: ['rule.style', 'mem.overview'],
    },
  };

  const getItem = (id: string) => mockItems[id] || null;

  describe('resolveDependencies', () => {
    it('should resolve simple dependency chain', () => {
      const resolved = resolveDependencies(['prm.changelog'], getItem);
      
      expect(resolved).toEqual(['mem.overview', 'rule.style', 'prm.changelog']);
    });

    it('should handle items without dependencies', () => {
      const resolved = resolveDependencies(['mem.overview'], getItem);
      
      expect(resolved).toEqual(['mem.overview']);
    });

    it('should handle multiple root items', () => {
      const resolved = resolveDependencies(['mem.overview', 'rule.style'], getItem);
      
      expect(resolved).toEqual(['mem.overview', 'rule.style']);
    });

    it('should deduplicate dependencies', () => {
      const resolved = resolveDependencies(
        ['prm.changelog', 'mem.overview'],
        getItem
      );
      
      // mem.overview should appear only once
      expect(resolved).toEqual(['mem.overview', 'rule.style', 'prm.changelog']);
    });

    it('should detect cycles', () => {
      const cyclicItems: Record<string, AnyArsenalItem> = {
        'a': {
          id: 'a',
          type: 'prompt',
          title: 'A',
          tags: [],
          modified: new Date(),
          filePath: '/test/a.md',
          body: 'A',
          merge: ['b'],
        },
        'b': {
          id: 'b',
          type: 'prompt',
          title: 'B',
          tags: [],
          modified: new Date(),
          filePath: '/test/b.md',
          body: 'B',
          merge: ['a'],
        },
      };

      const getCyclicItem = (id: string) => cyclicItems[id] || null;

      expect(() => resolveDependencies(['a'], getCyclicItem)).toThrow(/Cycle detected/);
    });

    it('should handle missing items gracefully', () => {
      const partialItems: Record<string, AnyArsenalItem> = {
        'prm.test': {
          id: 'prm.test',
          type: 'prompt',
          title: 'Test',
          tags: [],
          modified: new Date(),
          filePath: '/test/test.md',
          body: 'Test',
          merge: ['missing.item'],
        },
      };

      const getPartialItem = (id: string) => partialItems[id] || null;
      const resolved = resolveDependencies(['prm.test'], getPartialItem);
      
      expect(resolved).toEqual(['prm.test']);
    });
  });

  describe('detectCycles', () => {
    it('should detect simple cycle', () => {
      const cyclicItems: Record<string, AnyArsenalItem> = {
        'a': {
          id: 'a',
          type: 'prompt',
          title: 'A',
          tags: [],
          modified: new Date(),
          filePath: '/test/a.md',
          body: 'A',
          merge: ['b'],
        },
        'b': {
          id: 'b',
          type: 'prompt',
          title: 'B',
          tags: [],
          modified: new Date(),
          filePath: '/test/b.md',
          body: 'B',
          merge: ['a'],
        },
      };

      const getCyclicItem = (id: string) => cyclicItems[id] || null;
      const cycles = detectCycles(['a'], getCyclicItem);
      
      expect(cycles.length).toBeGreaterThan(0);
      expect(cycles[0]).toContain('a');
      expect(cycles[0]).toContain('b');
    });

    it('should return empty array for acyclic graph', () => {
      const cycles = detectCycles(['prm.changelog'], getItem);
      
      expect(cycles).toEqual([]);
    });
  });
});
