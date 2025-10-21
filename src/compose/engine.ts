/**
 * Composition Engine
 * 
 * Orchestrates item composition with dependency resolution, ordering, and variable substitution
 */

import type { AnyArsenalItem } from '../models/arsenal.js';
import type { IndexBuilder } from '../index/index.js';
import { resolveDependencies } from './dag.js';
import { orderItems } from './order.js';
import { substituteVariables, collectVariableDefinitions } from './variables.js';
import { estimateTokens, truncateToTokens, summarizeText } from './tokens.js';
import { logger } from '../utils/logger.js';

/**
 * Composition options
 */
export interface ComposeOptions {
  ids: string[];
  vars?: Record<string, string>;
  maxTokens?: number;
  summarize?: boolean;
}

/**
 * Composition result
 */
export interface ComposeResult {
  body: string;
  meta: {
    idsResolved: string[];
    varsApplied: Record<string, string>;
    truncated: boolean;
  };
}

/**
 * Composition Engine
 */
export class CompositionEngine {
  private indexBuilder: IndexBuilder;

  constructor(indexBuilder: IndexBuilder) {
    this.indexBuilder = indexBuilder;
  }

  /**
   * Compose items with dependency resolution and variable substitution
   */
  async compose(options: ComposeOptions): Promise<ComposeResult> {
    const startTime = Date.now();
    const { ids, vars = {}, maxTokens, summarize = false } = options;

    logger.debug({ ids, varsCount: Object.keys(vars).length }, 'Starting composition');

    // Step 1: Resolve dependencies (DAG traversal)
    const resolvedIds = resolveDependencies(ids, (id) => this.indexBuilder.getItem(id));
    logger.debug({ count: resolvedIds.length }, 'Dependencies resolved');

    // Step 2: Fetch all items
    const items: AnyArsenalItem[] = [];
    for (const id of resolvedIds) {
      const item = this.indexBuilder.getItem(id);
      if (item) {
        items.push(item);
      }
    }

    // Step 3: Order items (memory → rule → prompt → workflow → script)
    const orderedItems = orderItems(items);
    logger.debug({ count: orderedItems.length }, 'Items ordered');

    // Step 4: Collect variable definitions from all items
    const varDefs = collectVariableDefinitions(orderedItems);

    // Step 5: Merge bodies
    const mergedBody = orderedItems
      .map((item) => {
        // Add separator between items
        const separator = `\n\n---\n# ${item.type}: ${item.title}\n---\n\n`;
        return separator + item.body;
      })
      .join('\n');

    // Step 6: Substitute variables
    let finalBody = substituteVariables(mergedBody, vars, varDefs);

    // Step 7: Handle token budget (if specified)
    let truncated = false;
    if (maxTokens) {
      const currentTokens = estimateTokens(finalBody);
      
      if (currentTokens > maxTokens) {
        if (summarize) {
          // Summarize (in v0.1, this just truncates)
          finalBody = await summarizeText(finalBody, maxTokens);
          truncated = true;
        } else {
          // Just truncate
          const result = truncateToTokens(finalBody, maxTokens);
          finalBody = result.text;
          truncated = result.truncated;
        }
      }
    }

    const duration_ms = Date.now() - startTime;
    logger.info(
      { idsResolved: resolvedIds.length, varsApplied: Object.keys(vars).length, truncated, duration_ms },
      'Composition complete'
    );

    return {
      body: finalBody,
      meta: {
        idsResolved: resolvedIds,
        varsApplied: vars,
        truncated,
      },
    };
  }

  /**
   * Compose multiple bodies without separators (for packs)
   */
  async composeSimple(options: ComposeOptions): Promise<ComposeResult> {
    const startTime = Date.now();
    const { ids, vars = {}, maxTokens, summarize = false } = options;

    // Resolve dependencies
    const resolvedIds = resolveDependencies(ids, (id) => this.indexBuilder.getItem(id));

    // Fetch items
    const items: AnyArsenalItem[] = [];
    for (const id of resolvedIds) {
      const item = this.indexBuilder.getItem(id);
      if (item) {
        items.push(item);
      }
    }

    // Order items
    const orderedItems = orderItems(items);

    // Collect variable definitions
    const varDefs = collectVariableDefinitions(orderedItems);

    // Merge bodies (simple join without separators)
    const mergedBody = orderedItems.map((item) => item.body).join('\n\n');

    // Substitute variables
    let finalBody = substituteVariables(mergedBody, vars, varDefs);

    // Handle token budget
    let truncated = false;
    if (maxTokens) {
      const currentTokens = estimateTokens(finalBody);
      
      if (currentTokens > maxTokens) {
        if (summarize) {
          finalBody = await summarizeText(finalBody, maxTokens);
          truncated = true;
        } else {
          const result = truncateToTokens(finalBody, maxTokens);
          finalBody = result.text;
          truncated = result.truncated;
        }
      }
    }

    const duration_ms = Date.now() - startTime;
    logger.debug({ duration_ms }, 'Simple composition complete');

    return {
      body: finalBody,
      meta: {
        idsResolved: resolvedIds,
        varsApplied: vars,
        truncated,
      },
    };
  }
}
