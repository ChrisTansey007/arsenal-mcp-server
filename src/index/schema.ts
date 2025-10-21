/**
 * SQLite Index Schema
 * 
 * Database schema for Arsenal content index with FTS5 and vector support
 */

import Database from 'better-sqlite3';
import { logger } from '../utils/logger.js';

/**
 * Initialize SQLite database with required schema
 */
export function initializeSchema(db: Database.Database): void {
  logger.info('Initializing database schema');

  // Create main items table
  db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      tags TEXT NOT NULL,
      modified INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      body TEXT NOT NULL,
      metadata TEXT
    );
  `);

  // Create indexes for efficient filtering
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_items_type ON items(type);
    CREATE INDEX IF NOT EXISTS idx_items_modified ON items(modified);
  `);

  // Create FTS5 virtual table for full-text search
  db.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS items_fts USING fts5(
      id,
      title,
      tags,
      body,
      content='items',
      content_rowid='rowid'
    );
  `);

  // Create triggers to keep FTS5 in sync with items table
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS items_ai AFTER INSERT ON items BEGIN
      INSERT INTO items_fts(rowid, id, title, tags, body)
      VALUES (new.rowid, new.id, new.title, new.tags, new.body);
    END;
  `);

  db.exec(`
    CREATE TRIGGER IF NOT EXISTS items_ad AFTER DELETE ON items BEGIN
      DELETE FROM items_fts WHERE rowid = old.rowid;
    END;
  `);

  db.exec(`
    CREATE TRIGGER IF NOT EXISTS items_au AFTER UPDATE ON items BEGIN
      UPDATE items_fts 
      SET id = new.id, title = new.title, tags = new.tags, body = new.body
      WHERE rowid = new.rowid;
    END;
  `);

  // Create embeddings table for vector search
  db.exec(`
    CREATE TABLE IF NOT EXISTS embeddings (
      id TEXT PRIMARY KEY,
      embedding BLOB,
      model TEXT NOT NULL,
      FOREIGN KEY (id) REFERENCES items(id) ON DELETE CASCADE
    );
  `);

  // Create metadata table for index state
  db.exec(`
    CREATE TABLE IF NOT EXISTS index_metadata (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  logger.info('Database schema initialized');
}

/**
 * Get index metadata value
 */
export function getMetadata(db: Database.Database, key: string): string | null {
  const stmt = db.prepare('SELECT value FROM index_metadata WHERE key = ?');
  const row = stmt.get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

/**
 * Set index metadata value
 */
export function setMetadata(db: Database.Database, key: string, value: string): void {
  const stmt = db.prepare(
    'INSERT OR REPLACE INTO index_metadata (key, value) VALUES (?, ?)'
  );
  stmt.run(key, value);
}

/**
 * Pre-warm FTS index by running a dummy query
 */
export function prewarmIndex(db: Database.Database): void {
  logger.debug('Pre-warming FTS index');
  
  try {
    db.prepare('SELECT COUNT(*) FROM items_fts').get();
    logger.debug('FTS index pre-warmed');
  } catch (error) {
    logger.warn({ error: String(error) }, 'Failed to pre-warm FTS index');
  }
}

/**
 * Get database statistics
 */
export interface DatabaseStats {
  totalItems: number;
  itemsByType: Record<string, number>;
  totalEmbeddings: number;
  databaseSize: number;
}

export function getDatabaseStats(db: Database.Database): DatabaseStats {
  const totalItems = (db.prepare('SELECT COUNT(*) as count FROM items').get() as { count: number }).count;
  
  const itemsByTypeRows = db.prepare(
    'SELECT type, COUNT(*) as count FROM items GROUP BY type'
  ).all() as Array<{ type: string; count: number }>;
  
  const itemsByType: Record<string, number> = {};
  for (const row of itemsByTypeRows) {
    itemsByType[row.type] = row.count;
  }
  
  const totalEmbeddings = (
    db.prepare('SELECT COUNT(*) as count FROM embeddings').get() as { count: number }
  ).count;
  
  // Get database file size (approximate)
  const databaseSize = db.prepare('SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size()').get() as { size: number };

  return {
    totalItems,
    itemsByType,
    totalEmbeddings,
    databaseSize: databaseSize.size,
  };
}
