import { Router, Request, Response } from 'express';
import { checkRelevance } from '../utils/relevanceChecker';
import { aggregateResponses } from '../services/responseAggregator';
import { recordUsage, getBudgetStatus } from '../models/database';
import { validateWithAI, cleanupPrompt } from '../services/validationAI';
import { getCachedResponse, cacheResponse } from '../services/responseCache';
import { callSelectedProviders, determineProviders } from '../services/smartRouter';
import { judgeResponses } from '../services/judgeAI';
import { config } from '../config';

const router = Router();

/**
 * POST /api/chat
 * Send a prompt to all AI providers and get aggregated responses
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    let { prompt } = req.body;
    const originalPrompt = prompt;

    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({
        error: 'Invalid request',
        message: 'Prompt is required and must be a string'
      });
      return;
    }

    console.log('\n=== New Chat Request ===');
    console.log('Original prompt:', prompt.substring(0, 100) + (prompt.length > 100 ? '...' : ''));

    // Step 1: Clean up prompt (if enabled)
    if (config.promptCleanupEnabled) {
      const cleaned = cleanupPrompt(prompt);
      if (cleaned !== prompt) {
        console.log('Step 1: Prompt cleaned');
        console.log('  Before:', prompt.substring(0, 80));
        console.log('  After:', cleaned.substring(0, 80));
        prompt = cleaned;
      } else {
        console.log('Step 1: No cleanup needed');
      }
    }

    // Step 2: Check basic relevance
    console.log('Step 2: Checking basic relevance...');
    const relevanceCheck = checkRelevance(prompt);

    if (!relevanceCheck.isRelevant) {
      console.log('❌ Prompt rejected - not relevant');
      console.log('Reason:', relevanceCheck.reason);

      recordUsage({
        timestamp: new Date().toISOString(),
        provider: 'claude',
        promptTokens: 0,
        responseTokens: 0,
        estimatedCost: 0,
        prompt: originalPrompt,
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

    // Step 3: Check cache (if enabled)
    let fromCache = false;
    let cached = null;

    if (config.cacheEnabled) {
      console.log('Step 3: Checking cache...');
      cached = getCachedResponse(prompt);

      if (cached) {
        console.log('✓ Cache HIT! Returning cached response');
        fromCache = true;

        const budgetStatus = getBudgetStatus();

        res.json({
          success: true,
          fromCache: true,
          relevanceScore: relevanceCheck.score,
          aggregated: cached.aggregated,
          budgetStatus: {
            dailySpent: budgetStatus.dailySpent,
            monthlySpent: budgetStatus.monthlySpent,
            dailyRemaining: Math.max(0, config.dailyBudgetLimit - budgetStatus.dailySpent),
            monthlyRemaining: Math.max(0, config.monthlyBudgetLimit - budgetStatus.monthlySpent)
          },
          featureFlags: {
            validationAiEnabled: config.validationAiEnabled,
            cacheEnabled: config.cacheEnabled,
            promptCleanupEnabled: config.promptCleanupEnabled,
            smartRoutingEnabled: config.smartRoutingEnabled
          }
        });
        return;
      }

      console.log('✗ Cache MISS - proceeding with AI calls');
    }

    // Step 4: Validation AI (if enabled)
    let validationResult = null;
    let suggestedAIs = ['claude', 'gpt4', 'gemini'] as ('claude' | 'gpt4' | 'gemini')[];

    if (config.validationAiEnabled) {
      console.log('Step 4: Running Validation AI...');
      validationResult = await validateWithAI(prompt);

      if (!validationResult.isValid) {
        console.log('❌ Validation AI rejected prompt');

        recordUsage({
          timestamp: new Date().toISOString(),
          provider: 'gemini',
          promptTokens: 0,
          responseTokens: 0,
          estimatedCost: 0,
          prompt: originalPrompt,
          response: '',
          relevanceScore: validationResult.score,
          wasBlocked: true,
          blockReason: validationResult.reason
        });

        res.status(400).json({
          error: 'Prompt rejected by Validation AI',
          message: validationResult.reason,
          score: validationResult.score
        });
        return;
      }

      console.log('✓ Validation passed:', validationResult.reason);
      suggestedAIs = validationResult.suggestedAIs;
      console.log('  Suggested AIs:', suggestedAIs.join(', '));
    }

    // Step 5: Determine which providers to use (smart routing)
    const providersToUse = determineProviders(suggestedAIs);
    console.log('Step 5: Smart routing - using:', providersToUse.join(', '));

    // Step 6: Call selected AI providers
    console.log('Step 6: Calling AI providers...');
    const responses = await callSelectedProviders(prompt, providersToUse);

    // Step 7: Aggregate and analyze responses
    console.log('Step 7: Aggregating responses...');
    const aggregated = aggregateResponses(responses);

    // Step 7.5: Use Judge AI to pick/combine best response (if enabled)
    let judgeResult = null;
    if (config.judgeAiEnabled) {
      console.log('Step 7.5: Running Judge AI to select best response...');
      judgeResult = await judgeResponses(prompt, responses);
      console.log('✓ Judge selected:', judgeResult.selectedProvider || 'combined');
      console.log('  Confidence:', (judgeResult.confidence * 100).toFixed(0) + '%');
      console.log('  Reasoning:', judgeResult.reasoning);
    }

    // Step 8: Cache the response (if enabled)
    if (config.cacheEnabled) {
      console.log('Step 8: Caching response...');
      cacheResponse(prompt, responses, aggregated);
    }

    // Step 9: Record usage for each provider
    console.log('Step 9: Recording usage...');
    for (const response of responses) {
      recordUsage({
        timestamp: new Date().toISOString(),
        provider: response.provider,
        promptTokens: response.promptTokens,
        responseTokens: response.responseTokens,
        estimatedCost: response.estimatedCost,
        prompt: originalPrompt,
        response: response.response,
        relevanceScore: relevanceCheck.score,
        wasBlocked: false
      });
    }

    console.log('✓ Request completed successfully');
    console.log('Total cost: $' + aggregated.summary.totalCost.toFixed(4));
    console.log('Total time:', aggregated.summary.totalTime + 'ms');

    // Get updated budget status
    const budgetStatus = getBudgetStatus();

    // Return aggregated response
    res.json({
      success: true,
      fromCache: false,
      relevanceScore: relevanceCheck.score,
      validationResult: validationResult ? {
        needsAllThreeAIs: validationResult.needsAllThreeAIs,
        suggestedAIs: validationResult.suggestedAIs,
        reason: validationResult.reason
      } : undefined,
      providersUsed: providersToUse,
      aggregated,
      judgeResult: judgeResult ? {
        recommendedResponse: judgeResult.recommendedResponse,
        reasoning: judgeResult.reasoning,
        selectedProvider: judgeResult.selectedProvider,
        confidence: judgeResult.confidence
      } : undefined,
      budgetStatus: {
        dailySpent: budgetStatus.dailySpent,
        monthlySpent: budgetStatus.monthlySpent,
        dailyRemaining: Math.max(0, config.dailyBudgetLimit - budgetStatus.dailySpent),
        monthlyRemaining: Math.max(0, config.monthlyBudgetLimit - budgetStatus.monthlySpent)
      },
      featureFlags: {
        validationAiEnabled: config.validationAiEnabled,
        cacheEnabled: config.cacheEnabled,
        promptCleanupEnabled: config.promptCleanupEnabled,
        smartRoutingEnabled: config.smartRoutingEnabled,
        judgeAiEnabled: config.judgeAiEnabled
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
