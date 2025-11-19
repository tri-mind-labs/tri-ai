import axios from 'axios';

const API_BASE_URL = '/api';

export interface ChatResponse {
  success: boolean;
  relevanceScore: number;
  aggregated: {
    responses: Array<{
      provider: string;
      response: string;
      promptTokens: number;
      responseTokens: number;
      estimatedCost: number;
      error?: string;
      processingTime: number;
    }>;
    summary: {
      totalCost: number;
      totalTime: number;
      successCount: number;
      errorCount: number;
    };
    analysis: {
      agreements: string[];
      disagreements: string[];
      uniqueInsights: Array<{ provider: string; insight: string }>;
    };
    consensus?: string;
  };
  judgeResult?: {
    recommendedResponse: string;
    reasoning: string;
    selectedProvider?: 'claude' | 'gpt4' | 'gemini' | 'combined';
    confidence: number;
  };
  budgetStatus: {
    dailySpent: number;
    monthlySpent: number;
    dailyRemaining: number;
    monthlyRemaining: number;
  };
}

export interface BudgetStatus {
  status: string;
  testingMode: boolean;
  tempGateEnabled: boolean;
  budget: {
    daily: {
      spent: string;
      limit: string;
      remaining: string;
      percentage: string;
    };
    monthly: {
      spent: string;
      limit: string;
      remaining: string;
      percentage: string;
    };
    providers: {
      claude: { spent: string; limit: string; remaining: string };
      gpt4: { spent: string; limit: string; remaining: string };
      gemini: { prompts: number; limit: number; remaining: number };
    };
  };
  prompts: {
    daily: number;
    monthly: number;
  };
  canSubmitPrompt: boolean;
  blockedReason?: string;
}

export interface Config {
  testingMode: boolean;
  tempGateEnabled: boolean;
  limits: {
    dailyBudget: number;
    monthlyBudget: number;
    claudeFreeCredit: number;
    gpt4FreeCredit: number;
    geminiDailyPromptLimit: number;
  };
  apiKeysConfigured: {
    anthropic: boolean;
    openai: boolean;
    google: boolean;
  };
}

export async function sendChatMessage(prompt: string): Promise<ChatResponse> {
  const response = await axios.post(`${API_BASE_URL}/chat`, { prompt });
  return response.data;
}

export async function getBudgetStatus(): Promise<BudgetStatus> {
  const response = await axios.get(`${API_BASE_URL}/status/budget`);
  return response.data;
}

export async function getConfig(): Promise<Config> {
  const response = await axios.get(`${API_BASE_URL}/status/config`);
  return response.data;
}

export async function getUsageHistory(limit: number = 20): Promise<any> {
  const response = await axios.get(`${API_BASE_URL}/status/usage?limit=${limit}`);
  return response.data;
}

export async function getHealth(): Promise<any> {
  const response = await axios.get(`${API_BASE_URL}/status/health`);
  return response.data;
}
