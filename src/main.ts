#!/usr/bin/env node

/**
 * Arsenal MCP Server - Main Entry Point
 * 
 * Exposes Arsenal content over Model Context Protocol (MCP)
 * with hybrid search, deterministic composition, and hot-reload indexing.
 */

import { parseArgs } from 'node:util';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from './config/loader.js';
import { IndexBuilder } from './index/builder.js';
import { FileWatcher } from './index/watcher.js';
import { HybridSearchEngine, EmbeddingEngine } from './search/search.js';
import { ArsenalMCPServer } from './transport/stdio.js';
import { logger } from './utils/logger.js';

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      ws: {
        type: 'string',
        short: 'w',
        description: 'Enable WebSocket transport on specified address (e.g., :4972)',
      },
      config: {
        type: 'string',
        short: 'c',
        description: 'Path to config file',
      },
      help: {
        type: 'boolean',
        short: 'h',
        description: 'Show help',
      },
    },
    allowPositionals: false,
  });

  if (values.help) {
    console.log(`
Arsenal MCP Server v0.1.0

Usage: arsenal-mcp [options]

Options:
  -w, --ws <address>   Enable WebSocket transport (e.g., :4972)
  -c, --config <path>  Path to config file
  -h, --help           Show this help message

Environment Variables:
  ARSENAL_DIR          Root path of arsenals
  ARSENAL_WS_PORT      WebSocket port (default: 4972)
  ARSENAL_EMBED_MODEL  Embeddings model id
  ARSENAL_INDEX_WATCH  Enable file watching (true|false)

Examples:
  arsenal-mcp                    # Run with stdio transport
  arsenal-mcp --ws :4972         # Run with WebSocket on port 4972
  arsenal-mcp -c config.json     # Use custom config file
`);
    process.exit(0);
  }

  logger.info('Arsenal MCP Server v0.1.0');
  logger.info('Initializing...');

  // Load configuration
  const config = await loadConfig(process.cwd());
  logger.info({ arsenalsDir: config.arsenalsDir }, 'Configuration loaded');

  // Check WebSocket mode
  if (values.ws) {
    logger.error('WebSocket transport not yet implemented (planned for v0.2)');
    process.exit(1);
  }

  // Initialize database path
  const dbPath = join(homedir(), '.arsenal', 'index.db');
  logger.debug({ dbPath }, 'Database path');

  // Initialize index builder
  const indexBuilder = new IndexBuilder(dbPath, config.arsenalsDir, config.index.ignore);
  logger.info('Index builder initialized');

  // Check if index exists and build if needed
  try {
    const item = indexBuilder.getItem('_check');
    if (!item) {
      logger.info('Index empty or missing, performing initial build...');
      await indexBuilder.fullRebuild();
    }
  } catch {
    logger.info('Index not found, performing initial build...');
    await indexBuilder.fullRebuild();
  }

  // Initialize search engine
  const embeddingEngine = new EmbeddingEngine(indexBuilder.getDatabase(), {
    provider: config.embeddings.provider,
    model: config.embeddings.model,
  });
  const searchEngine = new HybridSearchEngine(indexBuilder.getDatabase(), embeddingEngine);
  logger.info('Search engine initialized');

  // Start file watcher if enabled
  let watcher: FileWatcher | null = null;
  if (config.index.watch) {
    watcher = new FileWatcher(indexBuilder, config.arsenalsDir, config.index.ignore);
    watcher.start();
    logger.info('File watcher started');
  }

  // Initialize and start MCP server
  const server = new ArsenalMCPServer(indexBuilder, searchEngine, config.arsenalsDir);
  
  // Handle shutdown gracefully
  process.on('SIGINT', async () => {
    logger.info('Received SIGINT, shutting down...');
    await server.stop();
    if (watcher) {
      await watcher.stop();
    }
    indexBuilder.close();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    logger.info('Received SIGTERM, shutting down...');
    await server.stop();
    if (watcher) {
      await watcher.stop();
    }
    indexBuilder.close();
    process.exit(0);
  });

  // Start server
  await server.start();
  logger.info('Arsenal MCP Server running on stdio transport');
}

main().catch((error: Error) => {
  logger.error({ error: error.message, stack: error.stack }, 'Fatal error');
  process.exit(1);
});
