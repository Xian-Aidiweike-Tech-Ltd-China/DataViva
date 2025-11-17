#!/bin/bash

# Auto-fix script: Kill processes, start services, open browser, check logs, and fix issues

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MOCK_API_DIR="$PROJECT_ROOT/../mock-api"
FRONTEND_URL="http://localhost:3002"
MOCK_API_URL="http://localhost:3001"

echo "🚀 Starting Auto-Fix Process..."
echo "📁 Project Root: $PROJECT_ROOT"
echo ""

# Step 1: Kill previous processes
echo "1️⃣  Killing previous processes..."
pkill -f "mock-api" 2>/dev/null || echo "   ✓ No mock-api processes found"
pkill -f "vite" 2>/dev/null || echo "   ✓ No vite processes found"
pkill -f "yarn dev" 2>/dev/null || echo "   ✓ No dev processes found"
pkill -f "yarn server:dev" 2>/dev/null || echo "   ✓ No server:dev processes found"

# Kill processes on specific ports
for port in 3000 3001 3002 3003 5173 5174 8080 8081; do
    pid=$(ss -tlnp 2>/dev/null | grep ":$port " | grep -oP 'pid=\K[0-9]+' | head -1 || echo "")
    if [ ! -z "$pid" ]; then
        kill -9 $pid 2>/dev/null && echo "   ✓ Killed process on port $port (PID: $pid)" || true
    fi
done

sleep 2
echo "   ✅ Process cleanup complete"
echo ""

# Step 2: Start mock-api
echo "2️⃣  Starting mock-api..."
cd "$MOCK_API_DIR"
if [ ! -f "package.json" ]; then
    echo "   ⚠️  Warning: mock-api directory not found at $MOCK_API_DIR"
    echo "   Skipping mock-api startup..."
else
    yarn start > /tmp/mock-api.log 2>&1 &
    MOCK_API_PID=$!
    echo "   ✓ Mock API started (PID: $MOCK_API_PID)"
    
    # Wait for mock-api to be ready
    echo "   ⏳ Waiting for mock-api to be ready..."
    for i in {1..30}; do
        if curl -s -o /dev/null -w "%{http_code}" "$MOCK_API_URL/api/health" 2>/dev/null | grep -q "200"; then
            echo "   ✅ Mock API is ready at $MOCK_API_URL"
            break
        fi
        if [ $i -eq 30 ]; then
            echo "   ⚠️  Warning: Mock API may not be ready yet"
        fi
        sleep 1
    done
fi
echo ""

# Step 3: Start dev server
echo "3️⃣  Starting dev server..."
cd "$PROJECT_ROOT"
yarn dev:all > /tmp/dev-server.log 2>&1 &
DEV_PID=$!
echo "   ✓ Dev server started (PID: $DEV_PID)"

# Wait for frontend to be ready
echo "   ⏳ Waiting for frontend to be ready..."
for i in {1..60}; do
    if curl -s -o /dev/null -w "%{http_code}" "$FRONTEND_URL" 2>/dev/null | grep -q "200"; then
        echo "   ✅ Frontend is ready at $FRONTEND_URL"
        break
    fi
    if [ $i -eq 60 ]; then
        echo "   ⚠️  Warning: Frontend may not be ready yet"
    fi
    sleep 1
done
echo ""

# Step 4: Open browser
echo "4️⃣  Opening browser..."
sleep 2
if command -v chromium &> /dev/null; then
    chromium --new-window "$FRONTEND_URL" 2>/dev/null &
    echo "   ✅ Browser opened with Chromium"
elif command -v google-chrome &> /dev/null; then
    google-chrome --new-window "$FRONTEND_URL" 2>/dev/null &
    echo "   ✅ Browser opened with Chrome"
elif command -v firefox &> /dev/null; then
    firefox --new-window "$FRONTEND_URL" 2>/dev/null &
    echo "   ✅ Browser opened with Firefox"
