import { AIResponse } from './aiProviders';

export interface AggregatedResponse {
  responses: AIResponse[];
  summary: {
    totalCost: number;
    totalTime: number;
    successCount: number;
    errorCount: number;
  };
  analysis: {
    agreements: string[];
    disagreements: string[];
    uniqueInsights: { provider: string; insight: string }[];
  };
  consensus?: string;
}

/**
 * Aggregate and analyze responses from multiple AI providers
 */
export function aggregateResponses(responses: AIResponse[]): AggregatedResponse {
  // Calculate summary statistics
  const totalCost = responses.reduce((sum, r) => sum + r.estimatedCost, 0);
  const totalTime = Math.max(...responses.map(r => r.processingTime));
  const successCount = responses.filter(r => !r.error && r.response).length;
  const errorCount = responses.filter(r => r.error).length;

  // Analyze responses
  const analysis = analyzeResponses(responses);

  // Generate consensus if all providers succeeded
  const consensus = successCount === responses.length
    ? generateConsensus(responses)
    : undefined;

  return {
    responses,
    summary: {
      totalCost,
      totalTime,
      successCount,
      errorCount
    },
    analysis,
    consensus
  };
}

/**
 * Analyze responses for agreements and disagreements
 */
function analyzeResponses(responses: AIResponse[]): {
  agreements: string[];
  disagreements: string[];
  uniqueInsights: { provider: string; insight: string }[];
} {
  const validResponses = responses.filter(r => !r.error && r.response);

  if (validResponses.length < 2) {
    return {
      agreements: [],
      disagreements: [],
      uniqueInsights: validResponses.map(r => ({
        provider: r.provider,
        insight: r.response
      }))
    };
  }

  // Simple keyword-based analysis
  const agreements: string[] = [];
  const disagreements: string[] = [];
  const uniqueInsights: { provider: string; insight: string }[] = [];

  // Find common themes (simple approach - can be enhanced with NLP)
  const keywords = extractKeywords(validResponses);
  const commonKeywords = keywords.filter(kw => kw.count >= 2);

  if (commonKeywords.length > 0) {
    agreements.push(`All AIs mention: ${commonKeywords.map(kw => kw.word).slice(0, 5).join(', ')}`);
  }

  // Identify unique insights (responses that are significantly different)
  for (const response of validResponses) {
    const responseWords = new Set(
      response.response.toLowerCase().split(/\s+/).filter(w => w.length > 3)
    );

    // Check if this response has unique content
    let uniqueWordCount = 0;
    for (const word of responseWords) {
      const appearInOthers = validResponses
        .filter(r => r.provider !== response.provider)
        .some(r => r.response.toLowerCase().includes(word));

      if (!appearInOthers) {
        uniqueWordCount++;
      }
    }

    // If response has significant unique content
    if (uniqueWordCount > 5) {
      // Extract first unique sentence
      const sentences = response.response.split(/[.!?]+/).filter(s => s.trim().length > 20);
      if (sentences.length > 0) {
        uniqueInsights.push({
          provider: response.provider.toUpperCase(),
          insight: sentences[0].trim() + '...'
        });
      }
    }
  }

  // Check for contradictions
  const contradictionKeywords = ['however', 'but', 'although', 'disagree', 'incorrect', 'wrong'];
  for (const response of validResponses) {
    const hasContradiction = contradictionKeywords.some(kw =>
      response.response.toLowerCase().includes(kw)
    );

    if (hasContradiction) {
      disagreements.push(`${response.provider.toUpperCase()} presents a different perspective`);
    }
  }

  return {
    agreements,
    disagreements: disagreements.length > 0 ? disagreements : ['All AIs generally agree'],
    uniqueInsights
  };
}

/**
 * Extract keywords from responses
 */
function extractKeywords(responses: AIResponse[]): { word: string; count: number }[] {
  const wordCounts = new Map<string, number>();

  for (const response of responses) {
    const words = response.response
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(w => w.length > 4); // Only words longer than 4 chars

    for (const word of words) {
      wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
    }
  }

  return Array.from(wordCounts.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Generate a consensus summary
 */
function generateConsensus(responses: AIResponse[]): string {
  const validResponses = responses.filter(r => !r.error && r.response);

  if (validResponses.length === 0) {
    return 'No valid responses to generate consensus';
  }

  if (validResponses.length === 1) {
    return validResponses[0].response;
  }

  // For simplicity, we'll indicate that all providers responded
  // In a more advanced version, you could use an LLM to synthesize the responses
  const providers = validResponses.map(r => r.provider.toUpperCase()).join(', ');

  return `All ${validResponses.length} AI providers (${providers}) have responded. Review individual responses below for detailed insights and any differences in perspective.`;
}

/**
 * Format response for display
 */
export function formatResponse(aggregated: AggregatedResponse): string {
  let output = '\n=== MULTI-AI RESPONSE ===\n\n';

  // Summary
  output += `Cost: $${aggregated.summary.totalCost.toFixed(4)} | `;
  output += `Time: ${aggregated.summary.totalTime}ms | `;
  output += `Success: ${aggregated.summary.successCount}/${aggregated.responses.length}\n\n`;

  // Individual responses
  for (const response of aggregated.responses) {
    output += `--- ${response.provider.toUpperCase()} ---\n`;

    if (response.error) {
      output += `ERROR: ${response.error}\n`;
    } else {
      output += `${response.response}\n`;
      output += `(${response.responseTokens} tokens, $${response.estimatedCost.toFixed(4)}, ${response.processingTime}ms)\n`;
    }
    output += '\n';
  }

  // Analysis
  if (aggregated.analysis.agreements.length > 0) {
    output += '--- AGREEMENTS ---\n';
    for (const agreement of aggregated.analysis.agreements) {
      output += `✓ ${agreement}\n`;
    }
    output += '\n';
  }

  if (aggregated.analysis.disagreements.length > 0) {
    output += '--- DIFFERENT PERSPECTIVES ---\n';
    for (const disagreement of aggregated.analysis.disagreements) {
      output += `• ${disagreement}\n`;
    }
    output += '\n';
  }

  if (aggregated.analysis.uniqueInsights.length > 0) {
    output += '--- UNIQUE INSIGHTS ---\n';
    for (const insight of aggregated.analysis.uniqueInsights) {
      output += `[${insight.provider}] ${insight.insight}\n`;
    }
    output += '\n';
  }

  return output;
}
