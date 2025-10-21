/**
 * Configuration Loader Tests
 */

import { describe, it, expect } from 'vitest';
import { ConfigSchema, DEFAULT_CONFIG } from '../models/config.js';

describe('ConfigSchema', () => {
  it('should validate default config', () => {
    const result = ConfigSchema.safeParse(DEFAULT_CONFIG);
    expect(result.success).toBe(true);
  });

  it('should require arsenalsDir', () => {
    const invalidConfig = { ...DEFAULT_CONFIG };
    delete (invalidConfig as Partial<typeof DEFAULT_CONFIG>).arsenalsDir;
    
    const result = ConfigSchema.safeParse(invalidConfig);
    expect(result.success).toBe(false);
  });

  it('should validate WebSocket port range', () => {
    const validConfig = {
      ...DEFAULT_CONFIG,
      bind: {
        ...DEFAULT_CONFIG.bind,
        ws: { enabled: true, port: 8080 },
      },
    };
    
    const result = ConfigSchema.safeParse(validConfig);
    expect(result.success).toBe(true);
  });

  it('should reject invalid port numbers', () => {
    const invalidConfig = {
      ...DEFAULT_CONFIG,
      bind: {
        ...DEFAULT_CONFIG.bind,
        ws: { enabled: true, port: 99999 },
      },
    };
    
    const result = ConfigSchema.safeParse(invalidConfig);
    expect(result.success).toBe(false);
  });

  it('should validate embeddings provider enum', () => {
    const validProviders = ['local', 'openai', 'none'];
    
    validProviders.forEach((provider) => {
      const config = {
        ...DEFAULT_CONFIG,
        embeddings: { provider },
      };
      
      const result = ConfigSchema.safeParse(config);
      expect(result.success).toBe(true);
    });
  });
});
