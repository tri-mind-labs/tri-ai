import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const config = {
  // Server
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // Testing Mode - EASY TOGGLE
  testingMode: process.env.TESTING_MODE === 'true',
  tempGateEnabled: process.env.TEMP_GATE_ENABLED === 'true',

  // Toggleable Budget-Saving Features (All ENABLED by default for safety)
  validationAiEnabled: process.env.VALIDATION_AI_ENABLED !== 'false', // Use Gemini to validate prompts first
  cacheEnabled: process.env.CACHE_ENABLED !== 'false', // Cache responses to avoid duplicate calls
  promptCleanupEnabled: process.env.PROMPT_CLEANUP_ENABLED !== 'false', // Auto-fix prompts
  smartRoutingEnabled: process.env.SMART_ROUTING_ENABLED !== 'false', // Smart 1/2/3 AI routing
  judgeAiEnabled: process.env.JUDGE_AI_ENABLED !== 'false', // Use Judge AI to pick/combine best responses

  // Budget Limits
  monthlyBudgetLimit: parseFloat(process.env.MONTHLY_BUDGET_LIMIT || '15.00'),
  dailyBudgetLimit: parseFloat(process.env.DAILY_BUDGET_LIMIT || '5.00'),

  // Provider Free Credit Limits
  claudeFreeCredit: parseFloat(process.env.CLAUDE_FREE_CREDIT || '5.00'),
  gpt4FreeCredit: parseFloat(process.env.GPT4_FREE_CREDIT || '5.00'),
  geminiDailyPromptLimit: parseInt(process.env.GEMINI_DAILY_PROMPT_LIMIT || '1500', 10),

  // API Keys
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  googleApiKey: process.env.GOOGLE_API_KEY || '',

  // Database
  databasePath: process.env.DATABASE_PATH || path.join(__dirname, '../../data/triai.db'),

  // Logging
  logLevel: process.env.LOG_LEVEL || 'info',

  // Cost estimates (per 1K tokens) - Update these based on actual pricing
  costs: {
    claude: {
      input: 0.003,  // $3 per million input tokens
      output: 0.015  // $15 per million output tokens
    },
    gpt4: {
      input: 0.03,   // $30 per million input tokens
      output: 0.06   // $60 per million output tokens
    },
    gemini: {
      input: 0.00,   // Free tier
      output: 0.00   // Free tier
    }
  }
};

// Validation
export function validateConfig(): void {
  const errors: string[] = [];

  if (!config.anthropicApiKey && !config.testingMode) {
    errors.push('ANTHROPIC_API_KEY is required');
  }
  if (!config.openaiApiKey && !config.testingMode) {
    errors.push('OPENAI_API_KEY is required');
  }
  if (!config.googleApiKey && !config.testingMode) {
    errors.push('GOOGLE_API_KEY is required');
  }

  if (errors.length > 0) {
    console.warn('Configuration warnings:', errors.join(', '));
    console.warn('Running in testing mode - some features may be limited');
  }

  console.log('Configuration loaded:');
  console.log(`- Testing Mode: ${config.testingMode ? 'ENABLED ✓' : 'DISABLED ✗'}`);
  console.log(`- Temp Gate: ${config.tempGateEnabled ? 'ENABLED ✓' : 'DISABLED ✗'}`);
  console.log(`- Validation AI: ${config.validationAiEnabled ? 'ENABLED ✓' : 'DISABLED ✗'}`);
  console.log(`- Response Cache: ${config.cacheEnabled ? 'ENABLED ✓' : 'DISABLED ✗'}`);
  console.log(`- Prompt Cleanup: ${config.promptCleanupEnabled ? 'ENABLED ✓' : 'DISABLED ✗'}`);
  console.log(`- Smart Routing: ${config.smartRoutingEnabled ? 'ENABLED ✓' : 'DISABLED ✗'}`);
  console.log(`- Judge AI: ${config.judgeAiEnabled ? 'ENABLED ✓' : 'DISABLED ✗'}`);
  console.log(`- Monthly Budget Limit: $${config.monthlyBudgetLimit}`);
  console.log(`- Daily Budget Limit: $${config.dailyBudgetLimit}`);
}
