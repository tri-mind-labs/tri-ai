import { useState, useEffect } from 'react';
import ChatInterface from './components/ChatInterface';
import BudgetDashboard from './components/BudgetDashboard';
import { getBudgetStatus, getConfig } from './services/api';
import './App.css';

function App() {
  const [budgetStatus, setBudgetStatus] = useState<any>(null);
  const [config, setConfig] = useState<any>(null);
  const [showDashboard, setShowDashboard] = useState(false);

  useEffect(() => {
    loadStatus();
  }, []);

  const loadStatus = async () => {
    try {
      const [budget, cfg] = await Promise.all([
        getBudgetStatus(),
        getConfig()
      ]);
      setBudgetStatus(budget);
      setConfig(cfg);
    } catch (error) {
      console.error('Error loading status:', error);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1>TriAI</h1>
          <p className="subtitle">Multi-AI Chat System with Smart Budget Protection</p>
        </div>
        <div className="header-actions">
          <div className="badges-row">
            {config?.testingMode && (
              <span className="badge testing-mode" title="Testing mode enabled - free credits only">
                🛡️ Testing Mode
              </span>
            )}
            {config?.tempGateEnabled && (
              <span className="badge gate-enabled" title="Spending gate enabled - blocks when free credits exhausted">
                🔒 Gate ON
              </span>
            )}
          </div>
          <div className="badges-row">
            {config?.featureFlags?.validationAiEnabled && (
              <span className="badge feature-enabled" title="Validation AI checks prompts before calling all AIs">
                ✓ Validation AI
              </span>
            )}
            {config?.featureFlags?.cacheEnabled && (
              <span className="badge feature-enabled" title="Caches responses to avoid duplicate API calls">
                ✓ Cache
              </span>
            )}
            {config?.featureFlags?.promptCleanupEnabled && (
              <span className="badge feature-enabled" title="Auto-fixes typos and formatting">
                ✓ Auto-Fix
              </span>
            )}
            {config?.featureFlags?.smartRoutingEnabled && (
              <span className="badge feature-enabled" title="Routes simple prompts to fewer AIs">
                ✓ Smart Routing
              </span>
            )}
          </div>
          <button
            className="dashboard-toggle"
            onClick={() => setShowDashboard(!showDashboard)}
          >
            {showDashboard ? 'Hide' : 'Show'} Dashboard
          </button>
        </div>
      </header>

      <main className="app-main">
        {showDashboard && (
          <BudgetDashboard
            budgetStatus={budgetStatus}
            config={config}
            onRefresh={loadStatus}
          />
        )}
        <ChatInterface
          budgetStatus={budgetStatus}
          onBudgetUpdate={loadStatus}
        />
      </main>

      <footer className="app-footer">
        <p>
          Powered by Claude, GPT-4, and Gemini |
          Budget Protected |
          {budgetStatus?.canSubmitPrompt ? (
            <span className="status-ok"> Ready</span>
          ) : (
            <span className="status-blocked"> Budget Limit Reached</span>
          )}
        </p>
      </footer>
    </div>
  );
}

export default App;
