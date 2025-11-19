import OpenAI from 'openai';
import { config } from '../config';
import { AIResponse } from './aiProviders';

/**
 * Judge AI Service
 * Uses GPT-4o-mini (cheapest) to analyze all AI responses and pick the best one
 * or combine the best parts from multiple responses
 */

let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openaiClient && config.openaiApiKey) {
    openaiClient = new OpenAI({
      apiKey: config.openaiApiKey
    });
  }
  if (!openaiClient) {
    throw new Error('OpenAI API key not configured');
  }
  return openaiClient;
}

export interface JudgeResult {
  recommendedResponse: string;
  reasoning: string;
  selectedProvider?: 'claude' | 'gpt4' | 'gemini' | 'combined';
  confidence: number;
  processingTime: number;
  estimatedCost: number;
}

/**
 * Use Judge AI to evaluate all responses and pick/combine the best
 */
export async function judgeResponses(
  prompt: string,
  responses: AIResponse[]
): Promise<JudgeResult> {
  const startTime = Date.now();

  try {
    // Filter out error responses
    const validResponses = responses.filter(r => !r.error && r.response);

    if (validResponses.length === 0) {
      // No valid responses, return error
      return {
        recommendedResponse: 'Sorry, all AI providers encountered errors. Please try again.',
        reasoning: 'No valid responses available',
        confidence: 0,
        processingTime: Date.now() - startTime,
        estimatedCost: 0
      };
    }

    if (validResponses.length === 1) {
      // Only one valid response, use it
      const response = validResponses[0];
      return {
        recommendedResponse: response.response,
        reasoning: `Only ${response.provider} provided a valid response`,
        selectedProvider: response.provider,
        confidence: 1.0,
        processingTime: Date.now() - startTime,
        estimatedCost: 0
      };
    }

    // Build the judge prompt
    const judgePrompt = buildJudgePrompt(prompt, validResponses);

    const client = getOpenAIClient();
    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are an expert AI evaluator. Your job is to analyze multiple AI responses to the same prompt and either select the best one or combine the best parts from multiple responses.'
        },
        {
          role: 'user',
          content: judgePrompt
        }
      ],
      max_tokens: 2048,
      temperature: 0.3 // Lower temperature for more consistent evaluation
    });

    const processingTime = Date.now() - startTime;
    const judgeResponse = response.choices[0]?.message?.content || '';

    // Parse the judge's decision
    const result = parseJudgeResponse(judgeResponse, validResponses);

    // Calculate cost
    const promptTokens = response.usage?.prompt_tokens || 0;
    const responseTokens = response.usage?.completion_tokens || 0;
    const estimatedCost =
      (promptTokens / 1_000_000) * 0.15 +
      (responseTokens / 1_000_000) * 0.60;

    return {
      ...result,
      processingTime,
      estimatedCost
    };

  } catch (error) {
    console.error('Judge AI error:', error);

    // Fallback: return the first valid response
    const validResponses = responses.filter(r => !r.error && r.response);
    if (validResponses.length > 0) {
      return {
        recommendedResponse: validResponses[0].response,
        reasoning: 'Judge AI failed - using first available response',
        selectedProvider: validResponses[0].provider,
        confidence: 0.5,
        processingTime: Date.now() - startTime,
        estimatedCost: 0
      };
    }

    return {
      recommendedResponse: 'All AI providers encountered errors.',
      reasoning: 'Judge AI failed and no valid responses available',
      confidence: 0,
      processingTime: Date.now() - startTime,
      estimatedCost: 0
    };
  }
}

/**
 * Build the prompt for the judge AI
 */
function buildJudgePrompt(userPrompt: string, responses: AIResponse[]): string {
  let prompt = `User's original question: "${userPrompt}"\n\n`;
  prompt += `Here are the responses from different AI models:\n\n`;

  responses.forEach((response, index) => {
    prompt += `--- Response ${index + 1} (${response.provider.toUpperCase()}) ---\n`;
    prompt += `${response.response}\n\n`;
  });

  prompt += `Your task:\n`;
  prompt += `1. Evaluate each response for accuracy, completeness, clarity, and usefulness\n`;
  prompt += `2. Either select the single best response OR combine the best parts from multiple responses\n`;
  prompt += `3. Provide your decision in this EXACT JSON format:\n\n`;
  prompt += `{\n`;
  prompt += `  "decision": "select" or "combine",\n`;
  prompt += `  "selected_provider": "claude" or "gpt4" or "gemini" (if decision is "select"),\n`;
  prompt += `  "recommended_response": "the response text to show the user",\n`;
  prompt += `  "reasoning": "brief explanation of why you made this choice",\n`;
  prompt += `  "confidence": 0.0-1.0\n`;
  prompt += `}\n\n`;
  prompt += `If you combine responses, create a coherent answer that takes the best from each.\n`;
  prompt += `Make sure your JSON is valid and properly formatted.`;

  return prompt;
}

/**
 * Parse the judge's response
 */
function parseJudgeResponse(
  judgeResponse: string,
  validResponses: AIResponse[]
): Omit<JudgeResult, 'processingTime' | 'estimatedCost'> {
  try {
    // Try to extract JSON from the response
    const jsonMatch = judgeResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in judge response');
    }

    const decision = JSON.parse(jsonMatch[0]);

    let selectedProvider: JudgeResult['selectedProvider'] =
      decision.decision === 'combine' ? 'combined' : decision.selected_provider;

    return {
      recommendedResponse: decision.recommended_response || validResponses[0].response,
      reasoning: decision.reasoning || 'No reasoning provided',
      selectedProvider,
      confidence: decision.confidence || 0.7
    };

  } catch (error) {
    console.error('Failed to parse judge response:', error);
    console.log('Raw judge response:', judgeResponse);

    // Fallback: use the first valid response
    return {
      recommendedResponse: validResponses[0].response,
      reasoning: 'Failed to parse judge decision - using first response',
      selectedProvider: validResponses[0].provider,
      confidence: 0.5
    };
  }
}
