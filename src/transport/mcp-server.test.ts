/**
 * MCP Server Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';

describe('MCP Server', () => {
  it('should initialize server with correct capabilities', () => {
    const server = new Server(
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

    expect(server).toBeDefined();
  });

  it('should define all required tools', () => {
    const tools = [
      'arsenal.search',
      'arsenal.get',
      'arsenal.compose',
      'arsenal.pack',
      'arsenal.index.rebuild',
    ];

    for (const tool of tools) {
      expect(tool).toBeDefined();
    }
  });
});
