/**
 * Structured Logger
 * 
 * Pino-based JSON logger with redaction of secure variables
 */

import pino from 'pino';

/**
 * Create logger instance with stderr output
 */
export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino/file',
    options: {
      destination: 2, // stderr
    },
  },
  redact: {
    paths: ['vars.*[?(@.secure)]'],
    remove: true,
  },
  formatters: {
    level: (label) => {
      return { level: label };
    },
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

/**
 * Log structured method call with timing
 */
export function logMethodCall(
  method: string,
  duration_ms: number,
  status: 'success' | 'error',
  metadata?: {
    count?: number;
    cache?: boolean;
    error?: string;
  }
): void {
  logger.info({
    method,
    duration_ms,
    status,
    ...metadata,
  });
}
