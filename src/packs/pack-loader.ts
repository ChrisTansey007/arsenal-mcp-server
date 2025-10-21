/**
 * Pack File Loader
 * 
 * Loads and parses pack YAML files
 */

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse as parseYAML } from 'yaml';
import { NotFoundError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

/**
 * Pack definition structure
 */
export interface PackDefinition {
  include: string[];
}

/**
 * Load a pack file by name
 * 
 * @param name - Pack name (without .yml extension)
 * @param arsenalsDir - Root directory containing packs/
 * @returns Pack definition
 * @throws NotFoundError if pack not found
 */
export async function loadPack(name: string, arsenalsDir: string): Promise<PackDefinition> {
  const packPath = join(arsenalsDir, 'packs', `${name}.yml`);
  
  try {
    const content = await readFile(packPath, 'utf-8');
    const parsed = parseYAML(content) as unknown;
    
    // Validate structure
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid pack file: must be a YAML object');
    }
    
    const packDef = parsed as Record<string, unknown>;
    
    if (!Array.isArray(packDef.include)) {
      throw new Error('Invalid pack file: missing or invalid "include" array');
    }
    
    logger.debug({ name, includeCount: packDef.include.length }, 'Pack loaded');
    
    return {
      include: packDef.include as string[],
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new NotFoundError(name, 'pack');
    }
    throw error;
  }
}
