#!/bin/bash

echo "🛑 Stopping all Node processes..."
pkill -f "node" 2>/dev/null || true
pkill -f "npm" 2>/dev/null || true
sleep 2

echo "🧹 Clearing ts-node cache..."
rm -rf /tmp/ts-node-* 2>/dev/null || true
rm -rf ~/.ts-node 2>/dev/null || true

echo "📁 Cleaning build artifacts..."
cd /home/user/TriAI
rm -rf backend/dist 2>/dev/null || true
rm -rf frontend/dist 2>/dev/null || true

echo "✅ Everything cleaned!"
echo ""
echo "Now run: npm run dev"
