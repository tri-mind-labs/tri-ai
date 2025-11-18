import { Request, Response, NextFunction } from 'express';
import { getBudgetStatus, recordAlert } from '../models/database';
import { config } from '../config';

/**
 * Budget Guardian Middleware
 *
 * This middleware enforces budget limits and spending gates.
 * It blocks requests when:
 * 1. Testing mode is enabled AND free credits are exhausted
 * 2. Daily budget limit is reached
 * 3. Monthly budget limit is reached
 */
export function budgetGuardian(req: Request, res: Response, next: NextFunction): void {
  try {
    const status = getBudgetStatus();

    // Log current status
    console.log('Budget Guardian Check:', {
      testingMode: config.testingMode,
      tempGateEnabled: config.tempGateEnabled,
      dailySpent: status.dailySpent.toFixed(4),
      monthlySpent: status.monthlySpent.toFixed(4),
      claudeSpent: status.claudeSpent.toFixed(4),
      gpt4Spent: status.gpt4Spent.toFixed(4),
      geminiPrompts: status.geminiPrompts,
      canSubmitPrompt: status.canSubmitPrompt
    });

    // Check if prompt can be submitted
    if (!status.canSubmitPrompt) {
      // Record alert
      recordAlert(
        'BUDGET_EXCEEDED',
        status.blockedReason || 'Budget limit exceeded',
        status.monthlySpent
      );

      // Return detailed error response
      res.status(429).json({
        error: 'Budget limit exceeded',
        message: status.blockedReason,
        budgetStatus: {
          dailySpent: `$${status.dailySpent.toFixed(2)}`,
          dailyLimit: `$${config.dailyBudgetLimit.toFixed(2)}`,
          monthlySpent: `$${status.monthlySpent.toFixed(2)}`,
          monthlyLimit: `$${config.monthlyBudgetLimit.toFixed(2)}`,
          claudeSpent: `$${status.claudeSpent.toFixed(2)}`,
          claudeLimit: `$${config.claudeFreeCredit.toFixed(2)}`,
          gpt4Spent: `$${status.gpt4Spent.toFixed(2)}`,
          gpt4Limit: `$${config.gpt4FreeCredit.toFixed(2)}`,
          geminiPrompts: status.geminiPrompts,
          geminiLimit: config.geminiDailyPromptLimit
        },
        suggestions: [
          config.tempGateEnabled ? 'Disable TEMP_GATE_ENABLED in .env to continue (will incur costs)' : null,
          'Wait until tomorrow for daily limits to reset',
          'Wait until next month for monthly limits to reset',
          'Increase budget limits in .env file'
        ].filter(Boolean)
      });
      return;
    }

    // Check for warnings (80% of limit)
    const dailyWarningThreshold = config.dailyBudgetLimit * 0.8;
    const monthlyWarningThreshold = config.monthlyBudgetLimit * 0.8;

    if (status.dailySpent >= dailyWarningThreshold && status.dailySpent < config.dailyBudgetLimit) {
      console.warn(`⚠️  Warning: Daily budget at ${((status.dailySpent / config.dailyBudgetLimit) * 100).toFixed(1)}%`);
    }

    if (status.monthlySpent >= monthlyWarningThreshold && status.monthlySpent < config.monthlyBudgetLimit) {
      console.warn(`⚠️  Warning: Monthly budget at ${((status.monthlySpent / config.monthlyBudgetLimit) * 100).toFixed(1)}%`);
    }

    // Attach budget status to request for downstream use
    (req as any).budgetStatus = status;

    next();
  } catch (error) {
    console.error('Budget Guardian error:', error);
    res.status(500).json({
      error: 'Internal error checking budget status',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Get current budget status (for dashboard/monitoring)
 */
export function getBudgetStatusHandler(req: Request, res: Response): void {
  try {
    const status = getBudgetStatus();

    res.json({
      status: status.canSubmitPrompt ? 'OK' : 'BLOCKED',
      testingMode: config.testingMode,
      tempGateEnabled: config.tempGateEnabled,
      budget: {
        daily: {
          spent: `$${status.dailySpent.toFixed(4)}`,
          limit: `$${config.dailyBudgetLimit.toFixed(2)}`,
          remaining: `$${Math.max(0, config.dailyBudgetLimit - status.dailySpent).toFixed(4)}`,
          percentage: ((status.dailySpent / config.dailyBudgetLimit) * 100).toFixed(1) + '%'
        },
        monthly: {
          spent: `$${status.monthlySpent.toFixed(4)}`,
          limit: `$${config.monthlyBudgetLimit.toFixed(2)}`,
          remaining: `$${Math.max(0, config.monthlyBudgetLimit - status.monthlySpent).toFixed(4)}`,
          percentage: ((status.monthlySpent / config.monthlyBudgetLimit) * 100).toFixed(1) + '%'
        },
        providers: {
          claude: {
            spent: `$${status.claudeSpent.toFixed(4)}`,
            limit: `$${config.claudeFreeCredit.toFixed(2)}`,
            remaining: `$${Math.max(0, config.claudeFreeCredit - status.claudeSpent).toFixed(4)}`
          },
          gpt4: {
            spent: `$${status.gpt4Spent.toFixed(4)}`,
            limit: `$${config.gpt4FreeCredit.toFixed(2)}`,
            remaining: `$${Math.max(0, config.gpt4FreeCredit - status.gpt4Spent).toFixed(4)}`
          },
          gemini: {
            prompts: status.geminiPrompts,
            limit: config.geminiDailyPromptLimit,
            remaining: Math.max(0, config.geminiDailyPromptLimit - status.geminiPrompts)
          }
        }
      },
      prompts: {
        daily: status.dailyPrompts,
        monthly: status.monthlyPrompts
      },
      canSubmitPrompt: status.canSubmitPrompt,
      blockedReason: status.blockedReason
    });
  } catch (error) {
    console.error('Error getting budget status:', error);
    res.status(500).json({
      error: 'Failed to get budget status',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}
