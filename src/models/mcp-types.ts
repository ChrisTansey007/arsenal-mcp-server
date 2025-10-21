/**
 * MCP Method Types
 * 
 * TypeScript interfaces matching the JSON schemas for MCP methods
 */

import type { ItemType, SearchResultItem } from './arsenal.js';

// ==================== JSON-RPC Base ====================

export interface JSONRPCRequest<T = unknown> {
  jsonrpc: '2.0';
  id: number | string;
  method: string;
  params?: T;
}

export interface JSONRPCResponse<T = unknown> {
  jsonrpc: '2.0';
  id: number | string;
  result?: T;
  error?: JSONRPCError;
}

export interface JSONRPCError {
  code: number;
  message: string;
  data?: unknown;
}

// ==================== arsenal.search ====================

export interface SearchParams {
  q: string;
  type?: ItemType[];
  tags?: string[];
  limit?: number;
}

export interface SearchResult {
  items: SearchResultItem[];
}

// ==================== arsenal.get ====================

export interface GetParams {
  id: string;
}

export interface GetResult {
  id: string;
  type: ItemType;
  title: string;
  tags: string[];
  modified: string;
  body: string;
  metadata?: {
    version?: number;
    role?: string;
    vars?: Array<{
      name: string;
      required: boolean;
      default?: string;
      secure?: boolean;
      description?: string;
    }>;
    merge?: string[];
    modelHints?: {
      temperature?: number;
      max_tokens?: number;
    };
    dangerous?: boolean;
    interpreter?: string;
  };
}

// ==================== arsenal.compose ====================

export interface ComposeParams {
  ids: string[];
  vars?: Record<string, string>;
  maxTokens?: number;
  summarize?: boolean;
}

export interface ComposeResult {
  body: string;
  meta: {
    idsResolved: string[];
    varsApplied: Record<string, string>;
    truncated: boolean;
  };
}

// ==================== arsenal.pack ====================

export interface PackParams {
  name: string;
  vars?: Record<string, string>;
  maxTokens?: number;
  summarize?: boolean;
}

export interface PackResult {
  body: string;
  meta: {
    idsResolved: string[];
    varsApplied: Record<string, string>;
    truncated: boolean;
  };
}

// ==================== arsenal.index.rebuild ====================

export interface IndexRebuildParams {
  full?: boolean;
}

export interface IndexRebuildResult {
  status: 'started' | 'completed';
  stats?: {
    indexed: number;
    errors: number;
    duration_ms: number;
  };
}

// ==================== Error Codes ====================

export const ERROR_CODES = {
  // JSON-RPC standard errors
  PARSE_ERROR: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL_ERROR: -32603,
  
  // Arsenal-specific errors
  NOT_FOUND: 1001,
  MISSING_VARIABLES: 1002,
  INDEX_BUSY: 1003,
  REQUEST_CANCELLED: -32800,
} as const;

export const ERROR_MESSAGES = {
  [ERROR_CODES.PARSE_ERROR]: 'Parse error',
  [ERROR_CODES.INVALID_REQUEST]: 'Invalid Request',
  [ERROR_CODES.METHOD_NOT_FOUND]: 'Method not found',
  [ERROR_CODES.INVALID_PARAMS]: 'Invalid params',
  [ERROR_CODES.INTERNAL_ERROR]: 'Internal error',
  [ERROR_CODES.NOT_FOUND]: 'Item or pack not found',
  [ERROR_CODES.MISSING_VARIABLES]: 'Required variables not supplied',
  [ERROR_CODES.INDEX_BUSY]: 'Rebuild already running',
  [ERROR_CODES.REQUEST_CANCELLED]: 'Request cancelled',
} as const;
