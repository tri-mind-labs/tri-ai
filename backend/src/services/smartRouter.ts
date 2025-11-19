import { config } from '../config';
import { callClaude, callGPT4, callGemini, AIResponse } from './aiProviders';

export type AIProvider = 'claude' | 'gpt4' | 'gemini';

/**
 * Smart Multi-AI Router
 * Routes prompts to 1, 2, or 3 AIs based on complexity and need
 */

/**
 * Call only the specified AI providers
 */
export async function callSelectedProviders(
  prompt: string,
  providers: AIProvider[]
): Promise<AIResponse[]> {
  console.log(`Calling ${providers.length} provider(s): ${providers.join(', ')}`);

  const calls: Promise<AIResponse>[] = [];

  for (const provider of providers) {
    switch (provider) {
      case 'claude':
        calls.push(callClaude(prompt));
        break;
      case 'gpt4':
        calls.push(callGPT4(prompt));
        break;
      case 'gemini':
        calls.push(callGemini(prompt));
        break;
    }
  }

  return Promise.all(calls);
}

/**
 * Determine which providers to use based on smart routing rules
 */
export function determineProviders(
  suggestedAIs: AIProvider[],
  forceAll: boolean = false
): AIProvider[] {
  // If smart routing is disabled or forced, always use all three
  if (!config.smartRoutingEnabled || forceAll) {
    return ['claude', 'gpt4', 'gemini'];
  }

  // Use the suggestion from validation AI
  return suggestedAIs;
}

/**
 * Get estimated cost savings from smart routing
 */
export function estimateSavings(
  actualProviders: AIProvider[],
  promptTokens: number = 100,
  responseTokens: number = 300
): {
  actualCost: number;
  fullCost: number;
  savings: number;
  savingsPercent: number;
} {
  // Calculate actual cost
  let actualCost = 0;
  for (const provider of actualProviders) {
    switch (provider) {
      case 'claude':
        actualCost += (promptTokens / 1_000_000) * 3 + (responseTokens / 1_000_000) * 15;
        break;
      case 'gpt4':
        actualCost += (promptTokens / 1_000_000) * 0.15 + (responseTokens / 1_000_000) * 0.60;
        break;
      case 'gemini':
        actualCost += 0; // Free
        break;
    }
  }

  // Calculate full cost (all 3 AIs)
  const fullCost =
    (promptTokens / 1_000_000) * 3 + (responseTokens / 1_000_000) * 15 + // Claude
    (promptTokens / 1_000_000) * 0.15 + (responseTokens / 1_000_000) * 0.60 + // GPT-4
    0; // Gemini

  const savings = fullCost - actualCost;
  const savingsPercent = fullCost > 0 ? (savings / fullCost) * 100 : 0;

  return {
    actualCost,
    fullCost,
    savings,
    savingsPercent
  };
}
