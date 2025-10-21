/**
 * Configuration Schema and Types
 * 
 * Defines configuration structure with Zod validation
 */

import { z } from 'zod';

/**
 * Zod schema for server configuration
 */
export const ConfigSchema = z.object({
  arsenalsDir: z.string().describe('Root directory containing Arsenal content'),
  autoUpdate: z.boolean().default(true).describe('Enable automatic index updates'),
  bind: z.object({
    stdio: z.boolean().default(true).describe('Enable stdio transport'),
    ws: z.object({
      enabled: z.boolean().default(false).describe('Enable WebSocket transport'),
      port: z.number().int().min(1).max(65535).default(4972).describe('WebSocket port'),
    }),
  }),
  embeddings: z.object({
    provider: z.enum(['local', 'openai', 'none']).default('none').describe('Embeddings provider'),
    model: z.string().optional().describe('Embeddings model ID'),
  }),
  index: z.object({
    watch: z.boolean().default(true).describe('Enable file watching for hot-reload'),
    ignore: z
      .array(z.string())
      .default(['**/.git/**', '**/node_modules/**'])
      .describe('Glob patterns to ignore'),
  }),
});

/**
 * TypeScript type inferred from schema
 */
export type Config = z.infer<typeof ConfigSchema>;

/**
 * Default configuration
 */
export const DEFAULT_CONFIG: Config = {
  arsenalsDir: '~/arsenals',
  autoUpdate: true,
  bind: {
    stdio: true,
    ws: {
      enabled: false,
      port: 4972,
    },
  },
  embeddings: {
    provider: 'none',
  },
  index: {
    watch: true,
    ignore: ['**/.git/**', '**/node_modules/**'],
  },
};

/**
 * Environment variable mappings
 */
export const ENV_VAR_MAPPINGS = {
  ARSENAL_DIR: 'arsenalsDir',
  ARSENAL_WS_PORT: 'bind.ws.port',
  ARSENAL_EMBED_MODEL: 'embeddings.model',
  ARSENAL_INDEX_WATCH: 'index.watch',
} as const;
