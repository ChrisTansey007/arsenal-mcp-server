/**
 * Integration Tests
 * 
 * End-to-end tests for the Arsenal MCP Server
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import Database from 'better-sqlite3';
import { IndexBuilder } from '../src/index/builder.js';
import { HybridSearchEngine, EmbeddingEngine } from '../src/search/search.js';
import { CompositionEngine } from '../src/compose/compose.js';

describe('Integration Tests', () => {
  const testDir = join(tmpdir(), `arsenal-integration-${Date.now()}`);
  const dbPath = join(testDir, 'test.db');
  let db: Database.Database;
  let indexBuilder: IndexBuilder;
  let searchEngine: HybridSearchEngine;
  let compositionEngine: CompositionEngine;

  beforeAll(async () => {
    // Create test directory and fixtures
    await mkdir(testDir, { recursive: true });

    // Create test Arsenal files
    await writeFile(
      join(testDir, 'mem.overview.md'),
      `---
id: mem.overview
type: memory
title: Project Overview
tags: [project, context]
---
This is the Arsenal MCP Server project.
`,
      'utf-8'
    );

    await writeFile(
      join(testDir, 'rule.style.md'),
      `---
id: rule.style
type: rule
title: Style Guide
tags: [style, code]
---
Use TypeScript strict mode.
`,
      'utf-8'
    );

    await writeFile(
      join(testDir, 'prm.changelog.md'),
      `---
id: prm.changelog
type: prompt
title: Changelog Prompt
tags: [pr, changelog]
vars:
  - name: repo
    required: true
  - name: ticket
    required: false
    default: ""
merge:
  - rule.style
  - mem.overview
---
Write a changelog for \${repo}. Ticket: \${ticket}
`,
      'utf-8'
    );

    // Initialize components
    indexBuilder = new IndexBuilder(dbPath, testDir, []);
    await indexBuilder.fullRebuild();

    db = indexBuilder.getDatabase();
    const embeddingEngine = new EmbeddingEngine(db, { provider: 'none' });
    searchEngine = new HybridSearchEngine(db, embeddingEngine);
    compositionEngine = new CompositionEngine(indexBuilder);
  });

  afterAll(async () => {
    indexBuilder.close();
    await rm(testDir, { recursive: true, force: true });
  });

  describe('Search Integration', () => {
    it('should search and find items', async () => {
      const results = await searchEngine.search({
        q: 'changelog',
        limit: 10,
      });

      expect(results.length).toBeGreaterThan(0);
      const changelogItem = results.find((r) => r.id === 'prm.changelog');
      expect(changelogItem).toBeDefined();
      expect(changelogItem?.title).toBe('Changelog Prompt');
    });

    it('should filter by type', async () => {
      const results = await searchEngine.search({
        q: 'project',
        type: ['memory'],
        limit: 10,
      });

      expect(results.every((r) => r.type === 'memory')).toBe(true);
    });
  });

  describe('Composition Integration', () => {
    it('should compose items with dependency resolution', async () => {
      const result = await compositionEngine.compose({
        ids: ['prm.changelog'],
        vars: { repo: 'test-repo', ticket: 'TKT-123' },
      });

      expect(result.body).toContain('Arsenal MCP Server');
      expect(result.body).toContain('TypeScript strict mode');
      expect(result.body).toContain('changelog for test-repo');
      expect(result.body).toContain('Ticket: TKT-123');
      expect(result.meta.idsResolved).toEqual(['mem.overview', 'rule.style', 'prm.changelog']);
    });

    it('should substitute variables', async () => {
      const result = await compositionEngine.compose({
        ids: ['prm.changelog'],
        vars: { repo: 'payments', ticket: 'PLT-456' },
      });

      expect(result.body).toContain('payments');
      expect(result.body).toContain('PLT-456');
      expect(result.meta.varsApplied).toEqual({ repo: 'payments', ticket: 'PLT-456' });
    });

    it('should handle token limits', async () => {
      const result = await compositionEngine.compose({
        ids: ['prm.changelog'],
        vars: { repo: 'test', ticket: '' },
        maxTokens: 10,
      });

      expect(result.meta.truncated).toBe(true);
      expect(result.body.length).toBeLessThan(100);
    });
  });

  describe('Get Integration', () => {
    it('should retrieve item by ID', () => {
      const item = indexBuilder.getItem('prm.changelog');

      expect(item).toBeDefined();
      expect(item?.id).toBe('prm.changelog');
      expect(item?.type).toBe('prompt');
      expect(item?.title).toBe('Changelog Prompt');
    });

    it('should return null for non-existent item', () => {
      const item = indexBuilder.getItem('nonexistent');
      expect(item).toBeNull();
    });
  });

  describe('Index Rebuild Integration', () => {
    it('should rebuild index', async () => {
      const result = await indexBuilder.fullRebuild();

      expect(result.indexed).toBeGreaterThan(0);
      expect(result.errors).toBe(0);
      expect(result.duration_ms).toBeGreaterThan(0);
    });
  });
});
