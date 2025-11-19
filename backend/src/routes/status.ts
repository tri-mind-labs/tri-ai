import { Router, Request, Response } from 'express';
import { getBudgetStatus, getRecentUsage } from '../models/database';
import { getBudgetStatusHandler } from '../middleware/budgetGuardian';
import { getCacheStats } from '../services/responseCache';
import { config } from '../config';

const router = Router();

/**
 * GET /api/status/budget
 * Get current budget status
 */
router.get('/budget', getBudgetStatusHandler);

/**
 * GET /api/status/usage
 * Get recent usage history
 */
router.get('/usage', (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 20;
    const usage = getRecentUsage(limit);

    res.json({
      usage,
      count: usage.length
    });
  } catch (error) {
    console.error('Error getting usage:', error);
    res.status(500).json({
      error: 'Failed to get usage history',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/status/config
 * Get current configuration (safe subset)
 */
router.get('/config', (req: Request, res: Response) => {
  res.json({
    testingMode: config.testingMode,
    tempGateEnabled: config.tempGateEnabled,
    featureFlags: {
      validationAiEnabled: config.validationAiEnabled,
      cacheEnabled: config.cacheEnabled,
      promptCleanupEnabled: config.promptCleanupEnabled,
      smartRoutingEnabled: config.smartRoutingEnabled
    },
    limits: {
      dailyBudget: config.dailyBudgetLimit,
      monthlyBudget: config.monthlyBudgetLimit,
      claudeFreeCredit: config.claudeFreeCredit,
      gpt4FreeCredit: config.gpt4FreeCredit,
      geminiDailyPromptLimit: config.geminiDailyPromptLimit
    },
    apiKeysConfigured: {
      anthropic: !!config.anthropicApiKey,
      openai: !!config.openaiApiKey,
      google: !!config.googleApiKey
    }
  });
});

/**
 * GET /api/status/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  const budgetStatus = getBudgetStatus();

  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    system: {
      testingMode: config.testingMode,
      tempGateEnabled: config.tempGateEnabled,
      canAcceptPrompts: budgetStatus.canSubmitPrompt
    }
  });
});

/**
 * GET /api/status/cache
 * Get cache statistics
 */
router.get('/cache', (req: Request, res: Response) => {
  try {
    const stats = getCacheStats();

    res.json({
      enabled: config.cacheEnabled,
      stats
    });
  } catch (error) {
    console.error('Error getting cache stats:', error);
    res.status(500).json({
      error: 'Failed to get cache statistics',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
