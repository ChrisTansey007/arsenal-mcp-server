/**
 * Index Builder
 * 
 * Manages indexing of Arsenal content files into SQLite
 */

import Database from 'better-sqlite3';
import { readdir, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { parseFrontMatter, parseFrontMatterBatch } from '../utils/frontmatter.js';
import { logger } from '../utils/logger.js';
import { initializeSchema, setMetadata } from './schema.js';
import type { AnyArsenalItem, ItemType } from '../models/arsenal.js';

/**
 * Database row type
 */
interface DatabaseRow {
  id: string;
  type: ItemType;
  title: string;
  tags: string;
  modified: number;
  file_path: string;
  body: string;
  metadata: string;
}

/**
 * Index build result
 */
export interface IndexBuildResult {
  indexed: number;
  errors: number;
  duration_ms: number;
}

/**
 * Index Builder class
 */
export class IndexBuilder {
  private db: Database.Database;
  private arsenalsDir: string;
  private ignorePatterns: string[];
  private isRebuilding = false;

  constructor(dbPath: string, arsenalsDir: string, ignorePatterns: string[] = []) {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('synchronous = NORMAL');
    this.arsenalsDir = arsenalsDir;
    this.ignorePatterns = ignorePatterns;

    // Initialize schema
    initializeSchema(this.db);
  }

  /**
   * Full rebuild of the index
   */
  async fullRebuild(): Promise<IndexBuildResult> {
    if (this.isRebuilding) {
      throw new Error('Index rebuild already in progress');
    }

    this.isRebuilding = true;
    const startTime = Date.now();
    logger.info('Starting full index rebuild');

    try {
      // Clear existing index
      this.db.exec('DELETE FROM items');
      this.db.exec('DELETE FROM embeddings');

      // Scan all files
      const files = await this.scanDirectory(this.arsenalsDir);
      logger.info({ fileCount: files.length }, 'Files discovered');

      // Parse all files
      const { results, errors } = await parseFrontMatterBatch(files);
      logger.info({ parsed: results.length, errors: errors.length }, 'Files parsed');

      // Insert into database
      const inserted = this.insertItems(results.map((r) => ({
        ...r.frontMatter,
        filePath: r.filePath,
        body: r.body,
        modified: new Date(),
      })));

      // Update metadata
      setMetadata(this.db, 'last_rebuild', new Date().toISOString());
      setMetadata(this.db, 'version', '1');

      const duration_ms = Date.now() - startTime;
      logger.info({ indexed: inserted, errors: errors.length, duration_ms }, 'Full rebuild complete');

      return {
        indexed: inserted,
        errors: errors.length,
        duration_ms,
      };
    } finally {
      this.isRebuilding = false;
    }
  }

  /**
   * Incremental update - add or update a single file
   */
  async updateFile(filePath: string): Promise<void> {
    logger.debug({ filePath }, 'Updating file in index');

    try {
      const parsed = await parseFrontMatter(filePath);
      const fileStats = await stat(filePath);

      const item: Partial<AnyArsenalItem> = {
        ...parsed.frontMatter,
        filePath,
        body: parsed.body,
        modified: fileStats.mtime,
      };

      this.upsertItem(item);
      logger.debug({ id: parsed.frontMatter.id }, 'File updated in index');
    } catch (error) {
      logger.error({ filePath, error: String(error) }, 'Failed to update file in index');
      throw error;
    }
  }

  /**
   * Remove a file from the index
   */
  deleteFile(filePath: string): void {
    logger.debug({ filePath }, 'Deleting file from index');

    const stmt = this.db.prepare('DELETE FROM items WHERE file_path = ?');
    const result = stmt.run(filePath);

    logger.debug({ filePath, deleted: result.changes }, 'File deleted from index');
  }

  /**
   * Get item by ID
   */
  getItem(id: string): AnyArsenalItem | null {
    const stmt = this.db.prepare('SELECT * FROM items WHERE id = ?');
    const row = stmt.get(id) as DatabaseRow | undefined;

    if (!row) {
      return null;
    }

    return this.rowToItem(row);
  }

  /**
   * Close the database
   */
  close(): void {
    this.db.close();
  }

  /**
   * Get the database instance (for search operations)
   */
  getDatabase(): Database.Database {
    return this.db;
  }

  /**
   * Check if currently rebuilding
   */
  isCurrentlyRebuilding(): boolean {
    return this.isRebuilding;
  }

  /**
   * Scan directory recursively for Arsenal files
   */
  private async scanDirectory(dir: string): Promise<string[]> {
    const files: string[] = [];

    try {
      const entries = await readdir(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = join(dir, entry.name);
        const relativePath = relative(this.arsenalsDir, fullPath);

        // Check ignore patterns
        if (this.shouldIgnore(relativePath)) {
          continue;
        }

        if (entry.isDirectory()) {
          const subFiles = await this.scanDirectory(fullPath);
          files.push(...subFiles);
        } else if (entry.isFile()) {
          // Only process .md and .sh files
          if (entry.name.endsWith('.md') || entry.name.endsWith('.sh')) {
            files.push(fullPath);
          }
        }
      }
    } catch (error) {
      logger.warn({ dir, error: String(error) }, 'Failed to scan directory');
    }

    return files;
  }

  /**
   * Check if path should be ignored
   */
  private shouldIgnore(relativePath: string): boolean {
    // Simple glob-like matching (basic implementation)
    for (const pattern of this.ignorePatterns) {
      if (pattern.includes('**')) {
        const regex = new RegExp(pattern.replace(/\*\*/g, '.*').replace(/\*/g, '[^/]*'));
        if (regex.test(relativePath)) {
          return true;
        }
      } else if (relativePath.includes(pattern.replace(/\*/g, ''))) {
        return true;
      }
    }
    return false;
  }

  /**
   * Insert multiple items into database
   */
  private insertItems(items: Partial<AnyArsenalItem>[]): number {
    const stmt = this.db.prepare(`
      INSERT INTO items (id, type, title, tags, modified, file_path, body, metadata)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const transaction = this.db.transaction((items: Partial<AnyArsenalItem>[]) => {
      for (const item of items) {
        stmt.run(
          item.id,
          item.type,
          item.title,
          JSON.stringify(item.tags || []),
          item.modified ? item.modified.getTime() : Date.now(),
          item.filePath,
          item.body,
          JSON.stringify(this.extractMetadata(item))
        );
      }
    });

    transaction(items);
    return items.length;
  }

  /**
   * Upsert a single item
   */
  private upsertItem(item: Partial<AnyArsenalItem>): void {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO items (id, type, title, tags, modified, file_path, body, metadata)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      item.id,
      item.type,
      item.title,
      JSON.stringify(item.tags || []),
      item.modified ? item.modified.getTime() : Date.now(),
      item.filePath,
      item.body,
      JSON.stringify(this.extractMetadata(item))
    );
  }

  /**
   * Extract metadata from item for storage
   */
  private extractMetadata(item: Partial<AnyArsenalItem>): Record<string, unknown> {
    const metadata: Record<string, unknown> = {};

    if (item.version !== undefined) metadata.version = item.version;
    if ('role' in item) metadata.role = item.role;
    if ('vars' in item) metadata.vars = item.vars;
    if ('merge' in item) metadata.merge = item.merge;
    if ('modelHints' in item) metadata.modelHints = item.modelHints;
    if ('dangerous' in item) metadata.dangerous = item.dangerous;
    if ('interpreter' in item) metadata.interpreter = item.interpreter;

    return metadata;
  }

  /**
   * Convert database row to Arsenal item
   */
  private rowToItem(row: DatabaseRow): AnyArsenalItem {
    const metadata = row.metadata ? JSON.parse(row.metadata) : {};
    const tags = row.tags ? JSON.parse(row.tags) : [];

    const baseItem = {
      id: row.id,
      type: row.type,
      title: row.title,
      tags,
      modified: new Date(row.modified),
      filePath: row.file_path,
      body: row.body,
      version: metadata.version,
    };

    // Add type-specific fields
    const item = { ...baseItem } as Record<string, unknown>;
    if (metadata.role) item.role = metadata.role;
    if (metadata.vars) item.vars = metadata.vars;
    if (metadata.merge) item.merge = metadata.merge;
    if (metadata.modelHints) item.modelHints = metadata.modelHints;
    if (metadata.dangerous !== undefined) item.dangerous = metadata.dangerous;
    if (metadata.interpreter) item.interpreter = metadata.interpreter;

    return item as unknown as AnyArsenalItem;
  }
}
