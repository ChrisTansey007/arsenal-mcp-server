/**
 * Keyword Search Tests
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unlinkSync } from 'node:fs';
import { initializeSchema } from '../index/schema.js';
import { keywordSearch, normalizeScores } from './keyword.js';
import type { ItemType } from '../models/arsenal.js';

describe('Keyword Search', () => {
  let db: Database.Database;
  let dbPath: string;

  beforeEach(() => {
    dbPath = join(tmpdir(), `test-search-${Date.now()}.db`);
    db = new Database(dbPath);
    initializeSchema(db);

    // Insert test data
    const stmt = db.prepare(`
      INSERT INTO items (id, type, title, tags, modified, file_path, body, metadata)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const items = [
      {
        id: 'prm.changelog',
        type: 'prompt' as ItemType,
        title: 'Tight PR Changelog',
        tags: JSON.stringify(['pr', 'changelog', 'style']),
        modified: Date.now(),
        file_path: '/test/prm.changelog.md',
        body: 'Write a crisp, 5-8 line changelog for the PR. Focus on impact.',
        metadata: '{}',
      },
      {
        id: 'rule.dev-style',
        type: 'rule' as ItemType,
        title: 'Development Style Guide',
        tags: JSON.stringify(['style', 'code']),
        modified: Date.now(),
        file_path: '/test/rule.dev-style.md',
        body: 'Use TypeScript strict mode. No implicit anys. Keep handlers pure.',
        metadata: '{}',
      },
      {
        id: 'mem.project',
        type: 'memory' as ItemType,
        title: 'Project Overview',
        tags: JSON.stringify(['project', 'context']),
        modified: Date.now(),
        file_path: '/test/mem.project.md',
        body: 'This memory provides context about the Arsenal MCP Server project.',
        metadata: '{}',
      },
    ];

    for (const item of items) {
      stmt.run(
        item.id,
        item.type,
        item.title,
        item.tags,
        item.modified,
        item.file_path,
        item.body,
        item.metadata
      );
    }
  });

  afterEach(() => {
    db.close();
    try {
      unlinkSync(dbPath);
    } catch {
      // Ignore errors
    }
  });

  it('should find items by keyword', () => {
    const results = keywordSearch(db, {
      q: 'changelog',
      limit: 10,
    });

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].id).toBe('prm.changelog');
    expect(results[0].mode).toBe('keyword-only');
  });

  it('should filter by type', () => {
    const results = keywordSearch(db, {
      q: 'style',
      type: ['rule'],
      limit: 10,
    });

    expect(results.length).toBe(1);
    expect(results[0].id).toBe('rule.dev-style');
    expect(results[0].type).toBe('rule');
  });

  it('should filter by tags', () => {
    const results = keywordSearch(db, {
      q: 'project OR changelog',
      tags: ['pr'],
      limit: 10,
    });

    expect(results.length).toBeGreaterThan(0);
    expect(results.every((r) => r.tags.includes('pr'))).toBe(true);
  });

  it('should respect limit', () => {
    const results = keywordSearch(db, {
      q: 'the',
      limit: 2,
    });

    expect(results.length).toBeLessThanOrEqual(2);
  });

  it('should return empty array for no matches', () => {
    const results = keywordSearch(db, {
      q: 'nonexistent-query-xyz',
      limit: 10,
    });

    expect(results).toEqual([]);
  });

  it('should normalize scores to 0-1 range', () => {
    const results = keywordSearch(db, {
      q: 'style',
      limit: 10,
    });

    const normalized = normalizeScores(results);

    expect(normalized.length).toBe(results.length);
    for (const result of normalized) {
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(1);
    }
  });

  it('should include snippet in results', () => {
    const results = keywordSearch(db, {
      q: 'changelog',
      limit: 10,
    });

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].snippet).toBeDefined();
    expect(typeof results[0].snippet).toBe('string');
  });

  it('should parse tags from JSON', () => {
    const results = keywordSearch(db, {
      q: 'changelog',
      limit: 10,
    });

    expect(results.length).toBeGreaterThan(0);
    expect(Array.isArray(results[0].tags)).toBe(true);
    expect(results[0].tags).toContain('pr');
  });
});
