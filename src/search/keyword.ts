/**
 * Keyword Search Engine
 * 
 * BM25-based full-text search using SQLite FTS5
 */

import type Database from 'better-sqlite3';
import type { ItemType, SearchResultItem } from '../models/arsenal.js';
import { logger } from '../utils/logger.js';

/**
 * Keyword search result (internal)
 */
interface KeywordResult {
  id: string;
  type: ItemType;
  title: string;
  tags: string;
  modified: number;
  snippet: string;
  score: number;
}

/**
 * Keyword search parameters
 */
export interface KeywordSearchParams {
  q: string;
  type?: ItemType[];
  tags?: string[];
  limit: number;
}

/**
 * Perform keyword search using FTS5
 */
export function keywordSearch(
  db: Database.Database,
  params: KeywordSearchParams
): SearchResultItem[] {
  const { q, type, tags, limit } = params;
  
  logger.debug({ q, type, tags, limit }, 'Performing keyword search');

  // Build the SQL query
  let sql = `
    SELECT 
      items.id,
      items.type,
      items.title,
      items.tags,
      items.modified,
      snippet(items_fts, 3, '<mark>', '</mark>', '...', 32) as snippet,
      bm25(items_fts) as score
    FROM items_fts
    JOIN items ON items.rowid = items_fts.rowid
    WHERE items_fts MATCH ?
  `;

  const sqlParams: (string | number)[] = [q];

  // Add type filter
  if (type && type.length > 0) {
    const placeholders = type.map(() => '?').join(',');
    sql += ` AND items.type IN (${placeholders})`;
    sqlParams.push(...type);
  }

  // Add tag filter
  if (tags && tags.length > 0) {
    // Tags are stored as JSON array, need to check if any match
    const tagConditions = tags.map(() => 'items.tags LIKE ?').join(' OR ');
    sql += ` AND (${tagConditions})`;
    for (const tag of tags) {
      sqlParams.push(`%"${tag}"%`);
    }
  }

  // Order by BM25 score (lower is better in FTS5)
  sql += ' ORDER BY bm25(items_fts) LIMIT ?';
  sqlParams.push(limit);

  const stmt = db.prepare(sql);
  const rows = stmt.all(...sqlParams) as KeywordResult[];

  logger.debug({ count: rows.length }, 'Keyword search complete');

  // Convert to SearchResultItem format
  return rows.map((row) => normalizeResult(row, 'keyword-only'));
}

/**
 * Normalize score from BM25 (lower is better) to 0-1 range (higher is better)
 */
function normalizeBM25Score(bm25Score: number, minScore: number, maxScore: number): number {
  if (minScore === maxScore) {
    return 0.5;
  }
  
  // Invert and normalize: BM25 scores are negative, lower (more negative) is better
  const normalized = (maxScore - bm25Score) / (maxScore - minScore);
  return Math.max(0, Math.min(1, normalized));
}

/**
 * Normalize keyword result to SearchResultItem
 */
function normalizeResult(
  row: KeywordResult,
  mode: 'keyword-only' | 'hybrid'
): SearchResultItem {
  const tags = row.tags ? JSON.parse(row.tags) as string[] : [];
  
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    tags,
    modified: new Date(row.modified).toISOString(),
    snippet: cleanSnippet(row.snippet),
    score: Math.abs(row.score), // Use absolute value for now, will normalize in hybrid
    mode,
  };
}

/**
 * Clean snippet by removing FTS5 markers if present
 */
function cleanSnippet(snippet: string): string {
  if (!snippet) {
    return '';
  }
  
  // Remove FTS5 highlight markers for plain text snippet
  return snippet
    .replace(/<mark>/g, '')
    .replace(/<\/mark>/g, '')
    .trim();
}

/**
 * Normalize scores in result set to 0-1 range
 */
export function normalizeScores(results: SearchResultItem[]): SearchResultItem[] {
  if (results.length === 0) {
    return results;
  }

  const scores = results.map((r) => r.score);
  const minScore = Math.min(...scores);
  const maxScore = Math.max(...scores);

  return results.map((r) => ({
    ...r,
    score: normalizeBM25Score(r.score, minScore, maxScore),
  }));
}
