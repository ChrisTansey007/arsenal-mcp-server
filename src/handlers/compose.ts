/**
 * Compose Tool Handler
 * 
 * Implements arsenal.compose MCP tool
 */

import type { CompositionEngine } from '../compose/compose.js';
import { logger } from '../utils/logger.js';

/**
 * Handle arsenal.compose tool call
 */
export async function handleCompose(
  compositionEngine: CompositionEngine,
  args: unknown
): Promise<{ content: Array<{ type: string; text: string }> }> {
  // Validate arguments
  const params = args as Record<string, unknown>;
  
  if (!Array.isArray(params.ids) || params.ids.length === 0) {
    throw new Error('Invalid params: "ids" (non-empty array of strings) is required');
  }
  
  const ids = params.ids as string[];
  const vars = (params.vars as Record<string, string>) || {};
  const maxTokens = typeof params.maxTokens === 'number' ? params.maxTokens : undefined;
  const summarize = typeof params.summarize === 'boolean' ? params.summarize : false;
  
  logger.debug({ ids, varsCount: Object.keys(vars).length, maxTokens, summarize }, 'Handling arsenal.compose');
  
  // Perform composition
  const result = await compositionEngine.compose({
    ids,
    vars,
    maxTokens,
    summarize,
  });
  
  // Format result
  const resultText = JSON.stringify(
    {
      body: result.body,
      meta: {
        idsResolved: result.meta.idsResolved,
        varsApplied: result.meta.varsApplied,
        truncated: result.meta.truncated,
      },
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
