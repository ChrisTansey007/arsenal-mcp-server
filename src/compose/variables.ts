/**
 * Variable Substitution
 * 
 * Handles ${varName} substitution in item bodies
 */

import type { VarDef } from '../models/arsenal.js';
import { MissingVariablesError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

/**
 * Substitute variables in text
 * 
 * @param text - Text containing ${varName} placeholders
 * @param vars - Variable values to substitute
 * @param varDefs - Variable definitions (with defaults and required flags)
 * @returns Text with variables substituted
 * @throws MissingVariablesError if required variables are missing
 */
export function substituteVariables(
  text: string,
  vars: Record<string, string>,
  varDefs: VarDef[] = []
): string {
  // Build a complete variable map with defaults
  const varMap = new Map<string, string>();
  
  // First, add provided vars
  for (const [key, value] of Object.entries(vars)) {
    varMap.set(key, value);
  }
  
  // Then, add defaults for missing vars
  for (const def of varDefs) {
    if (!varMap.has(def.name) && def.default !== undefined) {
      varMap.set(def.name, def.default);
    }
  }
  
  // Check for missing required variables
  const missing: string[] = [];
  for (const def of varDefs) {
    if (def.required && !varMap.has(def.name)) {
      missing.push(def.name);
    }
  }
  
  if (missing.length > 0) {
    throw new MissingVariablesError(missing);
  }
  
  // Perform substitution
  return text.replace(/\$\{(\w+)\}/g, (match, varName: string) => {
    const value = varMap.get(varName);
    if (value !== undefined) {
      return value;
    }
    
    // Variable not found - log warning and leave placeholder
    logger.warn({ varName }, 'Variable not found in substitution');
    return match;
  });
}

/**
 * Extract variable names from text
 * 
 * @param text - Text to scan for variables
 * @returns Array of variable names found
 */
export function extractVariables(text: string): string[] {
  const vars = new Set<string>();
  const regex = /\$\{(\w+)\}/g;
  let match: RegExpExecArray | null;
  
  while ((match = regex.exec(text)) !== null) {
    vars.add(match[1]);
  }
  
  return Array.from(vars);
}

/**
 * Collect all variable definitions from items
 * 
 * @param items - Items that may have variable definitions
 * @returns Merged variable definitions
 */
export function collectVariableDefinitions(items: unknown[]): VarDef[] {
  const varMap = new Map<string, VarDef>();
  
  for (const item of items) {
    // Type guard: check if item has vars property
    if (item && typeof item === 'object' && 'vars' in item) {
      const typedItem = item as { vars?: VarDef[] };
      if (Array.isArray(typedItem.vars)) {
        for (const varDef of typedItem.vars) {
          // Use most restrictive definition if duplicate
          const existing = varMap.get(varDef.name);
          if (!existing || (varDef.required && !existing.required)) {
            varMap.set(varDef.name, varDef);
          }
        }
      }
    }
  }
  
  return Array.from(varMap.values());
}
