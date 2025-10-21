/**
 * Get Tool Handler
 * 
 * Implements arsenal.get MCP tool
 */

import type { IndexBuilder } from '../index/index.js';
import { NotFoundError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

/**
 * Handle arsenal.get tool call
 */
export async function handleGet(
  indexBuilder: IndexBuilder,
  args: unknown
): Promise<{ content: Array<{ type: string; text: string }> }> {
  // Validate arguments
  const params = args as Record<string, unknown>;
  
  if (!params.id || typeof params.id !== 'string') {
    throw new Error('Invalid params: "id" (string) is required');
  }
  
  const id = params.id;
  
  logger.debug({ id }, 'Handling arsenal.get');
  
  // Get item
  const item = indexBuilder.getItem(id);
  
  if (!item) {
    throw new NotFoundError(id, 'item');
  }
  
  // Extract metadata
  const metadata: Record<string, unknown> = {
    version: item.version,
  };
  
  if ('role' in item) metadata.role = item.role;
  if ('vars' in item) metadata.vars = item.vars;
  if ('merge' in item) metadata.merge = item.merge;
  if ('modelHints' in item) metadata.modelHints = item.modelHints;
  if ('dangerous' in item) metadata.dangerous = item.dangerous;
  if ('interpreter' in item) metadata.interpreter = item.interpreter;
  
  // Format result
  const resultText = JSON.stringify(
    {
      id: item.id,
      type: item.type,
      title: item.title,
      tags: item.tags,
      modified: item.modified.toISOString(),
      body: item.body,
      metadata,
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
