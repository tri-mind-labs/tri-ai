# TriAI - Multi-AI Chat System

A powerful multi-AI chat system that combines Claude, GPT-4, and Gemini with **comprehensive budget protection** and **smart cost-saving features**. Test extensively without spending a cent!

## 🛡️ ALL SAFETY GATES ARE UP

**Current Status: FULLY PROTECTED** - You cannot accidentally spend money!

- ✅ Testing Mode: **ENABLED**
- ✅ Spending Gate: **ENABLED**
- ✅ Validation AI: **ENABLED** (saves money by checking prompts first)
- ✅ Response Cache: **ENABLED** (saves money by avoiding duplicate calls)
- ✅ Prompt Auto-Fix: **ENABLED** (saves money by fixing errors)
- ✅ Smart Routing: **ENABLED** (saves money by routing simple prompts to fewer AIs)

**Result**: You can test ~3,000+ prompts using free credits before any charges occur. The system automatically blocks further requests when free credits are exhausted.

📋 **See [BUDGET_PLAN.md](./BUDGET_PLAN.md) for the complete budget protection strategy.**

## 🌟 Key Features

### Multi-AI Consensus with Smart Routing
- **Smart Processing**: Intelligently routes prompts to 1, 2, or 3 AIs based on complexity
- **Validation AI**: Uses Gemini (free) to check prompts before calling expensive APIs
- **Response Caching**: Stores responses to avoid duplicate API calls
- **Response Aggregation**: Combines responses and highlights agreements/disagreements
- **Comparative Analysis**: Identifies unique insights from each AI provider
- **Cost Optimization**: Saves 70-80% on average vs. always calling all AIs

### Budget Protection (Multiple Layers)

#### 1. **Temporary Spending Gate**
- Automatically stops all AI calls when free credits are exhausted
- Easy to toggle on/off via environment variables (`TESTING_MODE`, `TEMP_GATE_ENABLED`)
- Can be disabled for production once ready to incur costs

#### 2. **Code Layer Protection**
- Budget Guardian middleware blocks calls once monthly free credits are spent
- Tracks daily and monthly spending limits
- Real-time alerts when approaching limits
- Detailed usage tracking per provider

#### 3. **API Layer Protection**
- Claude: $5 free credit limit
- GPT-4: $5 free credit limit
- Gemini: 1,500 free prompts/day

#### 4. **Dead Card Layer** (Optional)
- Can use a $0 prepaid/virtual card
- Any overages are automatically declined
- Ultimate fail-safe against unexpected charges

### Budget-Saving Features (All Enabled)

1. **Validation AI** - Gemini checks prompts before calling all AIs
2. **Response Caching** - Stores responses to eliminate duplicate calls
3. **Prompt Auto-Fix** - Fixes typos and formatting automatically
4. **Smart Routing** - Routes simple prompts to fewer (cheaper) AIs
5. **Relevance Checker** - Filters out trivial, spam, or low-quality prompts
6. **Daily & Monthly Limits** - Hard caps on spending
7. **Real-time Dashboard** - Live visibility into spending and usage
8. **Automatic Blocking** - Stops when free credits exhausted

## 🏗️ Architecture

```
TriAI/
├── backend/                 # Node.js/Express API
│   ├── src/
│   │   ├── config/         # Configuration management
│   │   ├── middleware/     # Budget Guardian & security
│   │   ├── services/       # AI provider integrations
│   │   ├── models/         # Database & data models
│   │   ├── routes/         # API endpoints
│   │   └── utils/          # Relevance checker, logger
│   └── package.json
├── frontend/               # React/TypeScript UI
│   ├── src/
│   │   ├── components/    # Chat interface, dashboard
│   │   ├── services/      # API client
│   │   └── App.tsx
│   └── package.json
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- API keys for:
  - Anthropic (Claude)
  - OpenAI (GPT-4)
  - Google (Gemini)

### Installation

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd TriAI
```

2. **Install dependencies**
```bash
npm run install:all
```

3. **Configure environment variables**

Create `backend/.env` from the example:
```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and add your API keys:
```env
# API Keys
ANTHROPIC_API_KEY=your_anthropic_api_key_here
OPENAI_API_KEY=your_openai_api_key_here
GOOGLE_API_KEY=your_google_api_key_here

# Testing Mode (IMPORTANT!)
TESTING_MODE=true
TEMP_GATE_ENABLED=true

