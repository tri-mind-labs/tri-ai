/**
 * Relevance Checker
 *
 * Prevents wasteful API calls on trivial or irrelevant prompts.
 * Uses simple heuristics to score prompt quality.
 */

export interface RelevanceResult {
  isRelevant: boolean;
  score: number;
  reason?: string;
  suggestions?: string[];
}

const TRIVIAL_PATTERNS = [
  /^(hi|hey|hello|yo|sup)$/i,
  /^(test|testing|1|2|3|test123)$/i,
  /^(ok|okay|k|kk)$/i,
  /^(lol|haha|lmao|rofl)$/i,
  /^(\?+|!+|\.+)$/,
  /^(bye|goodbye|cya|see ya)$/i
];

const SPAM_PATTERNS = [
  /(.)\1{10,}/, // Repeated characters
  /^[^a-zA-Z0-9\s]{20,}$/, // Too many special chars
];

const MIN_LENGTH = 3;
const MAX_LENGTH = 5000;
const MIN_WORD_COUNT = 2;

export function checkRelevance(prompt: string): RelevanceResult {
  const trimmed = prompt.trim();

  // Check length
  if (trimmed.length < MIN_LENGTH) {
    return {
      isRelevant: false,
      score: 0,
      reason: 'Prompt is too short',
      suggestions: ['Please provide a more detailed question or request']
    };
  }

  if (trimmed.length > MAX_LENGTH) {
    return {
      isRelevant: false,
      score: 0,
      reason: 'Prompt is too long',
      suggestions: [`Please keep prompts under ${MAX_LENGTH} characters`]
    };
  }

  // Check for trivial patterns
  for (const pattern of TRIVIAL_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        isRelevant: false,
        score: 0.1,
        reason: 'Prompt appears to be trivial or a greeting',
        suggestions: [
          'Please ask a meaningful question',
          'Try: "Explain quantum computing" or "Write a Python function to sort a list"'
        ]
      };
    }
  }

  // Check for spam patterns
  for (const pattern of SPAM_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        isRelevant: false,
        score: 0,
        reason: 'Prompt appears to be spam or invalid',
        suggestions: ['Please provide a valid question or request']
      };
    }
  }

  // Check word count
  const words = trimmed.split(/\s+/).filter(w => w.length > 0);
  if (words.length < MIN_WORD_COUNT) {
    return {
      isRelevant: false,
      score: 0.3,
      reason: 'Prompt is too brief',
      suggestions: ['Please provide more context or detail in your question']
    };
  }

  // Calculate quality score
  let score = 0.5; // Base score

  // Bonus for length (more detailed)
  if (trimmed.length > 20) score += 0.1;
  if (trimmed.length > 50) score += 0.1;

  // Bonus for word count
  if (words.length >= 5) score += 0.1;
  if (words.length >= 10) score += 0.1;

  // Bonus for question marks (asking questions)
  if (trimmed.includes('?')) score += 0.05;

  // Bonus for technical keywords (indicates real questions)
  const technicalKeywords = [
    'how', 'what', 'why', 'when', 'where', 'explain', 'describe',
    'compare', 'difference', 'best', 'recommend', 'help', 'solve',
    'create', 'build', 'develop', 'code', 'function', 'algorithm'
  ];

  const lowerPrompt = trimmed.toLowerCase();
  let keywordMatches = 0;
  for (const keyword of technicalKeywords) {
    if (lowerPrompt.includes(keyword)) {
      keywordMatches++;
    }
  }
  score += Math.min(0.2, keywordMatches * 0.05);

  // Clamp score to [0, 1]
  score = Math.max(0, Math.min(1, score));

  // Threshold for relevance (0.5)
  const isRelevant = score >= 0.5;

  return {
    isRelevant,
    score,
    reason: isRelevant ? 'Prompt appears relevant and meaningful' : 'Prompt quality is below threshold',
    suggestions: isRelevant ? undefined : [
      'Add more detail to your question',
      'Be specific about what you want to know or accomplish',
      'Include context or examples'
    ]
  };
}

/**
 * Estimate token count (rough approximation)
 * Used for cost estimation before making API calls
 */
export function estimateTokens(text: string): number {
  // Rough estimate: 1 token ≈ 4 characters
  // This is approximate - actual tokenization varies by model
  return Math.ceil(text.length / 4);
}

/**
 * Calculate estimated cost for a prompt across all providers
 */
export function estimateCost(promptText: string): {
  claude: number;
  gpt4: number;
  gemini: number;
  total: number;
} {
  const tokens = estimateTokens(promptText);

  // Assuming average response is 3x the prompt length
  const estimatedResponseTokens = tokens * 3;

  // Cost per 1K tokens
  const claudeCost = (tokens / 1000) * 0.003 + (estimatedResponseTokens / 1000) * 0.015;
  const gpt4Cost = (tokens / 1000) * 0.03 + (estimatedResponseTokens / 1000) * 0.06;
  const geminiCost = 0; // Free tier

  return {
    claude: claudeCost,
    gpt4: gpt4Cost,
    gemini: geminiCost,
    total: claudeCost + gpt4Cost + geminiCost
  };
}
