import { useEffect, useState } from 'react';
import { getUsageHistory } from '../services/api';
import './BudgetDashboard.css';

interface Props {
  budgetStatus: any;
  config: any;
  onRefresh: () => void;
}

export default function BudgetDashboard({ budgetStatus, config, onRefresh }: Props) {
  const [usage, setUsage] = useState<any[]>([]);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    loadUsage();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      onRefresh();
      loadUsage();
    }, 5000); // Refresh every 5 seconds

    return () => clearInterval(interval);
  }, [autoRefresh, onRefresh]);

  const loadUsage = async () => {
    try {
      const data = await getUsageHistory(10);
      setUsage(data.usage || []);
    } catch (error) {
      console.error('Error loading usage:', error);
    }
  };

  if (!budgetStatus || !config) {
    return (
      <div className="budget-dashboard">
        <div className="loading">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="budget-dashboard">
      <div className="dashboard-header">
        <h2>Budget Dashboard</h2>
        <div className="dashboard-controls">
          <label className="auto-refresh">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh
          </label>
          <button onClick={onRefresh} className="refresh-button">
            Refresh
          </button>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Status Cards */}
        <div className="status-card">
          <h3>System Status</h3>
          <div className="status-items">
            <div className="status-item">
              <span>Testing Mode:</span>
              <span className={config.testingMode ? 'status-on' : 'status-off'}>
                {config.testingMode ? 'ON' : 'OFF'}
              </span>
            </div>
            <div className="status-item">
              <span>Temp Gate:</span>
              <span className={config.tempGateEnabled ? 'status-on' : 'status-off'}>
                {config.tempGateEnabled ? 'ENABLED' : 'DISABLED'}
              </span>
            </div>
            <div className="status-item">
              <span>Can Submit:</span>
              <span className={budgetStatus.canSubmitPrompt ? 'status-ok' : 'status-blocked'}>
                {budgetStatus.canSubmitPrompt ? 'YES' : 'NO'}
              </span>
            </div>
          </div>
        </div>

        {/* Daily Budget */}
        <div className="budget-card">
          <h3>Daily Budget</h3>
          <div className="budget-info">
            <div className="budget-bar">
              <div
                className="budget-fill"
                style={{ width: budgetStatus.budget.daily.percentage }}
              />
            </div>
            <div className="budget-details">
              <div>
                <strong>{budgetStatus.budget.daily.spent}</strong>
                <span> / {budgetStatus.budget.daily.limit}</span>
              </div>
              <div className="budget-remaining">
                Remaining: {budgetStatus.budget.daily.remaining}
              </div>
            </div>
            <div className="budget-percentage">
              {budgetStatus.budget.daily.percentage}
            </div>
          </div>
        </div>

        {/* Monthly Budget */}
        <div className="budget-card">
          <h3>Monthly Budget</h3>
          <div className="budget-info">
            <div className="budget-bar">
              <div
                className="budget-fill"
                style={{ width: budgetStatus.budget.monthly.percentage }}
              />
            </div>
            <div className="budget-details">
              <div>
                <strong>{budgetStatus.budget.monthly.spent}</strong>
                <span> / {budgetStatus.budget.monthly.limit}</span>
              </div>
              <div className="budget-remaining">
                Remaining: {budgetStatus.budget.monthly.remaining}
              </div>
            </div>
            <div className="budget-percentage">
              {budgetStatus.budget.monthly.percentage}
            </div>
          </div>
        </div>

        {/* Provider Stats */}
        <div className="provider-stats">
          <h3>Provider Usage</h3>

          <div className="provider-stat claude">
            <div className="provider-stat-header">
              <strong>Claude</strong>
              <span className="provider-cost">{budgetStatus.budget.providers.claude.spent}</span>
            </div>
            <div className="provider-limit">
              Limit: {budgetStatus.budget.providers.claude.limit} |
              Remaining: {budgetStatus.budget.providers.claude.remaining}
            </div>
          </div>

          <div className="provider-stat gpt4">
            <div className="provider-stat-header">
              <strong>GPT-4</strong>
              <span className="provider-cost">{budgetStatus.budget.providers.gpt4.spent}</span>
            </div>
            <div className="provider-limit">
              Limit: {budgetStatus.budget.providers.gpt4.limit} |
              Remaining: {budgetStatus.budget.providers.gpt4.remaining}
            </div>
          </div>

          <div className="provider-stat gemini">
            <div className="provider-stat-header">
              <strong>Gemini</strong>
              <span className="provider-cost">{budgetStatus.budget.providers.gemini.prompts} prompts</span>
            </div>
            <div className="provider-limit">
              Limit: {budgetStatus.budget.providers.gemini.limit} |
              Remaining: {budgetStatus.budget.providers.gemini.remaining}
            </div>
          </div>
        </div>

        {/* Prompt Count */}
        <div className="stats-card">
          <h3>Prompt Statistics</h3>
          <div className="stats-items">
            <div className="stat-item">
              <span className="stat-value">{budgetStatus.prompts.daily}</span>
              <span className="stat-label">Today</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{budgetStatus.prompts.monthly}</span>
              <span className="stat-label">This Month</span>
            </div>
          </div>
        </div>

        {/* Recent Usage */}
        <div className="usage-history">
          <h3>Recent Activity</h3>
          <div className="usage-list">
            {usage.length === 0 ? (
              <p className="no-usage">No activity yet</p>
            ) : (
              usage.slice(0, 5).map((item, idx) => (
                <div key={idx} className="usage-item">
                  <div className="usage-provider">{item.provider.toUpperCase()}</div>
                  <div className="usage-details">
                    <div className="usage-prompt">
                      {item.prompt.substring(0, 50)}
                      {item.prompt.length > 50 ? '...' : ''}
                    </div>
                    <div className="usage-meta">
                      ${item.estimatedCost.toFixed(4)} ·
                      {item.wasBlocked ? ' BLOCKED' : ' SUCCESS'}
                    </div>
                  </div>
                  <div className="usage-time">
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {budgetStatus.blockedReason && (
        <div className="alert-banner">
          <strong>⚠️ Alert:</strong> {budgetStatus.blockedReason}
        </div>
      )}
    </div>
  );
}
