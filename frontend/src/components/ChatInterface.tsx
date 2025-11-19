import { useState } from 'react';
import { sendChatMessage, ChatResponse } from '../services/api';
import './ChatInterface.css';

interface Props {
  budgetStatus: any;
  onBudgetUpdate: () => void;
}

interface Message {
  id: string;
  prompt: string;
  response?: ChatResponse;
  error?: string;
  timestamp: Date;
  loading?: boolean;
  showAllResponses?: boolean;
}

export default function ChatInterface({ budgetStatus, onBudgetUpdate }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);

  const toggleShowAllResponses = (messageId: string) => {
    setMessages(prev =>
      prev.map(msg =>
        msg.id === messageId
          ? { ...msg, showAllResponses: !msg.showAllResponses }
          : msg
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!prompt.trim() || loading) return;

    const messageId = Date.now().toString();
    const newMessage: Message = {
      id: messageId,
      prompt: prompt.trim(),
      timestamp: new Date(),
      loading: true
    };

    setMessages(prev => [...prev, newMessage]);
    setPrompt('');
    setLoading(true);

    try {
      const response = await sendChatMessage(newMessage.prompt);

      setMessages(prev =>
        prev.map(msg =>
          msg.id === messageId
            ? { ...msg, response, loading: false }
            : msg
        )
      );

      // Update budget status
      onBudgetUpdate();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error';

      setMessages(prev =>
        prev.map(msg =>
          msg.id === messageId
            ? { ...msg, error: errorMessage, loading: false }
            : msg
        )
      );

      // Update budget status even on error
      onBudgetUpdate();
    } finally {
      setLoading(false);
    }
  };

  const canSubmit = budgetStatus?.canSubmitPrompt !== false && !loading;

  return (
    <div className="chat-interface">
      <div className="messages-container">
        {messages.length === 0 ? (
          <div className="welcome-message">
            <h2>Welcome to TriAI!</h2>
            <p>Ask a question and get responses from Claude, GPT-4, and Gemini simultaneously.</p>
            <div className="examples">
              <p>Try asking:</p>
              <ul>
                <li>"Explain quantum computing in simple terms"</li>
                <li>"What are the pros and cons of TypeScript?"</li>
                <li>"Write a Python function to reverse a string"</li>
              </ul>
            </div>
          </div>
        ) : (
          messages.map(msg => (
            <div key={msg.id} className="message-group">
              <div className="user-message">
                <div className="message-header">
                  <strong>You</strong>
                  <span className="timestamp">
                    {msg.timestamp.toLocaleTimeString()}
                  </span>
                </div>
                <p>{msg.prompt}</p>
              </div>

              {msg.loading && (
                <div className="loading-message">
                  <div className="spinner"></div>
                  <p>Querying all AI providers...</p>
                </div>
              )}

              {msg.error && (
                <div className="error-message">
                  <strong>Error:</strong> {msg.error}
                </div>
              )}

              {msg.response && (
                <div className="ai-responses">
                  {/* Judge AI Recommended Response */}
                  {msg.response.judgeResult && (
                    <div className="recommended-response">
                      <div className="recommended-header">
                        <div className="recommended-title">
                          <span className="star-icon">⭐</span>
                          <strong>Best Answer</strong>
                          {msg.response.judgeResult.selectedProvider && (
                            <span className="selected-badge">
                              {msg.response.judgeResult.selectedProvider === 'combined'
                                ? 'Combined from multiple AIs'
                                : `from ${msg.response.judgeResult.selectedProvider.toUpperCase()}`}
                            </span>
                          )}
                        </div>
                        <div className="confidence-bar">
                          <span className="confidence-label">Confidence:</span>
                          <span className="confidence-value">{(msg.response.judgeResult.confidence * 100).toFixed(0)}%</span>
                        </div>
                      </div>
                      <div className="recommended-content">
                        <p>{msg.response.judgeResult.recommendedResponse}</p>
                      </div>
                      <div className="judge-reasoning">
                        <small>{msg.response.judgeResult.reasoning}</small>
                      </div>
                    </div>
                  )}

                  {/* Summary Stats */}
                  <div className="response-summary">
                    <div className="summary-item">
                      <span className="label">Cost:</span>
                      <span className="value">${msg.response.aggregated.summary.totalCost.toFixed(4)}</span>
                    </div>
                    <div className="summary-item">
                      <span className="label">Time:</span>
                      <span className="value">{msg.response.aggregated.summary.totalTime}ms</span>
                    </div>
                    <div className="summary-item">
                      <span className="label">Success:</span>
                      <span className="value">
                        {msg.response.aggregated.summary.successCount}/{msg.response.aggregated.responses.length}
                      </span>
                    </div>
                    <div className="summary-item">
                      <span className="label">Relevance:</span>
                      <span className="value">{(msg.response.relevanceScore * 100).toFixed(0)}%</span>
                    </div>
                  </div>

                  {/* Toggle Button to Show All Responses */}
                  <button
                    className="toggle-responses-btn"
                    onClick={() => toggleShowAllResponses(msg.id)}
                  >
                    {msg.showAllResponses ? '▼ Hide' : '▶ Show'} All Individual AI Responses
                  </button>

                  {/* Individual Provider Responses (Collapsed by Default) */}
                  {msg.showAllResponses && (
                    <>
                      <div className="provider-responses">
                        {msg.response.aggregated.responses.map((resp, idx) => (
                          <div key={idx} className={`provider-response ${resp.provider}`}>
                            <div className="provider-header">
                              <span className="provider-name">{resp.provider.toUpperCase()}</span>
                              <span className="provider-stats">
                                {resp.error ? (
                                  <span className="error-badge">ERROR</span>
                                ) : (
                                  <>
                                    ${resp.estimatedCost.toFixed(4)} · {resp.processingTime}ms
                                  </>
                                )}
                              </span>
                            </div>
                            <div className="provider-content">
                              {resp.error ? (
                                <p className="error-text">{resp.error}</p>
                              ) : (
                                <p>{resp.response}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      {msg.response.aggregated.analysis && (
                        <div className="analysis">
                          {msg.response.aggregated.analysis.agreements.length > 0 && (
                            <div className="analysis-section">
                              <h4>Agreements</h4>
                              <ul>
                                {msg.response.aggregated.analysis.agreements.map((a, i) => (
                                  <li key={i}>{a}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {msg.response.aggregated.analysis.uniqueInsights.length > 0 && (
                            <div className="analysis-section">
                              <h4>Unique Insights</h4>
                              <ul>
                                {msg.response.aggregated.analysis.uniqueInsights.map((insight, i) => (
                                  <li key={i}>
                                    <strong>[{insight.provider}]</strong> {insight.insight}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <form className="chat-input-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            canSubmit
              ? "Ask a question to all three AIs..."
              : "Budget limit reached - cannot submit prompts"
          }
          disabled={!canSubmit}
          className="chat-input"
        />
        <button
          type="submit"
          disabled={!canSubmit || !prompt.trim()}
          className="send-button"
        >
          {loading ? 'Sending...' : 'Send'}
        </button>
      </form>

      {!canSubmit && budgetStatus?.blockedReason && (
        <div className="budget-warning">
          {budgetStatus.blockedReason}
        </div>
      )}
    </div>
  );
}
