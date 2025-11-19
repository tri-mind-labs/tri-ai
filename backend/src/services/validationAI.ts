import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config';

/**
 * Validation AI Service
 * Uses Gemini (free tier) to validate prompts before sending to all AIs
 * This saves money by preventing unnecessary calls to paid APIs
 */

let geminiClient: GoogleGenerativeAI | null = null;

function getGeminiClient(): GoogleGenerativeAI {
  if (!geminiClient && config.googleApiKey) {
    geminiClient = new GoogleGenerativeAI(config.googleApiKey);
  }
  if (!geminiClient) {
    throw new Error('Google API key not configured');
  }
  return geminiClient;
}

export interface ValidationResult {
  isValid: boolean;
  needsAllThreeAIs: boolean;
  suggestedAIs: ('claude' | 'gpt4' | 'gemini')[];
  reason: string;
  cleanedPrompt?: string;
  score: number;
}

/**
 * Use Gemini to validate and analyze the prompt
 * Determines if prompt needs all 3 AIs or can use fewer
 */
export async function validateWithAI(prompt: string): Promise<ValidationResult> {
  if (!config.validationAiEnabled || !config.googleApiKey) {
    // If validation is disabled or no API key, return default (all AIs)
    return {
      isValid: true,
      needsAllThreeAIs: true,
      suggestedAIs: ['claude', 'gpt4', 'gemini'],
      reason: config.googleApiKey ? 'Validation AI disabled - using all AIs' : 'No Gemini API key - using all AIs',
      score: 1.0
    };
  }

  try {
    const client = getGeminiClient();
    const model = client.getGenerativeModel({ model: 'gemini-pro' });

    const validationPrompt = `Analyze this user prompt and determine:
1. Is it a valid, meaningful question or request?
2. Does it need multiple AI perspectives, or can one AI handle it?
3. What type of query is it (simple factual, creative, technical, opinion-based, etc.)?

User prompt: "${prompt}"

Respond in this exact JSON format:
{
  "isValid": true/false,
  "needsMultipleAIs": true/false,
  "complexity": "simple/medium/complex",
  "type": "factual/creative/technical/opinion/other",
  "reason": "brief explanation",
  "score": 0.0-1.0
}`;

    const result = await model.generateContent(validationPrompt);
    const response = await result.response;
    const text = response.text();

    // Try to parse JSON response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const analysis = JSON.parse(jsonMatch[0]);

      // Determine which AIs to use based on complexity and type
      let suggestedAIs: ('claude' | 'gpt4' | 'gemini')[] = [];

      if (!analysis.isValid) {
        return {
          isValid: false,
          needsAllThreeAIs: false,
          suggestedAIs: [],
          reason: analysis.reason || 'Prompt is not valid or meaningful',
          score: 0
        };
      }

      if (analysis.complexity === 'simple' && !analysis.needsMultipleAIs) {
        // Simple queries: Use just Gemini (free)
        suggestedAIs = ['gemini'];
      } else if (analysis.complexity === 'medium') {
        // Medium queries: Use Gemini + one paid AI
        suggestedAIs = ['gemini', 'claude'];
      } else {
        // Complex or opinion-based: Use all three
        suggestedAIs = ['claude', 'gpt4', 'gemini'];
      }

      return {
        isValid: true,
        needsAllThreeAIs: suggestedAIs.length === 3,
        suggestedAIs,
        reason: analysis.reason || `${analysis.complexity} ${analysis.type} query`,
        score: analysis.score || 0.5
      };
    }

    // Fallback if JSON parsing fails
    return {
      isValid: true,
      needsAllThreeAIs: true,
      suggestedAIs: ['claude', 'gpt4', 'gemini'],
      reason: 'Could not parse validation - using all AIs for safety',
      score: 0.5
    };

  } catch (error) {
    console.error('Validation AI error:', error);
    // On error, default to using all AIs (safe fallback)
    return {
      isValid: true,
      needsAllThreeAIs: true,
      suggestedAIs: ['claude', 'gpt4', 'gemini'],
      reason: 'Validation failed - using all AIs as fallback',
      score: 0.5
    };
  }
}

/**
 * Clean up and fix prompts
 */
export function cleanupPrompt(prompt: string): string {
  if (!config.promptCleanupEnabled) {
    return prompt;
  }

  let cleaned = prompt.trim();

  // Remove excessive whitespace
  cleaned = cleaned.replace(/\s+/g, ' ');

  // Fix common typos (basic)
  const typoMap: Record<string, string> = {
    'wat is': 'what is',
    'waht': 'what',
    'teh': 'the',
    'adn': 'and',
    'cna': 'can',
    'taht': 'that',
    'yuor': 'your',
    'hwo': 'how'
  };

  for (const [typo, fix] of Object.entries(typoMap)) {
    const regex = new RegExp(`\\b${typo}\\b`, 'gi');
    cleaned = cleaned.replace(regex, fix);
  }

  // Capitalize first letter
  if (cleaned.length > 0) {
    cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  // Add question mark if it looks like a question
  const questionWords = ['what', 'where', 'when', 'why', 'who', 'how', 'is', 'are', 'can', 'could', 'should', 'would'];
  const firstWord = cleaned.split(' ')[0]?.toLowerCase();
  if (questionWords.includes(firstWord) && !cleaned.endsWith('?') && !cleaned.endsWith('.')) {
    cleaned += '?';
  }

  return cleaned;
}