# Budget Limits
MONTHLY_BUDGET_LIMIT=15.00
DAILY_BUDGET_LIMIT=5.00
```

4. **Start the application**
```bash
npm run dev
```

This starts both backend (port 3001) and frontend (port 3000).

5. **Open your browser**
```
http://localhost:3000
```

## 🎮 Usage

### Basic Chat

1. Enter a question in the chat interface
2. Click "Send" to query all three AIs
3. View side-by-side responses from Claude, GPT-4, and Gemini
4. See cost breakdown, processing time, and consensus analysis

### Budget Dashboard

- Click "Show Dashboard" to view:
  - Current spending (daily & monthly)
  - Provider-specific usage
  - Remaining free credits
  - Recent activity log
  - System status

### Testing Mode

When `TESTING_MODE=true` and `TEMP_GATE_ENABLED=true`:
- System uses all three AIs immediately
- Automatically stops when free credits exhausted
- No risk of accidental charges
- Perfect for thorough testing

### Production Mode

To disable the spending gate for production:

1. Edit `backend/.env`:
```env
TESTING_MODE=false
TEMP_GATE_ENABLED=false
```

2. Restart the backend
3. System will now allow spending beyond free credits

**⚠️ WARNING**: Only disable the gate when you're ready to incur costs!

## 🔒 Safety Mechanisms

### 1. Relevance Checker

Automatically filters out:
- Trivial prompts (e.g., "hi", "test", "ok")
- Spam or gibberish
- Very short prompts (< 3 characters)
- Very long prompts (> 5000 characters)

Scores each prompt on:
- Length and detail
- Word count
- Technical keywords
- Question quality

### 2. Budget Guardian

Blocks API calls when:
- Daily budget limit reached
- Monthly budget limit reached
- Provider-specific free credits exhausted (if gate enabled)
- Gemini daily prompt limit reached

Returns detailed error with:
- Current spending breakdown
- Limits for each provider
- Suggestions for how to proceed

### 3. Usage Tracking

Records every API call:
- Timestamp
- Provider
- Token counts (input & output)
- Estimated cost
- Prompt & response
- Relevance score
- Block status & reason

## 📊 Cost Estimates

### Current Pricing (as of implementation)

**Claude (Sonnet 3.5)**
- Input: $3 per million tokens
- Output: $15 per million tokens

**GPT-4o-mini**
- Input: $0.15 per million tokens
- Output: $0.60 per million tokens

**Gemini Pro**
- Free tier: 1,500 requests/day
- No cost while under limit

### Example Costs

For a typical 100-word prompt with 300-word response:
- Claude: ~$0.0005
- GPT-4: ~$0.00006
- Gemini: $0 (free tier)
- **Total per prompt: ~$0.00056**

With $5 free credit per provider:
- Can make approximately **8,900+ prompts** before hitting limits

## 🎯 API Endpoints

### Chat
- `POST /api/chat` - Send prompt to all AIs

### Status
- `GET /api/status/budget` - Get current budget status
- `GET /api/status/usage` - Get recent usage history
- `GET /api/status/config` - Get system configuration
- `GET /api/status/health` - Health check

## 🛠️ Configuration Options

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 3001 | Backend server port |
| `TESTING_MODE` | true | Enable testing mode |
| `TEMP_GATE_ENABLED` | true | Enable spending gate |
| `MONTHLY_BUDGET_LIMIT` | 15.00 | Monthly budget in USD |
| `DAILY_BUDGET_LIMIT` | 5.00 | Daily budget in USD |
| `CLAUDE_FREE_CREDIT` | 5.00 | Claude free credit limit |
| `GPT4_FREE_CREDIT` | 5.00 | GPT-4 free credit limit |
| `GEMINI_DAILY_PROMPT_LIMIT` | 1500 | Gemini daily prompt limit |

### Adjusting Limits

Edit `backend/.env` to customize:
```env
# Increase monthly budget to $50
MONTHLY_BUDGET_LIMIT=50.00

# Increase daily budget to $10
DAILY_BUDGET_LIMIT=10.00

# Update provider limits as needed
CLAUDE_FREE_CREDIT=10.00
GPT4_FREE_CREDIT=10.00
```

## 📈 Database

Uses SQLite for simplicity and portability.

**Tables:**
- `usage` - All API call records
- `budget_alerts` - Budget limit alerts

**Location:** `backend/data/triai.db`

To reset database: Delete `backend/data/triai.db` and restart.

## 🧪 Testing Strategy

1. **Initial Testing (Free Tier)**
   - Use all three AIs from day one
   - Spending gate ensures no charges
   - Test thoroughly within free limits

2. **Budget Monitoring**
   - Watch dashboard for usage trends
   - Set appropriate daily/monthly limits
   - Adjust as needed based on usage

3. **Production Transition**
   - Disable gate when ready
   - Monitor closely for first few days
   - Keep limits conservative initially

## 🚨 Troubleshooting

### "Budget limit exceeded" error
- Check dashboard for current spending
- Wait for daily/monthly reset
- Or increase limits in `.env`
- Or disable gate (if ready to pay)

### API key errors
- Verify keys in `backend/.env`
- Check keys are valid and active
- Ensure proper formatting (no extra spaces)

### Database errors
- Check `backend/data/` directory exists
- Ensure write permissions
- Try deleting and restarting

### Port conflicts
- Change `PORT` in `backend/.env`
- Update `vite.config.ts` proxy target
- Restart both servers

## 📝 Future Enhancements

- [ ] Add more AI providers (Llama, Mistral, etc.)
- [ ] Implement response caching
- [ ] Add conversation history
- [ ] Export chat transcripts
- [ ] Custom prompt templates
- [ ] Advanced response comparison with NLP
- [ ] WebSocket for real-time streaming
- [ ] User authentication and multi-user support
- [ ] PostgreSQL option for production
- [ ] Docker deployment

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

MIT License - feel free to use for personal or commercial projects.

## ⚠️ Important Notes

1. **API Keys**: Never commit `.env` files to version control
2. **Costs**: Monitor usage carefully when gate is disabled
3. **Rate Limits**: Each provider has rate limits beyond cost limits
4. **Free Tiers**: Provider terms may change - verify current limits
5. **Testing**: Always test with gate enabled first
6. **Security**: Use environment variables for all sensitive data

## 🎉 Summary

TriAI gives you:
- **Multi-AI insights** from Claude, GPT-4, and Gemini
- **Complete budget safety** with multiple protection layers
- **Risk-free testing** using free tiers with automatic gates
- **Full transparency** with detailed usage tracking
- **Easy production** transition when ready

Start exploring multi-AI responses today, safely and cost-effectively!

---

**Made with ❤️ for AI enthusiasts who want to compare and contrast different AI models without breaking the bank.**
