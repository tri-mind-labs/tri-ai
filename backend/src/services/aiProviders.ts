import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config';
import { estimateTokens } from '../utils/relevanceChecker';

export interface AIResponse {
  provider: 'claude' | 'gpt4' | 'gemini';
  response: string;
  promptTokens: number;
  responseTokens: number;
  estimatedCost: number;
  error?: string;
  processingTime: number;
}

// Initialize clients
let anthropicClient: Anthropic | null = null;
let openaiClient: OpenAI | null = null;
let geminiClient: GoogleGenerativeAI | null = null;

function getAnthropicClient(): Anthropic {
  if (!anthropicClient && config.anthropicApiKey) {
    anthropicClient = new Anthropic({
      apiKey: config.anthropicApiKey
    });
  }
  if (!anthropicClient) {
    throw new Error('Anthropic API key not configured');
  }
  return anthropicClient;
}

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

function getGeminiClient(): GoogleGenerativeAI {
  if (!geminiClient && config.googleApiKey) {
    geminiClient = new GoogleGenerativeAI(config.googleApiKey);
  }
  if (!geminiClient) {
    throw new Error('Google API key not configured');
  }
  return geminiClient;
}

/**
 * Call Claude API
 */
export async function callClaude(prompt: string): Promise<AIResponse> {
  const startTime = Date.now();

  try {
    const client = getAnthropicClient();

    const response = await client.messages.create({
      model: 'claude-3-5-sonnet-20240620',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    });

    const processingTime = Date.now() - startTime;

    const responseText = response.content
      .filter(block => block.type === 'text')
      .map(block => (block as any).text)
      .join('\n');

    const promptTokens = response.usage.input_tokens;
    const responseTokens = response.usage.output_tokens;

    // Calculate cost
    const inputCost = (promptTokens / 1_000_000) * 3; // $3 per million input tokens
    const outputCost = (responseTokens / 1_000_000) * 15; // $15 per million output tokens
    const estimatedCost = inputCost + outputCost;

    return {
      provider: 'claude',
      response: responseText,
      promptTokens,
      responseTokens,
      estimatedCost,
      processingTime
    };
  } catch (error) {
    console.error('Claude API error:', error);
    return {
      provider: 'claude',
      response: '',
      promptTokens: 0,
      responseTokens: 0,
      estimatedCost: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
      processingTime: Date.now() - startTime
    };
  }
}

/**
 * Call GPT-4 API
 */
export async function callGPT4(prompt: string): Promise<AIResponse> {
  const startTime = Date.now();

  try {
    const client = getOpenAIClient();

    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 1024
    });

    const processingTime = Date.now() - startTime;

    const responseText = response.choices[0]?.message?.content || '';
    const promptTokens = response.usage?.prompt_tokens || estimateTokens(prompt);
    const responseTokens = response.usage?.completion_tokens || estimateTokens(responseText);

    // Calculate cost for GPT-4o-mini
    const inputCost = (promptTokens / 1_000_000) * 0.15; // $0.15 per million input tokens
    const outputCost = (responseTokens / 1_000_000) * 0.60; // $0.60 per million output tokens
    const estimatedCost = inputCost + outputCost;

    return {
      provider: 'gpt4',
      response: responseText,
      promptTokens,
      responseTokens,
      estimatedCost,
      processingTime
    };
  } catch (error) {
    console.error('GPT-4 API error:', error);
    return {
      provider: 'gpt4',
      response: '',
      promptTokens: 0,
      responseTokens: 0,
      estimatedCost: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
      processingTime: Date.now() - startTime
    };
  }
}

/**
 * Call Gemini API
 */
export async function callGemini(prompt: string): Promise<AIResponse> {
  const startTime = Date.now();

  // Check if API key is available
  if (!config.googleApiKey) {
    return {
      provider: 'gemini',
      response: '',
      promptTokens: 0,
      responseTokens: 0,
      estimatedCost: 0,
      error: 'Gemini API key not configured',
      processingTime: Date.now() - startTime
    };
  }

  try {
    const client = getGeminiClient();
    const model = client.getGenerativeModel({ model: 'gemini-pro' });

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const responseText = response.text();

    const processingTime = Date.now() - startTime;

    // Estimate tokens (Gemini doesn't always provide token counts in free tier)
    const promptTokens = estimateTokens(prompt);
    const responseTokens = estimateTokens(responseText);

    // Gemini free tier - no cost
    const estimatedCost = 0;

    return {
      provider: 'gemini',
      response: responseText,
      promptTokens,
      responseTokens,
      estimatedCost,
      processingTime
    };
  } catch (error) {
    console.error('Gemini API error:', error);
    return {
      provider: 'gemini',
      response: '',
      promptTokens: 0,
      responseTokens: 0,
      estimatedCost: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
      processingTime: Date.now() - startTime
    };
  }
}

/**
 * Call all AI providers in parallel
 */
export async function callAllProviders(prompt: string): Promise<AIResponse[]> {
  console.log('Calling all AI providers in parallel...');

  const startTime = Date.now();

  // Call all providers in parallel
  const [claudeResponse, gpt4Response, geminiResponse] = await Promise.all([
    callClaude(prompt),
    callGPT4(prompt),
    callGemini(prompt)
  ]);

  const totalTime = Date.now() - startTime;
  console.log(`All providers responded in ${totalTime}ms`);

  return [claudeResponse, gpt4Response, geminiResponse];
}
