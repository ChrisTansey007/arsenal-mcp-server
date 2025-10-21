/**
 * Pack Tool Handler
 * 
 * Implements arsenal.pack MCP tool
 */

import type { CompositionEngine } from '../compose/compose.js';
import { loadPack } from '../packs/pack-loader.js';
import { logger } from '../utils/logger.js';

/**
 * Handle arsenal.pack tool call
 */
export async function handlePack(
  compositionEngine: CompositionEngine,
  arsenalsDir: string,
  args: unknown
): Promise<{ content: Array<{ type: string; text: string }> }> {
  // Validate arguments
  const params = args as Record<string, unknown>;
  
  if (!params.name || typeof params.name !== 'string') {
    throw new Error('Invalid params: "name" (string) is required');
  }
  
  const name = params.name;
  const vars = (params.vars as Record<string, string>) || {};
  const maxTokens = typeof params.maxTokens === 'number' ? params.maxTokens : undefined;
  const summarize = typeof params.summarize === 'boolean' ? params.summarize : false;
  
  logger.debug({ name, varsCount: Object.keys(vars).length, maxTokens, summarize }, 'Handling arsenal.pack');
  
  // Load pack definition
  const pack = await loadPack(name, arsenalsDir);
  
  // Compose pack items
  const result = await compositionEngine.composeSimple({
    ids: pack.include,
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
