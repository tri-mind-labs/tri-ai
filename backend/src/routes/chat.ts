import { Router, Request, Response } from 'express';
import { checkRelevance } from '../utils/relevanceChecker';
import { callAllProviders } from '../services/aiProviders';
import { aggregateResponses } from '../services/responseAggregator';
import { recordUsage, getBudgetStatus } from '../models/database';

const router = Router();

/**
 * POST /api/chat
 * Send a prompt to all AI providers and get aggregated responses
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { prompt } = req.body;

    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({
        error: 'Invalid request',
        message: 'Prompt is required and must be a string'
      });
      return;
    }

    console.log('\n=== New Chat Request ===');
    console.log('Prompt:', prompt.substring(0, 100) + (prompt.length > 100 ? '...' : ''));

    // Step 1: Check relevance
    console.log('Step 1: Checking relevance...');
    const relevanceCheck = checkRelevance(prompt);

    if (!relevanceCheck.isRelevant) {
      console.log('❌ Prompt rejected - not relevant');
      console.log('Reason:', relevanceCheck.reason);

      // Record blocked request
      recordUsage({
        timestamp: new Date().toISOString(),
        provider: 'claude', // Just for tracking
        promptTokens: 0,
        responseTokens: 0,
        estimatedCost: 0,
        prompt,
        response: '',
        relevanceScore: relevanceCheck.score,
        wasBlocked: true,
        blockReason: relevanceCheck.reason
      });

      res.status(400).json({
        error: 'Prompt rejected',
        message: relevanceCheck.reason,
        score: relevanceCheck.score,
        suggestions: relevanceCheck.suggestions
      });
      return;
    }

    console.log('✓ Relevance check passed (score:', relevanceCheck.score.toFixed(2), ')');

    // Step 2: Get budget status (already checked by middleware, but get latest)
    const budgetStatus = getBudgetStatus();
    console.log('Step 2: Budget status - OK');

    // Step 3: Call all AI providers in parallel
    console.log('Step 3: Calling all AI providers...');
    const responses = await callAllProviders(prompt);

    // Step 4: Aggregate and analyze responses
    console.log('Step 4: Aggregating responses...');
    const aggregated = aggregateResponses(responses);

    // Step 5: Record usage for each provider
    console.log('Step 5: Recording usage...');
    for (const response of responses) {
      recordUsage({
        timestamp: new Date().toISOString(),
        provider: response.provider,
        promptTokens: response.promptTokens,
        responseTokens: response.responseTokens,
        estimatedCost: response.estimatedCost,
        prompt,
        response: response.response,
        relevanceScore: relevanceCheck.score,
        wasBlocked: false
      });
    }

    console.log('✓ Request completed successfully');
    console.log('Total cost: $' + aggregated.summary.totalCost.toFixed(4));
    console.log('Total time:', aggregated.summary.totalTime + 'ms');

    // Return aggregated response
    res.json({
      success: true,
      relevanceScore: relevanceCheck.score,
      aggregated,
      budgetStatus: {
        dailySpent: budgetStatus.dailySpent,
        monthlySpent: budgetStatus.monthlySpent,
        dailyRemaining: Math.max(0, 5 - budgetStatus.dailySpent),
        monthlyRemaining: Math.max(0, 15 - budgetStatus.monthlySpent)
      }
    });
  } catch (error) {
    console.error('Chat endpoint error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