else
    echo "   ⚠️  No browser found. Please open $FRONTEND_URL manually"
fi
echo ""

# Step 5: Check console logs and fix issues
echo "5️⃣  Checking for issues..."
sleep 5

# Check mock-api logs
if [ -f /tmp/mock-api.log ]; then
    echo "   📋 Mock API Logs (last 10 lines):"
    tail -10 /tmp/mock-api.log | sed 's/^/      /'
    echo ""
fi

# Check dev server logs
if [ -f /tmp/dev-server.log ]; then
    echo "   📋 Dev Server Logs (last 20 lines):"
    tail -20 /tmp/dev-server.log | sed 's/^/      /'
    echo ""
    
    # Check for common errors
    if grep -i "error\|failed\|cannot" /tmp/dev-server.log | tail -5 | grep -v "node_modules" > /tmp/errors.log 2>/dev/null; then
        ERROR_COUNT=$(wc -l < /tmp/errors.log)
        if [ $ERROR_COUNT -gt 0 ]; then
            echo "   ⚠️  Found potential errors in logs:"
            cat /tmp/errors.log | sed 's/^/      /'
            echo ""
        fi
    fi
fi

# Check if services are responding
echo "6️⃣  Service Health Check:"
MOCK_API_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$MOCK_API_URL/api/health" 2>/dev/null || echo "000")
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$FRONTEND_URL" 2>/dev/null || echo "000")

if [ "$MOCK_API_STATUS" = "200" ]; then
    echo "   ✅ Mock API: Healthy ($MOCK_API_URL)"
else
    echo "   ❌ Mock API: Not responding (Status: $MOCK_API_STATUS)"
fi

if [ "$FRONTEND_STATUS" = "200" ]; then
    echo "   ✅ Frontend: Healthy ($FRONTEND_URL)"
else
    echo "   ❌ Frontend: Not responding (Status: $FRONTEND_STATUS)"
fi
echo ""

# Step 7: Check for common configuration issues
echo "7️⃣  Checking configuration..."
cd "$PROJECT_ROOT"

# Check if globalBackground.json exists and has correct masking config
if [ -f "public/demo-dashboard-split/globalBackground.json" ]; then
    if grep -q '"type": "background"' "public/demo-dashboard-split/globalBackground.json"; then
        echo "   ✅ Background masking configured correctly"
    else
        echo "   ⚠️  Background masking type not found in config"
    fi
    
    if grep -q '"backgroundOpacity"' "public/demo-dashboard-split/globalBackground.json"; then
        OPACITY=$(grep -o '"backgroundOpacity": [0-9.]*' "public/demo-dashboard-split/globalBackground.json" | grep -o '[0-9.]*' || echo "not found")
        echo "   ✅ Background opacity: $OPACITY"
    else
        echo "   ⚠️  Background opacity not configured"
    fi
else
    echo "   ⚠️  globalBackground.json not found"
fi
echo ""

# Summary
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✨ Auto-Fix Complete!"
echo ""
echo "📊 Services:"
echo "   • Mock API:  $MOCK_API_URL (PID: $MOCK_API_PID)"
echo "   • Frontend:  $FRONTEND_URL (PID: $DEV_PID)"
echo ""
echo "📝 Logs:"
echo "   • Mock API:  /tmp/mock-api.log"
echo "   • Dev Server: /tmp/dev-server.log"
echo ""
echo "🌐 Browser:"
echo "   • URL: $FRONTEND_URL"
echo "   • Press F12 to open developer console"
echo ""
echo "🔍 To check for errors:"
echo "   1. Open browser console (F12)"
echo "   2. Look for [CesiumMaskingUtils] or [GisPlugin] messages"
echo "   3. Check Network tab for failed requests"
echo ""
echo "🛑 To stop services:"
echo "   pkill -f 'mock-api' && pkill -f 'yarn dev'"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

