/**
 * Type Ordering
 * 
 * Sorts Arsenal items by type precedence and other rules
 */

import type { AnyArsenalItem, ItemType } from '../models/arsenal.js';

/**
 * Type order precedence
 */
const TYPE_ORDER: Record<ItemType, number> = {
  memory: 0,
  rule: 1,
  prompt: 2,
  workflow: 3,
  script: 4,
};

/**
 * Sort items by type precedence
 * 
 * Order: memory → rule → prompt → workflow → script
 * Within same type: stable sort by path, then title
 * 
 * @param items - Items to sort
 * @returns Sorted items
 */
export function sortByType(items: AnyArsenalItem[]): AnyArsenalItem[] {
  return [...items].sort((a, b) => {
    // First, sort by type precedence
    const typeOrder = TYPE_ORDER[a.type] - TYPE_ORDER[b.type];
    if (typeOrder !== 0) {
      return typeOrder;
    }

    // Within same type, sort by file path
    const pathCompare = a.filePath.localeCompare(b.filePath);
    if (pathCompare !== 0) {
      return pathCompare;
    }

    // If same path (shouldn't happen), sort by title
    return a.title.localeCompare(b.title);
  });
}

/**
 * Deduplicate items by ID
 * 
 * Keeps first occurrence of each ID
 * 
 * @param items - Items to deduplicate
 * @returns Deduplicated items
 */
export function deduplicateById(items: AnyArsenalItem[]): AnyArsenalItem[] {
  const seen = new Set<string>();
  const result: AnyArsenalItem[] = [];

  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      result.push(item);
    }
  }

  return result;
}

/**
 * Sort items by type and deduplicate
 * 
 * @param items - Items to process
 * @returns Sorted and deduplicated items
 */
export function orderItems(items: AnyArsenalItem[]): AnyArsenalItem[] {
  const sorted = sortByType(items);
  return deduplicateById(sorted);
}
