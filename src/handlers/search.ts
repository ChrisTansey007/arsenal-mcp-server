/**
 * Search Tool Handler
 * 
 * Implements arsenal.search MCP tool
 */

import type { HybridSearchEngine } from '../search/search.js';
import type { ItemType } from '../models/arsenal.js';
import { logger } from '../utils/logger.js';

/**
 * Handle arsenal.search tool call
 */
export async function handleSearch(
  searchEngine: HybridSearchEngine,
  args: unknown
): Promise<{ content: Array<{ type: string; text: string }> }> {
  // Validate arguments
  const params = args as Record<string, unknown>;
  
  if (!params.q || typeof params.q !== 'string') {
    throw new Error('Invalid params: "q" (string) is required');
  }
  
  const q = params.q;
  const type = Array.isArray(params.type) ? (params.type as ItemType[]) : undefined;
  const tags = Array.isArray(params.tags) ? (params.tags as string[]) : undefined;
  const limit = typeof params.limit === 'number' ? params.limit : 10;
  
  logger.debug({ q, type, tags, limit }, 'Handling arsenal.search');
  
  // Perform search
  const results = await searchEngine.search({ q, type, tags, limit });
  
  // Format results as JSON
  const resultText = JSON.stringify(
    {
      items: results.map((r) => ({
        id: r.id,
        type: r.type,
        title: r.title,
        tags: r.tags,
        modified: r.modified,
        snippet: r.snippet,
        score: r.score,
        mode: r.mode,
      })),
    },
    null,
    2
  );
  
  return {
    content: [
      {
        type: 'text',
        text: resultText,
      },
    ],
  };
}
