import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { config } from '../config';

let db: Database.Database | null = null;

export interface UsageRecord {
  id?: number;
  timestamp: string;
  provider: 'claude' | 'gpt4' | 'gemini';
  promptTokens: number;
  responseTokens: number;
  estimatedCost: number;
  prompt: string;
  response: string;
  relevanceScore?: number;
  wasBlocked: boolean;
  blockReason?: string;
}

export interface BudgetStatus {
  dailySpent: number;
  monthlySpent: number;
  dailyPrompts: number;
  monthlyPrompts: number;
  claudeSpent: number;
  gpt4Spent: number;
  geminiPrompts: number;
  isOverBudget: boolean;
  canSubmitPrompt: boolean;
  blockedReason?: string;
}

export function initDatabase(): Database.Database {
  // Ensure data directory exists
  const dataDir = path.dirname(config.databasePath);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  db = new Database(config.databasePath);
  db.pragma('journal_mode = WAL');

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS usage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TEXT NOT NULL,
      provider TEXT NOT NULL,
      prompt_tokens INTEGER NOT NULL,
      response_tokens INTEGER NOT NULL,
      estimated_cost REAL NOT NULL,
      prompt TEXT NOT NULL,
      response TEXT NOT NULL,
      relevance_score REAL,
      was_blocked INTEGER NOT NULL DEFAULT 0,
      block_reason TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_timestamp ON usage(timestamp);
    CREATE INDEX IF NOT EXISTS idx_provider ON usage(provider);

    CREATE TABLE IF NOT EXISTS budget_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TEXT NOT NULL,
      alert_type TEXT NOT NULL,
      message TEXT NOT NULL,
      current_spend REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS response_cache (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      prompt_hash TEXT NOT NULL UNIQUE,
      prompt TEXT NOT NULL,
      responses TEXT NOT NULL,
      aggregated TEXT NOT NULL,
      created_at TEXT NOT NULL,
      last_accessed TEXT NOT NULL,
      access_count INTEGER NOT NULL DEFAULT 1
    );

    CREATE INDEX IF NOT EXISTS idx_prompt_hash ON response_cache(prompt_hash);
    CREATE INDEX IF NOT EXISTS idx_created_at ON response_cache(created_at);
  `);

  console.log('Database initialized at:', config.databasePath);
  return db;
}

export function getDatabase(): Database.Database {
  if (!db) {
    return initDatabase();
  }
  return db;
}

export function recordUsage(record: UsageRecord): void {
  const db = getDatabase();
  const stmt = db.prepare(`
    INSERT INTO usage (
      timestamp, provider, prompt_tokens, response_tokens,
      estimated_cost, prompt, response, relevance_score,
      was_blocked, block_reason
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    record.timestamp,
    record.provider,
    record.promptTokens,
    record.responseTokens,
    record.estimatedCost,
    record.prompt,
    record.response,
    record.relevanceScore || null,
    record.wasBlocked ? 1 : 0,
    record.blockReason || null
  );
}

export function getBudgetStatus(): BudgetStatus {
  const db = getDatabase();
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  // Daily stats
  const dailyStats = db.prepare(`
    SELECT
      SUM(estimated_cost) as spent,
      COUNT(*) as prompts
    FROM usage
    WHERE date(timestamp) = ? AND was_blocked = 0
  `).get(today) as { spent: number | null; prompts: number | null };

  // Monthly stats
  const monthlyStats = db.prepare(`
    SELECT
      SUM(estimated_cost) as spent,
      COUNT(*) as prompts
    FROM usage
    WHERE timestamp >= ? AND was_blocked = 0
  `).get(monthStart) as { spent: number | null; prompts: number | null };

  // Provider-specific stats (monthly)
  const claudeStats = db.prepare(`
    SELECT SUM(estimated_cost) as spent
    FROM usage
    WHERE provider = 'claude' AND timestamp >= ? AND was_blocked = 0
  `).get(monthStart) as { spent: number | null };

  const gpt4Stats = db.prepare(`
    SELECT SUM(estimated_cost) as spent
    FROM usage
    WHERE provider = 'gpt4' AND timestamp >= ? AND was_blocked = 0
  `).get(monthStart) as { spent: number | null };

  const geminiStats = db.prepare(`
    SELECT COUNT(*) as prompts
    FROM usage
    WHERE provider = 'gemini' AND date(timestamp) = ? AND was_blocked = 0
  `).get(today) as { prompts: number | null };

  const dailySpent = dailyStats?.spent || 0;
  const monthlySpent = monthlyStats?.spent || 0;
  const dailyPrompts = dailyStats?.prompts || 0;
  const monthlyPrompts = monthlyStats?.prompts || 0;
  const claudeSpent = claudeStats?.spent || 0;
  const gpt4Spent = gpt4Stats?.spent || 0;
  const geminiPrompts = geminiStats?.prompts || 0;

  let isOverBudget = false;
  let blockedReason: string | undefined;

  if (config.tempGateEnabled) {
    // Check if any provider has exceeded free credits
    if (claudeSpent >= config.claudeFreeCredit) {
      isOverBudget = true;
      blockedReason = `Claude free credit exhausted ($${claudeSpent.toFixed(2)}/$${config.claudeFreeCredit})`;
    } else if (gpt4Spent >= config.gpt4FreeCredit) {
      isOverBudget = true;
      blockedReason = `GPT-4 free credit exhausted ($${gpt4Spent.toFixed(2)}/$${config.gpt4FreeCredit})`;
    } else if (geminiPrompts >= config.geminiDailyPromptLimit) {
      isOverBudget = true;
      blockedReason = `Gemini daily prompt limit reached (${geminiPrompts}/${config.geminiDailyPromptLimit})`;
    }
  }

  // Always check budget limits
  if (dailySpent >= config.dailyBudgetLimit) {
    isOverBudget = true;
    blockedReason = `Daily budget limit reached ($${dailySpent.toFixed(2)}/$${config.dailyBudgetLimit})`;
  } else if (monthlySpent >= config.monthlyBudgetLimit) {
    isOverBudget = true;
    blockedReason = `Monthly budget limit reached ($${monthlySpent.toFixed(2)}/$${config.monthlyBudgetLimit})`;
  }

  return {
    dailySpent,
    monthlySpent,
    dailyPrompts,
    monthlyPrompts,
    claudeSpent,
    gpt4Spent,
    geminiPrompts,
    isOverBudget,
    canSubmitPrompt: !isOverBudget,
    blockedReason
  };
}

export function recordAlert(alertType: string, message: string, currentSpend: number): void {
  const db = getDatabase();
  const stmt = db.prepare(`
    INSERT INTO budget_alerts (timestamp, alert_type, message, current_spend)
    VALUES (?, ?, ?, ?)
  `);
  stmt.run(new Date().toISOString(), alertType, message, currentSpend);
}

export function getRecentUsage(limit: number = 10): UsageRecord[] {
  const db = getDatabase();
  const rows = db.prepare(`
    SELECT
      id, timestamp, provider, prompt_tokens, response_tokens,
      estimated_cost, prompt, response, relevance_score,
      was_blocked, block_reason
    FROM usage
    ORDER BY timestamp DESC
    LIMIT ?
  `).all(limit) as any[];

  return rows.map(row => ({
    id: row.id,
    timestamp: row.timestamp,
    provider: row.provider,
    promptTokens: row.prompt_tokens,
    responseTokens: row.response_tokens,
    estimatedCost: row.estimated_cost,
    prompt: row.prompt,
    response: row.response,
    relevanceScore: row.relevance_score,
    wasBlocked: row.was_blocked === 1,
    blockReason: row.block_reason
  }));
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}
