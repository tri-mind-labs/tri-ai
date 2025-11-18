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
          <p className="subtitle">Multi-AI Chat System</p>
        </div>
        <div className="header-actions">
          {config?.testingMode && (
            <span className="badge testing-mode">Testing Mode</span>
          )}
          {config?.tempGateEnabled && (
            <span className="badge gate-enabled">Gate Enabled</span>
          )}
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
