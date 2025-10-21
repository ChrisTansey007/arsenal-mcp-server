/**
 * Index Rebuild Tool Handler
 * 
 * Implements arsenal.index.rebuild MCP tool
 */

import type { IndexBuilder } from '../index/index.js';
import { IndexBusyError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

/**
 * Handle arsenal.index.rebuild tool call
 */
export async function handleIndexRebuild(
  indexBuilder: IndexBuilder,
  args: unknown
): Promise<{ content: Array<{ type: string; text: string }> }> {
  // Validate arguments
  const params = (args as Record<string, unknown>) || {};
  
  const full = typeof params.full === 'boolean' ? params.full : false;
  
  logger.debug({ full }, 'Handling arsenal.index.rebuild');
  
  // Check if rebuild already in progress
  if (indexBuilder.isCurrentlyRebuilding()) {
    throw new IndexBusyError();
  }
  
  // Start rebuild (async)
  const rebuildPromise = indexBuilder.fullRebuild();
  
  // Return immediately with "started" status
  const resultText = JSON.stringify(
    {
      status: 'started',
      full,
    },
    null,
    2
  );
  
  // Wait for rebuild to complete in background
  rebuildPromise
    .then((stats) => {
      logger.info({ stats }, 'Index rebuild completed');
    })
    .catch((error: Error) => {
      logger.error({ error: String(error) }, 'Index rebuild failed');
    });
  
  return {
    content: [
      {
        type: 'text',
        text: resultText,
      },
    ],
  };
}
