/**
 * Error Handling
 * 
 * Custom error classes for Arsenal MCP Server
 */

import { ERROR_CODES, ERROR_MESSAGES } from '../models/mcp-types.js';

/**
 * Base MCP error class
 */
export class MCPError extends Error {
  constructor(
    public readonly code: number,
    message?: string,
    public readonly data?: unknown
  ) {
    super(message || ERROR_MESSAGES[code as keyof typeof ERROR_MESSAGES] || 'Unknown error');
    this.name = 'MCPError';
  }
}

/**
 * Item not found error
 */
export class NotFoundError extends MCPError {
  constructor(id: string, type: 'item' | 'pack' = 'item') {
    super(ERROR_CODES.NOT_FOUND, `${type === 'item' ? 'Item' : 'Pack'} not found: ${id}`);
    this.name = 'NotFoundError';
  }
}

/**
 * Missing required variables error
 */
export class MissingVariablesError extends MCPError {
  constructor(missingVars: string[]) {
    super(
      ERROR_CODES.MISSING_VARIABLES,
      `Required variables not supplied: ${missingVars.join(', ')}`,
      { missingVars }
    );
    this.name = 'MissingVariablesError';
  }
}

/**
 * Index busy error
 */
export class IndexBusyError extends MCPError {
  constructor() {
    super(ERROR_CODES.INDEX_BUSY, 'Index rebuild already running');
    this.name = 'IndexBusyError';
  }
}

/**
 * Request cancelled error
 */
export class RequestCancelledError extends MCPError {
  constructor() {
    super(ERROR_CODES.REQUEST_CANCELLED, 'Request was cancelled');
    this.name = 'RequestCancelledError';
  }
}

/**
 * Convert error to JSON-RPC error object
 */
export function toJSONRPCError(error: unknown): { code: number; message: string; data?: unknown } {
  if (error instanceof MCPError) {
    return {
      code: error.code,
      message: error.message,
      data: error.data,
    };
  }

  if (error instanceof Error) {
    return {
      code: ERROR_CODES.INTERNAL_ERROR,
      message: error.message,
    };
  }

  return {
    code: ERROR_CODES.INTERNAL_ERROR,
    message: 'An unknown error occurred',
  };
}
