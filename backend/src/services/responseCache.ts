import crypto from 'crypto';
import { getDatabase } from '../models/database';
import { config } from '../config';
import { AggregatedResponse } from './responseAggregator';
import { AIResponse } from './aiProviders';

export interface CachedResponse {
  id?: number;
  promptHash: string;
  prompt: string;
  responses: AIResponse[];
  aggregated: AggregatedResponse;
  createdAt: string;
  lastAccessed: string;
  accessCount: number;
}

/**
 * Generate a hash for the prompt (for cache lookup)
 */
function hashPrompt(prompt: string): string {
  const normalized = prompt.toLowerCase().trim();
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

/**
 * Check if a cached response exists for this prompt
 */
export function getCachedResponse(prompt: string): CachedResponse | null {
  if (!config.cacheEnabled) {
    return null;
  }

  try {
    const db = getDatabase();
    const hash = hashPrompt(prompt);

    const row = db.prepare(`
      SELECT *
      FROM response_cache
      WHERE prompt_hash = ?
    `).get(hash) as any;

    if (!row) {
      return null;
    }

    // Update access stats
    db.prepare(`
      UPDATE response_cache
      SET last_accessed = ?,
          access_count = access_count + 1
      WHERE id = ?
    `).run(new Date().toISOString(), row.id);

    console.log(`✓ Cache HIT for prompt (hash: ${hash.substring(0, 8)}...)`);

    return {
      id: row.id,
      promptHash: row.prompt_hash,
      prompt: row.prompt,
      responses: JSON.parse(row.responses),
      aggregated: JSON.parse(row.aggregated),
      createdAt: row.created_at,
      lastAccessed: row.last_accessed,
      accessCount: row.access_count
    };
  } catch (error) {
    console.error('Error getting cached response:', error);
    return null;
  }
}

/**
 * Save a response to the cache
 */
export function cacheResponse(
  prompt: string,
  responses: AIResponse[],
  aggregated: AggregatedResponse
): void {
  if (!config.cacheEnabled) {
    return;
  }

  try {
    const db = getDatabase();
    const hash = hashPrompt(prompt);
    const now = new Date().toISOString();

    db.prepare(`
      INSERT OR REPLACE INTO response_cache
      (prompt_hash, prompt, responses, aggregated, created_at, last_accessed, access_count)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `).run(
      hash,
      prompt,
      JSON.stringify(responses),
      JSON.stringify(aggregated),
      now,
      now
    );

    console.log(`✓ Cached response for prompt (hash: ${hash.substring(0, 8)}...)`);
  } catch (error) {
    console.error('Error caching response:', error);
  }
}

/**
 * Clear old cache entries (older than 30 days)
 */
export function clearOldCache(): number {
  try {
    const db = getDatabase();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const result = db.prepare(`
      DELETE FROM response_cache
      WHERE created_at < ?
    `).run(thirtyDaysAgo.toISOString());

    if (result.changes > 0) {
      console.log(`Cleared ${result.changes} old cache entries`);
    }

    return result.changes;
  } catch (error) {
    console.error('Error clearing old cache:', error);
    return 0;
  }
}

/**
 * Get cache statistics
 */
export function getCacheStats(): {
  totalEntries: number;
  totalAccesses: number;
  averageAccessCount: number;
  oldestEntry: string | null;
  newestEntry: string | null;
} {
  try {
    const db = getDatabase();

    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_entries,
        SUM(access_count) as total_accesses,
        AVG(access_count) as avg_access_count,
        MIN(created_at) as oldest_entry,
        MAX(created_at) as newest_entry
      FROM response_cache
    `).get() as any;

    return {
      totalEntries: stats.total_entries || 0,
      totalAccesses: stats.total_accesses || 0,
      averageAccessCount: stats.avg_access_count || 0,
      oldestEntry: stats.oldest_entry,
      newestEntry: stats.newest_entry
    };
  } catch (error) {
    console.error('Error getting cache stats:', error);
    return {
      totalEntries: 0,
      totalAccesses: 0,
      averageAccessCount: 0,
      oldestEntry: null,
      newestEntry: null
    };
  }
}
