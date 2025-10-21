/**
 * Variable Substitution Tests
 */

import { describe, it, expect } from 'vitest';
import { substituteVariables, extractVariables, collectVariableDefinitions } from './variables.js';
import type { VarDef } from '../models/arsenal.js';
import { MissingVariablesError } from '../utils/errors.js';

describe('Variable Substitution', () => {
  describe('substituteVariables', () => {
    it('should substitute simple variables', () => {
      const text = 'Hello ${name}, welcome to ${project}!';
      const vars = { name: 'Alice', project: 'Arsenal' };

      const result = substituteVariables(text, vars);

      expect(result).toBe('Hello Alice, welcome to Arsenal!');
    });

    it('should use default values for missing vars', () => {
      const text = 'Hello ${name}!';
      const vars = {};
      const varDefs: VarDef[] = [
        { name: 'name', required: false, default: 'Guest', secure: false },
      ];

      const result = substituteVariables(text, vars, varDefs);

      expect(result).toBe('Hello Guest!');
    });

    it('should throw error for missing required vars', () => {
      const text = 'Repo: ${repo}';
      const vars = {};
      const varDefs: VarDef[] = [
        { name: 'repo', required: true, secure: false },
      ];

      expect(() => substituteVariables(text, vars, varDefs)).toThrow(MissingVariablesError);
    });

    it('should leave placeholder for undefined vars without definition', () => {
      const text = 'Value: ${unknown}';
      const vars = {};

      const result = substituteVariables(text, vars);

      expect(result).toBe('Value: ${unknown}');
    });

    it('should handle multiple occurrences of same variable', () => {
      const text = '${var} and ${var} again';
      const vars = { var: 'test' };

      const result = substituteVariables(text, vars);

      expect(result).toBe('test and test again');
    });

    it('should handle empty text', () => {
      const result = substituteVariables('', {});
      expect(result).toBe('');
    });
  });

  describe('extractVariables', () => {
    it('should extract all variables from text', () => {
      const text = 'Hello ${name}, your project is ${project}!';

      const vars = extractVariables(text);

      expect(vars).toEqual(['name', 'project']);
    });

    it('should deduplicate variables', () => {
      const text = '${var} and ${var} again';

      const vars = extractVariables(text);

      expect(vars).toEqual(['var']);
    });

    it('should return empty array for text without variables', () => {
      const text = 'No variables here';

      const vars = extractVariables(text);

      expect(vars).toEqual([]);
    });
  });

  describe('collectVariableDefinitions', () => {
    it('should collect vars from multiple items', () => {
      const items = [
        { vars: [{ name: 'repo', required: true, secure: false }] },
        { vars: [{ name: 'ticket', required: false, secure: false }] },
      ];

      const collected = collectVariableDefinitions(items);

      expect(collected).toHaveLength(2);
      expect(collected.map((v) => v.name)).toEqual(['repo', 'ticket']);
    });

    it('should use most restrictive definition for duplicates', () => {
      const items = [
        { vars: [{ name: 'var', required: false, secure: false }] },
        { vars: [{ name: 'var', required: true, secure: false }] },
      ];

      const collected = collectVariableDefinitions(items);

      expect(collected).toHaveLength(1);
      expect(collected[0].required).toBe(true);
    });

    it('should handle items without vars property', () => {
      const items = [
        { vars: [{ name: 'test', required: false, secure: false }] },
        {},
        { other: 'property' },
      ];

      const collected = collectVariableDefinitions(items);

      expect(collected).toHaveLength(1);
      expect(collected[0].name).toBe('test');
    });

    it('should handle empty array', () => {
      const collected = collectVariableDefinitions([]);
      expect(collected).toEqual([]);
    });
  });
});
