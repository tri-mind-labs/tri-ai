# TriAI Setup Guide

## Step-by-Step Installation

### 1. Get API Keys

Before starting, obtain free API keys from:

#### Anthropic (Claude)
1. Visit: https://console.anthropic.com/
2. Sign up for an account
3. Navigate to API Keys
4. Create a new key
5. Copy the key (starts with `sk-ant-`)

**Free Credits**: $5 free credit for new users

#### OpenAI (GPT-4)
1. Visit: https://platform.openai.com/
2. Sign up for an account
3. Go to API Keys section
4. Create a new secret key
5. Copy the key (starts with `sk-`)

**Free Credits**: $5 free credit for new users

#### Google (Gemini)
1. Visit: https://makersuite.google.com/app/apikey
2. Sign in with Google account
3. Create an API key
4. Copy the key

**Free Tier**: 1,500 requests per day

### 2. Clone and Install

```bash
# Clone the repository
git clone <your-repo-url>
cd TriAI

# Install all dependencies (root, backend, frontend)
npm run install:all
```

### 3. Configure Environment

```bash
# Copy the example environment file
cp backend/.env.example backend/.env

# Edit the file with your API keys
nano backend/.env  # or use your preferred editor
```

**Required changes in `backend/.env`:**
```env
ANTHROPIC_API_KEY=sk-ant-your-key-here
OPENAI_API_KEY=sk-your-key-here
GOOGLE_API_KEY=your-google-key-here
```

**Keep these settings for testing:**
```env
TESTING_MODE=true
TEMP_GATE_ENABLED=true
```

### 4. Start the Application

```bash
# Start both backend and frontend
npm run dev
```

This will:
- Start backend server on http://localhost:3001
- Start frontend dev server on http://localhost:3000
- Open your browser automatically

### 5. Verify Everything Works

1. Open http://localhost:3000
2. You should see the TriAI interface
3. Click "Show Dashboard" to verify:
   - Testing Mode: ON
   - Temp Gate: ENABLED
   - Can Submit: YES
4. Try a test prompt: "Explain what AI is in one sentence"
5. You should get responses from all three AIs

## Running in Development

### Start Everything
```bash
npm run dev
```

### Start Backend Only
```bash
npm run dev:backend
```

### Start Frontend Only
```bash
npm run dev:frontend
```

## Building for Production

```bash
# Build both backend and frontend
npm run build

# Start production backend
cd backend
npm start
```

For production, consider:
- Using PM2 or similar process manager
- Setting up nginx reverse proxy
- Using PostgreSQL instead of SQLite
- Deploying frontend to Vercel/Netlify
- Setting proper CORS origins

## Environment Variables Reference

### Required (No Defaults)
- `ANTHROPIC_API_KEY` - Your Anthropic API key
- `OPENAI_API_KEY` - Your OpenAI API key
- `GOOGLE_API_KEY` - Your Google API key

### Optional (Have Defaults)
- `PORT` - Backend port (default: 3001)
- `NODE_ENV` - Environment (default: development)
- `TESTING_MODE` - Enable testing mode (default: true)
- `TEMP_GATE_ENABLED` - Enable spending gate (default: true)
- `MONTHLY_BUDGET_LIMIT` - Monthly budget USD (default: 15.00)
- `DAILY_BUDGET_LIMIT` - Daily budget USD (default: 5.00)
- `CLAUDE_FREE_CREDIT` - Claude limit USD (default: 5.00)
- `GPT4_FREE_CREDIT` - GPT-4 limit USD (default: 5.00)
- `GEMINI_DAILY_PROMPT_LIMIT` - Gemini daily limit (default: 1500)
- `DATABASE_PATH` - SQLite DB path (default: ./data/triai.db)
- `LOG_LEVEL` - Logging level (default: info)

## Testing Your Setup

### 1. Check Backend Health
```bash
curl http://localhost:3001/api/status/health
```

Should return:
```json
{
  "status": "ok",
  "timestamp": "...",
  "system": {
    "testingMode": true,
    "tempGateEnabled": true,
    "canAcceptPrompts": true
  }
}
```

### 2. Check Budget Status
```bash
curl http://localhost:3001/api/status/budget
```

Should show all budgets at $0.0000 initially.

### 3. Send Test Prompt
```bash
curl -X POST http://localhost:3001/api/chat \
  -H "Content-Type: application/json" \
  -d '{"prompt": "What is 2+2?"}'
```

Should return responses from all three AIs.

## Common Issues

### "API key not configured" Error
- Make sure you copied `.env.example` to `.env`
- Verify API keys don't have extra spaces
- Check keys are properly formatted

### "Port already in use"
- Change `PORT` in `backend/.env`
- Or kill existing process: `lsof -ti:3001 | xargs kill`

### "Cannot find module" Errors
- Run `npm run install:all` again
- Make sure you're in the root directory
- Try deleting `node_modules` and reinstalling

### Database Errors
- Create `backend/data` directory: `mkdir -p backend/data`
- Check write permissions
- Delete existing DB: `rm backend/data/triai.db`

### CORS Errors
- Make sure frontend proxy is configured in `frontend/vite.config.ts`
- Restart both servers
- Check backend is running on port 3001

## Next Steps

Once everything is working:

1. **Test thoroughly** with various prompts
2. **Monitor the dashboard** to see spending
3. **Adjust limits** in `.env` as needed
4. **When ready for production**:
   - Set `TESTING_MODE=false`
   - Set `TEMP_GATE_ENABLED=false`
   - Increase budget limits
   - Monitor carefully!

## Getting Help

If you encounter issues:
1. Check console logs (backend and frontend)
2. Verify environment variables
3. Check API key validity
4. Review this setup guide
5. Check the main README.md

## Security Checklist

- [ ] Never commit `.env` file to git
- [ ] Keep API keys secret
- [ ] Use environment variables for all sensitive data
- [ ] Enable CORS only for trusted origins in production
- [ ] Use HTTPS in production
- [ ] Regularly rotate API keys
- [ ] Monitor usage for anomalies
- [ ] Set appropriate budget limits

Happy chatting with TriAI! 🚀
