/**
 * Token Management Tests
 */

import { describe, it, expect } from 'vitest';
import { estimateTokens, truncateToTokens } from './tokens.js';

describe('Token Management', () => {
  describe('estimateTokens', () => {
    it('should estimate token count', () => {
      const text = 'This is a test string';
      const tokens = estimateTokens(text);
      
      // ~4 chars per token
      expect(tokens).toBeGreaterThan(0);
      expect(tokens).toBeLessThanOrEqual(Math.ceil(text.length / 4));
    });

    it('should handle empty string', () => {
      const tokens = estimateTokens('');
      expect(tokens).toBe(0);
    });

    it('should handle long text', () => {
      const text = 'a'.repeat(1000);
      const tokens = estimateTokens(text);
      
      expect(tokens).toBe(250);
    });
  });

  describe('truncateToTokens', () => {
    it('should not truncate if within budget', () => {
      const text = 'Short text';
      const result = truncateToTokens(text, 100);
      
      expect(result.text).toBe(text);
      expect(result.truncated).toBe(false);
    });

    it('should truncate if exceeds budget', () => {
      const text = 'a'.repeat(1000);
      const result = truncateToTokens(text, 100);
      
      expect(result.text.length).toBeLessThan(text.length);
      expect(result.truncated).toBe(true);
      expect(result.text).toContain('...');
    });

    it('should truncate to approximately correct size', () => {
      const text = 'a'.repeat(1000);
      const maxTokens = 50;
      const result = truncateToTokens(text, maxTokens);
      
      const resultTokens = estimateTokens(result.text);
      expect(resultTokens).toBeLessThanOrEqual(maxTokens + 1);
    });
  });
});
