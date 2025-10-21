/**
 * File System Watcher
 * 
 * Monitors Arsenal directory for file changes and triggers incremental index updates
 */

import chokidar, { type FSWatcher } from 'chokidar';
import { logger } from '../utils/logger.js';
import type { IndexBuilder } from './builder.js';

/**
 * File change event types
 */
export type FileChangeType = 'add' | 'change' | 'unlink';

/**
 * File Watcher class
 */
export class FileWatcher {
  private watcher: FSWatcher | null = null;
  private indexBuilder: IndexBuilder;
  private arsenalsDir: string;
  private ignorePatterns: string[];
  private debounceTimers: Map<string, NodeJS.Timeout> = new Map();
  private readonly DEBOUNCE_MS = 100;

  constructor(indexBuilder: IndexBuilder, arsenalsDir: string, ignorePatterns: string[] = []) {
    this.indexBuilder = indexBuilder;
    this.arsenalsDir = arsenalsDir;
    this.ignorePatterns = ignorePatterns;
  }

  /**
   * Start watching the arsenals directory
   */
  start(): void {
    if (this.watcher) {
      logger.warn('File watcher already started');
      return;
    }

    logger.info({ dir: this.arsenalsDir }, 'Starting file watcher');

    this.watcher = chokidar.watch(this.arsenalsDir, {
      ignored: this.buildIgnorePatterns(),
      persistent: true,
      ignoreInitial: true, // Don't fire events for existing files on startup
      awaitWriteFinish: {
        stabilityThreshold: 100,
        pollInterval: 50,
      },
    });

    this.watcher
      .on('add', (path: string) => this.handleFileChange(path, 'add'))
      .on('change', (path: string) => this.handleFileChange(path, 'change'))
      .on('unlink', (path: string) => this.handleFileChange(path, 'unlink'))
      .on('error', (error: unknown) => {
        logger.error({ error: String(error) }, 'File watcher error');
      })
      .on('ready', () => {
        logger.info('File watcher ready');
      });
  }

  /**
   * Stop watching
   */
  async stop(): Promise<void> {
    if (!this.watcher) {
      return;
    }

    logger.info('Stopping file watcher');

    // Clear any pending debounce timers
    for (const timer of this.debounceTimers.values()) {
      clearTimeout(timer);
    }
    this.debounceTimers.clear();

    await this.watcher.close();
    this.watcher = null;

    logger.info('File watcher stopped');
  }

  /**
   * Handle file change with debouncing
   */
  private handleFileChange(filePath: string, changeType: FileChangeType): void {
    // Only process .md and .sh files
    if (!filePath.endsWith('.md') && !filePath.endsWith('.sh')) {
      return;
    }

    // Clear existing timer for this file
    const existingTimer = this.debounceTimers.get(filePath);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    // Set new debounced timer
    const timer = setTimeout(() => {
      this.processFileChange(filePath, changeType);
      this.debounceTimers.delete(filePath);
    }, this.DEBOUNCE_MS);

    this.debounceTimers.set(filePath, timer);
  }

  /**
   * Process file change (called after debounce)
   */
  private async processFileChange(filePath: string, changeType: FileChangeType): Promise<void> {
    logger.debug({ filePath, changeType }, 'Processing file change');

    try {
      switch (changeType) {
        case 'add':
        case 'change':
          await this.indexBuilder.updateFile(filePath);
          logger.info({ filePath, changeType }, 'File indexed');
          break;

        case 'unlink':
          this.indexBuilder.deleteFile(filePath);
          logger.info({ filePath }, 'File removed from index');
          break;
      }
    } catch (error) {
      logger.error(
        { filePath, changeType, error: String(error) },
        'Failed to process file change'
      );
    }
  }

  /**
   * Build ignore patterns for chokidar
   */
  private buildIgnorePatterns(): Array<string | RegExp> {
    const patterns: Array<string | RegExp> = [
      '**/node_modules/**',
      '**/.git/**',
      ...this.ignorePatterns,
    ];

    return patterns;
  }
}
