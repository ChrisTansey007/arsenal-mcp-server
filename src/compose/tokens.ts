/**
 * Token Counting and Truncation
 * 
 * Simple token estimation and text truncation
 */

import { logger } from '../utils/logger.js';

/**
 * Estimate token count for text
 * 
 * Uses simple heuristic: ~4 characters per token (GPT-like)
 * For production, use actual tokenizer like tiktoken
 * 
 * @param text - Text to count tokens for
 * @returns Estimated token count
 */
export function estimateTokens(text: string): number {
  // Simple heuristic: divide character count by 4
  // This is approximate but works for MVP
  return Math.ceil(text.length / 4);
}

/**
 * Truncate text to fit within token budget
 * 
 * @param text - Text to truncate
 * @param maxTokens - Maximum tokens allowed
 * @returns Truncated text and whether truncation occurred
 */
export function truncateToTokens(
  text: string,
  maxTokens: number
): { text: string; truncated: boolean } {
  const currentTokens = estimateTokens(text);
  
  if (currentTokens <= maxTokens) {
    return { text, truncated: false };
  }
  
  // Calculate target character count
  const targetChars = maxTokens * 4;
  
  // Truncate and add ellipsis
  const truncated = `${text.slice(0, targetChars - 3)}...`;
  
  logger.debug(
    { currentTokens, maxTokens, originalLength: text.length, truncatedLength: truncated.length },
    'Text truncated to fit token budget'
  );
  
  return { text: truncated, truncated: true };
}

/**
 * Summarize text (placeholder for future implementation)
 * 
 * In v0.1, this just truncates. In future versions, call an LLM to summarize.
 * 
 * @param text - Text to summarize
 * @param maxTokens - Maximum tokens for summary
 * @returns Summarized text
 */
export async function summarizeText(text: string, maxTokens: number): Promise<string> {
  // For MVP, just truncate
  // TODO: In v0.3, integrate with LLM API for actual summarization
  logger.debug('Summarization requested but not yet implemented, using truncation');
  
  const { text: truncated } = truncateToTokens(text, maxTokens);
  return truncated;
}
