/**
 * MCP Server Implementation
 * 
 * Core MCP server using @modelcontextprotocol/sdk
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type CallToolRequest,
  type ListToolsRequest,
} from '@modelcontextprotocol/sdk/types.js';
import type { IndexBuilder } from '../index/index.js';
import type { HybridSearchEngine } from '../search/search.js';
import { CompositionEngine } from '../compose/compose.js';
import { handleSearch, handleGet, handleCompose, handlePack, handleIndexRebuild } from '../handlers/index.js';
import { logger } from '../utils/logger.js';
import { toJSONRPCError } from '../utils/errors.js';
import { metrics } from '../utils/metrics.js';
import { HealthChecker } from '../utils/health.js';

/**
 * Arsenal MCP Server
 */
export class ArsenalMCPServer {
  private server: Server;
  private indexBuilder: IndexBuilder;
  private searchEngine: HybridSearchEngine;
  private compositionEngine: CompositionEngine;
  private arsenalsDir: string;
  private healthChecker: HealthChecker;

  constructor(indexBuilder: IndexBuilder, searchEngine: HybridSearchEngine, arsenalsDir: string) {
    this.indexBuilder = indexBuilder;
    this.searchEngine = searchEngine;
    this.compositionEngine = new CompositionEngine(indexBuilder);
    this.arsenalsDir = arsenalsDir;
    this.healthChecker = new HealthChecker(indexBuilder, searchEngine);

    // Initialize MCP server
    this.server = new Server(
      {
        name: 'arsenal-mcp-server',
        version: '0.1.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupHandlers();
  }

  /**
   * Setup MCP request handlers
   */
  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'arsenal.search',
            description: 'Search across Arsenal items with hybrid ranking',
            inputSchema: {
              type: 'object',
              properties: {
                q: {
                  type: 'string',
                  description: 'Search query',
                },
                type: {
                  type: 'array',
                  items: {
                    type: 'string',
                    enum: ['memory', 'rule', 'prompt', 'workflow', 'script'],
                  },
                  description: 'Filter by item types',
                },
                tags: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Filter by tags',
                },
                limit: {
                  type: 'number',
                  description: 'Maximum number of results (default 10, max 50)',
                  minimum: 1,
                  maximum: 50,
                },
              },
              required: ['q'],
            },
          },
          {
            name: 'arsenal.get',
            description: 'Fetch a single Arsenal item by ID',
            inputSchema: {
              type: 'object',
              properties: {
                id: {
                  type: 'string',
                  description: 'Item ID',
                },
              },
              required: ['id'],
            },
          },
          {
            name: 'arsenal.compose',
            description: 'Merge Arsenal items with dependencies and variable substitution',
            inputSchema: {
              type: 'object',
              properties: {
                ids: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Array of item IDs to compose',
                  minItems: 1,
                },
                vars: {
                  type: 'object',
                  description: 'Variables for substitution',
                  additionalProperties: { type: 'string' },
                },
                maxTokens: {
                  type: 'number',
                  description: 'Maximum tokens in output',
                  minimum: 1,
                },
                summarize: {
                  type: 'boolean',
                  description: 'Summarize if exceeds maxTokens',
                },
              },
              required: ['ids'],
            },
          },
          {
            name: 'arsenal.pack',
            description: 'Render a named pack file with composition',
            inputSchema: {
              type: 'object',
              properties: {
                name: {
                  type: 'string',
                  description: 'Pack name',
                },
                vars: {
                  type: 'object',
                  description: 'Variables for substitution',
                  additionalProperties: { type: 'string' },
                },
                maxTokens: {
                  type: 'number',
                  description: 'Maximum tokens in output',
                  minimum: 1,
                },
                summarize: {
                  type: 'boolean',
                  description: 'Summarize if exceeds maxTokens',
                },
              },
              required: ['name'],
            },
          },
          {
            name: 'arsenal.index.rebuild',
            description: 'Trigger incremental or full index rebuild',
            inputSchema: {
              type: 'object',
              properties: {
                full: {
                  type: 'boolean',
                  description: 'Perform full rebuild (default: false)',
                },
              },
            },
          },
        ],
      };
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request: CallToolRequest) => {
      const startTime = Date.now();
      const methodName = request.params.name;
      
      try {
        logger.info({ method: methodName }, 'Tool call started');
        metrics.increment('mcp_requests_total', 1, { method: methodName });

        // Route to appropriate handler
        const result = await this.handleToolCall(request);

        const duration_ms = Date.now() - startTime;
        metrics.histogram('mcp_request_duration_ms', duration_ms, { method: methodName });
        logger.info({ method: methodName, duration_ms }, 'Tool call completed');

        return result;
      } catch (error) {
        const duration_ms = Date.now() - startTime;
        metrics.increment('mcp_requests_total', 1, { method: methodName, status: 'error' });
        metrics.histogram('mcp_request_duration_ms', duration_ms, { method: methodName, status: 'error' });
        logger.error(
          { method: methodName, duration_ms, error: String(error) },
          'Tool call failed'
        );
        
        throw error;
      }
    });
  }

  /**
   * Handle tool call routing
   */
  private async handleToolCall(request: CallToolRequest): Promise<{ content: Array<{ type: string; text: string }> }> {
    const { name, arguments: args } = request.params;

    // Route to appropriate handler
    switch (name) {
      case 'arsenal.search':
        return await handleSearch(this.searchEngine, args);
      
      case 'arsenal.get':
        return await handleGet(this.indexBuilder, args);
      
      case 'arsenal.compose':
        return await handleCompose(this.compositionEngine, args);
      
      case 'arsenal.pack':
        return await handlePack(this.compositionEngine, this.arsenalsDir, args);
      
      case 'arsenal.index.rebuild':
        return await handleIndexRebuild(this.indexBuilder, args);
      
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  }

  /**
   * Start the server with stdio transport
   */
  async start(): Promise<void> {
    logger.info('Starting Arsenal MCP Server');

    const transport = new StdioServerTransport();
    await this.server.connect(transport);

    logger.info('Server started on stdio transport');
  }

  /**
   * Stop the server
   */
  async stop(): Promise<void> {
    logger.info('Stopping Arsenal MCP Server');
    await this.server.close();
    logger.info('Server stopped');
  }
}
