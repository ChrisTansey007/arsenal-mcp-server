/**
 * DAG Resolver
 * 
 * Resolves merge dependencies in a directed acyclic graph
 */

import type { AnyArsenalItem } from '../models/arsenal.js';
import { logger } from '../utils/logger.js';

/**
 * Resolve merge dependencies for a set of items
 * 
 * @param ids - Starting item IDs
 * @param getItem - Function to fetch item by ID
 * @returns Topologically sorted list of all item IDs (including dependencies)
 * @throws Error if cycle detected
 */
export function resolveDependencies(
  ids: string[],
  getItem: (id: string) => AnyArsenalItem | null
): string[] {
  const resolved: string[] = [];
  const visiting = new Set<string>();
  const visited = new Set<string>();

  function visit(id: string): void {
    // Check if already resolved
    if (visited.has(id)) {
      return;
    }

    // Check for cycle
    if (visiting.has(id)) {
      throw new Error(`Cycle detected in merge dependencies: ${id}`);
    }

    visiting.add(id);

    // Get item
    const item = getItem(id);
    if (!item) {
      logger.warn({ id }, 'Item not found during dependency resolution');
      visiting.delete(id);
      return;
    }

    // Visit dependencies first (if item has merge field)
    const mergeDeps = getMergeDependencies(item);
    for (const depId of mergeDeps) {
      visit(depId);
    }

    // Mark as visited and add to resolved list
    visiting.delete(id);
    visited.add(id);
    resolved.push(id);
  }

  // Visit all starting IDs
  for (const id of ids) {
    visit(id);
  }

  return resolved;
}

/**
 * Get merge dependencies from an item
 */
function getMergeDependencies(item: AnyArsenalItem): string[] {
  // Check if item has merge field (prompts and workflows)
  if ('merge' in item && Array.isArray(item.merge)) {
    return item.merge;
  }
  return [];
}

/**
 * Detect cycles in dependency graph
 * 
 * @param ids - Item IDs to check
 * @param getItem - Function to fetch item by ID
 * @returns Array of cycle paths (empty if no cycles)
 */
export function detectCycles(
  ids: string[],
  getItem: (id: string) => AnyArsenalItem | null
): string[][] {
  const cycles: string[][] = [];
  const visited = new Set<string>();
  const path: string[] = [];

  function visit(id: string): void {
    if (path.includes(id)) {
      // Found a cycle
      const cycleStart = path.indexOf(id);
      cycles.push([...path.slice(cycleStart), id]);
      return;
    }

    if (visited.has(id)) {
      return;
    }

    path.push(id);
    visited.add(id);

    const item = getItem(id);
    if (item) {
      const deps = getMergeDependencies(item);
      for (const depId of deps) {
        visit(depId);
      }
    }

    path.pop();
  }

  for (const id of ids) {
    visit(id);
  }

  return cycles;
}
