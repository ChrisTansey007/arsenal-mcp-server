/**
 * Index Management
 * 
 * Core index interface for Arsenal content
 */

export { IndexBuilder } from './builder.js';
export { FileWatcher } from './watcher.js';
export { initializeSchema, getDatabaseStats, getMetadata, setMetadata, prewarmIndex } from './schema.js';
export type { IndexBuildResult } from './builder.js';
export type { DatabaseStats } from './schema.js';
