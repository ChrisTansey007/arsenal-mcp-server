/**
 * Core Arsenal Data Models
 * 
 * Defines TypeScript interfaces for Arsenal items (memories, rules, prompts, workflows, scripts)
 */

export type ItemType = 'memory' | 'rule' | 'prompt' | 'workflow' | 'script';

/**
 * Base interface for all Arsenal items
 */
export interface ArsenalItem {
  id: string;
  type: ItemType;
  title: string;
  tags: string[];
  version?: number;
  modified: Date;
  filePath: string;
  body: string;
}

/**
 * Variable definition in front-matter
 */
export interface VarDef {
  name: string;
  required: boolean;
  default?: string;
  secure?: boolean;
  description?: string;
}

/**
 * Model hints for LLM configuration
 */
export interface ModelHints {
  temperature?: number;
  max_tokens?: number;
}

/**
 * Prompt item with additional metadata
 */
export interface PromptItem extends ArsenalItem {
  type: 'prompt';
  role?: 'system' | 'user' | 'assistant';
  vars?: VarDef[];
  merge?: string[];
  modelHints?: ModelHints;
}

/**
 * Script item with execution metadata
 */
export interface ScriptItem extends ArsenalItem {
  type: 'script';
  dangerous?: boolean;
  interpreter?: string;
}

/**
 * Memory item (knowledge/context)
 */
export interface MemoryItem extends ArsenalItem {
  type: 'memory';
}

/**
 * Rule item (guidelines/constraints)
 */
export interface RuleItem extends ArsenalItem {
  type: 'rule';
}

/**
 * Workflow item (process/procedure)
 */
export interface WorkflowItem extends ArsenalItem {
  type: 'workflow';
  merge?: string[];
}

/**
 * Union type for all Arsenal items
 */
export type AnyArsenalItem = MemoryItem | RuleItem | PromptItem | WorkflowItem | ScriptItem;

/**
 * Search result item
 */
export interface SearchResultItem {
  id: string;
  type: ItemType;
  title: string;
  tags: string[];
  modified: string; // ISO 8601 format
  snippet: string;
  score: number;
  mode: 'hybrid' | 'keyword-only';
}

/**
 * Parsed front-matter data
 */
export interface FrontMatter {
  id: string;
  type: ItemType;
  title: string;
  tags?: string[];
  version?: number;
  role?: 'system' | 'user' | 'assistant';
  vars?: VarDef[];
  merge?: string[];
  modelHints?: ModelHints;
  dangerous?: boolean;
  interpreter?: string;
  [key: string]: unknown;
}
