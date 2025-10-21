/**
 * Composition Engine
 * 
 * DAG-based composition with variable substitution
 */

export { CompositionEngine } from './engine.js';
export { resolveDependencies, detectCycles } from './dag.js';
export { sortByType, deduplicateById, orderItems } from './order.js';
export { substituteVariables, extractVariables, collectVariableDefinitions } from './variables.js';
export { estimateTokens, truncateToTokens, summarizeText } from './tokens.js';
export type { ComposeOptions, ComposeResult } from './engine.js';
