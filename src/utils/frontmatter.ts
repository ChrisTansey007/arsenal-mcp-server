/**
 * Front-Matter Parser
 * 
 * Parses YAML front-matter from Arsenal content files (.md, .sh)
 * Handles both standard YAML delimiters (---) and script comments (#---)
 */

import matter from 'gray-matter';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import type { FrontMatter, ItemType, VarDef } from '../models/arsenal.js';
import { logger } from './logger.js';

/**
 * Parsed file result
 */
export interface ParsedFile {
  frontMatter: FrontMatter;
  body: string;
  filePath: string;
}

/**
 * Parse front-matter from a file
 * 
 * @param filePath - Absolute path to the file
 * @returns Parsed front-matter and body content
 * @throws Error if required fields are missing or invalid
 */
export async function parseFrontMatter(filePath: string): Promise<ParsedFile> {
  const content = await readFile(filePath, 'utf-8');
  const ext = extname(filePath);

  let parsed: matter.GrayMatterFile<string>;

  // Handle script files with comment-wrapped front-matter
  if (ext === '.sh' || ext === '.bash' || ext === '.zsh') {
    parsed = parseScriptFrontMatter(content);
  } else {
    // Standard markdown front-matter
    parsed = matter(content);
  }

  // Validate required fields
  const data = parsed.data as Partial<FrontMatter>;
  
  if (!data.id) {
    throw new Error(`Missing required field 'id' in ${filePath}`);
  }
  
  if (!data.type) {
    throw new Error(`Missing required field 'type' in ${filePath}`);
  }
  
  if (!isValidItemType(data.type)) {
    throw new Error(`Invalid type '${data.type}' in ${filePath}`);
  }
  
  if (!data.title) {
    throw new Error(`Missing required field 'title' in ${filePath}`);
  }

  // Construct validated front-matter
  const frontMatter: FrontMatter = {
    id: data.id,
    type: data.type as ItemType,
    title: data.title,
    tags: Array.isArray(data.tags) ? data.tags : [],
    version: typeof data.version === 'number' ? data.version : undefined,
  };

  // Add type-specific fields
  if (data.role) {
    frontMatter.role = data.role as 'system' | 'user' | 'assistant';
  }

  if (data.vars) {
    frontMatter.vars = parseVarDefs(data.vars);
  }

  if (Array.isArray(data.merge)) {
    frontMatter.merge = data.merge;
  }

  if (data.modelHints) {
    frontMatter.modelHints = data.modelHints;
  }

  if (typeof data.dangerous === 'boolean') {
    frontMatter.dangerous = data.dangerous;
  }

  if (typeof data.interpreter === 'string') {
    frontMatter.interpreter = data.interpreter;
  }

  return {
    frontMatter,
    body: parsed.content.trim(),
    filePath,
  };
}

/**
 * Parse script front-matter with comment delimiters (#---)
 */
function parseScriptFrontMatter(content: string): matter.GrayMatterFile<string> {
  const lines = content.split('\n');
  let inFrontMatter = false;
  const frontMatterLines: string[] = [];
  let bodyLines: string[] = [];
  let frontMatterFound = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Check for front-matter delimiter
    if (line.trim() === '#---') {
      if (!frontMatterFound) {
        // Start of front-matter
        inFrontMatter = true;
        frontMatterFound = true;
        continue;
      }
      if (inFrontMatter) {
        // End of front-matter
        inFrontMatter = false;
        // Remaining lines go to body
        bodyLines = lines.slice(i + 1);
        break;
      }
    }

    if (inFrontMatter) {
      // Remove leading # and add to front-matter
      const cleaned = line.replace(/^#\s?/, '');
      frontMatterLines.push(cleaned);
    }

    if (!inFrontMatter && !frontMatterFound) {
      // If we haven't found front-matter yet, this goes to body
      bodyLines.push(line);
    }
  }

  // If no front-matter found, treat entire content as body
  if (!frontMatterFound) {
    return matter('');
  }

  // Parse YAML front-matter
  const yamlContent = frontMatterLines.join('\n');
  const bodyContent = bodyLines.join('\n');

  return matter(`---\n${yamlContent}\n---\n${bodyContent}`);
}

/**
 * Validate item type
 */
function isValidItemType(type: string): boolean {
  return ['memory', 'rule', 'prompt', 'workflow', 'script'].includes(type);
}

/**
 * Parse variable definitions
 */
function parseVarDefs(vars: unknown): VarDef[] {
  if (!Array.isArray(vars)) {
    return [];
  }

  return vars
    .map((v) => {
      if (typeof v !== 'object' || v === null) {
        logger.warn('Invalid variable definition, skipping');
        return null;
      }

      const varDef = v as Record<string, unknown>;

      const result: VarDef = {
        name: String(varDef.name || ''),
        required: Boolean(varDef.required),
        secure: Boolean(varDef.secure),
      };

      if (varDef.default) {
        result.default = String(varDef.default);
      }
      if (varDef.description) {
        result.description = String(varDef.description);
      }

      return result;
    })
    .filter((v): v is VarDef => v !== null && v.name !== '');
}

/**
 * Parse multiple files in batch
 */
export async function parseFrontMatterBatch(
  filePaths: string[]
): Promise<{ results: ParsedFile[]; errors: Array<{ filePath: string; error: string }> }> {
  const results: ParsedFile[] = [];
  const errors: Array<{ filePath: string; error: string }> = [];

  await Promise.all(
    filePaths.map(async (filePath) => {
      try {
        const parsed = await parseFrontMatter(filePath);
        results.push(parsed);
      } catch (error) {
        errors.push({
          filePath,
          error: error instanceof Error ? error.message : String(error),
        });
        logger.error({ filePath, error: String(error) }, 'Failed to parse front-matter');
      }
    })
  );

  return { results, errors };
}
