# Quick Setup Guide

## Where to Run Commands

**All commands should be run from the project root directory:**

```bash
cd /home/user/TriAI
```

Then run the setup commands from there.

---

## Step 1: Get API Keys

You need at least 2 out of 3 API keys. **Gemini is optional** - the system works without it!

### Required (Get at least 2):

#### ✅ Anthropic (Claude) - RECOMMENDED
1. Visit: https://console.anthropic.com/
2. Sign up → API Keys → Create Key
3. Copy key (starts with `sk-ant-`)
4. **Free**: $5 credit (~3,000 prompts)

#### ✅ OpenAI (GPT-4) - RECOMMENDED
1. Visit: https://platform.openai.com/
2. Sign up → API Keys → Create Key
3. Copy key (starts with `sk-`)
4. **Free**: $5 credit (~500 GPT-4o-mini prompts)

#### Optional: Google (Gemini)
1. Visit: https://makersuite.google.com/app/apikey
2. Sign in → Create API Key
3. **Free**: 1,500 requests/day

**If you can't get Gemini:** The system automatically disables Gemini-dependent features (Validation AI) and uses Claude + GPT-4 only.

---

## Step 2: Install Dependencies

```bash
# Navigate to project root
cd /home/user/TriAI

# Install all dependencies
npm run install:all
```

---

## Step 3: Configure API Keys

```bash
# Copy the example environment file
cp backend/.env.example backend/.env

# Edit the file (use nano, vim, or any text editor)
nano backend/.env
```

**Edit these lines in `backend/.env`:**

```env
# Add your API keys (leave blank if you don't have one)
ANTHROPIC_API_KEY=sk-ant-your-actual-key-here
OPENAI_API_KEY=sk-your-actual-key-here
GOOGLE_API_KEY=your-google-key-or-leave-blank

# Keep these settings (all gates UP for safety)
TESTING_MODE=true
TEMP_GATE_ENABLED=true
VALIDATION_AI_ENABLED=true
CACHE_ENABLED=true
PROMPT_CLEANUP_ENABLED=true
SMART_ROUTING_ENABLED=true
```

**Save and exit** (in nano: Ctrl+X, then Y, then Enter)

---

## Step 4: Start the Application

```bash
# From /home/user/TriAI directory
npm run dev
```

This will:
- Start backend on `http://localhost:3001`
- Start frontend on `http://localhost:3000`
- Open browser automatically

---

## Step 5: Test It Out

1. Open: http://localhost:3000
2. Try a prompt: "What is 2+2?"
3. Check the dashboard to see spending (should be $0 or very low)

---

## Troubleshooting

### "API key not configured" error

**If you see this for Gemini:**
- That's OK! The system works without Gemini
- Validation AI will automatically disable
- You'll still get responses from Claude and GPT-4

**If you see this for Claude or OpenAI:**
- Check you copied the keys correctly
- Make sure there are no extra spaces
- Keys should start with `sk-ant-` (Claude) or `sk-` (OpenAI)

### Port already in use

```bash
# Kill process on port 3001
lsof -ti:3001 | xargs kill

# Or change port in backend/.env
PORT=3002
```

### Module not found

```bash
# Reinstall dependencies
cd /home/user/TriAI
rm -rf node_modules backend/node_modules frontend/node_modules
npm run install:all
```

---

## What Works Without Gemini?

✅ Claude responses
✅ GPT-4 responses
✅ Response aggregation
✅ Budget protection
✅ Caching
✅ Prompt cleanup
✅ All safety gates

❌ Validation AI (disabled automatically)
❌ Smart routing (defaults to all available AIs)

**You still get 2 AI perspectives and full budget protection!**

---

## Quick Command Reference

```bash
# All commands run from /home/user/TriAI

# Install everything
npm run install:all

# Start both backend and frontend
npm run dev

# Start backend only
npm run dev:backend

# Start frontend only
npm run dev:frontend

# View logs
# Backend logs appear in terminal
# Frontend opens in browser

# Stop servers
# Press Ctrl+C in terminal
```

---

## Next Steps

Once running:
1. Test with various prompts
2. Check the dashboard for spending
3. Try the same prompt twice (cache should hit)
4. Watch the feature badges in the header
5. All gates are UP - you're fully protected!

**Need help?** Check the main README.md or BUDGET_PLAN.md
