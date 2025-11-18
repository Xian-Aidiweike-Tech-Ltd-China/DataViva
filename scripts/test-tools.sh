#!/bin/bash
#
# Plugin Management Tools Test Suite
# 
# Tests all plugin management tools (build, install, update, etc.)
#
# Usage:
#   ./scripts/test-tools.sh [options]
#

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Get script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$( cd "$SCRIPT_DIR/.." && pwd )"

cd "$PROJECT_ROOT"

# Test results
TOTAL=0
PASSED=0
FAILED=0

# Function to test a tool
test_tool() {
  local tool_name="$1"
  local command="$2"
  local expected_pattern="$3"
  
  TOTAL=$((TOTAL + 1))
  echo -e "${CYAN}Testing: ${tool_name}${NC}"
  
  if eval "$command" 2>&1 | grep -q "$expected_pattern"; then
    echo -e "${GREEN}✅ ${tool_name} - PASSED${NC}"
    PASSED=$((PASSED + 1))
    return 0
  else
    echo -e "${RED}❌ ${tool_name} - FAILED${NC}"
    FAILED=$((FAILED + 1))
    return 1
  fi
}

echo -e "${CYAN}╔════════════════════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║              PLUGIN MANAGEMENT TOOLS TEST SUITE                               ║${NC}"
echo -e "${CYAN}╚════════════════════════════════════════════════════════════════════════════════╝${NC}"
echo ""

# 1. Build Plugin Tool
echo -e "${BLUE}📦 Testing Build Plugin Tool${NC}"
test_tool "Build Plugin - Help" \
  "yarn build:plugin 2>&1" \
  "Usage\|plugin-id"

# 2. Install Plugin Tool
echo -e "${BLUE}📥 Testing Install Plugin Tool${NC}"
test_tool "Install Plugin - Help" \
  "yarn install:plugin 2>&1" \
  "Usage\|plugin-id\|production-path"

# 3. Install Plugin Remote Tool
echo -e "${BLUE}🌐 Testing Install Plugin Remote Tool${NC}"
test_tool "Install Plugin Remote - Help" \
  "yarn install:plugin:remote 2>&1" \
  "Usage\|URL\|production-path"

# 4. Update Plugin Tool
echo -e "${BLUE}🔄 Testing Update Plugin Tool${NC}"
test_tool "Update Plugin - Help" \
  "yarn update:plugin 2>&1" \
  "Usage\|plugin-id\|source"

# 5. Install From Archive Tool
echo -e "${BLUE}📦 Testing Install From Archive Tool${NC}"
test_tool "Install From Archive - Help" \
  "yarn install:from-archive 2>&1" \
  "Usage\|archive-path"

# 6. Plugin Validator
echo -e "${BLUE}✅ Testing Plugin Validator${NC}"
test_tool "Plugin Validator" \
  "yarn validate-plugins 2>&1" \
  "validated\|Validation"

# 7. Dashboard Validator
echo -e "${BLUE}📋 Testing Dashboard Validator${NC}"
test_tool "Dashboard Validator" \
  "yarn validate-dashboard 2>&1" \
  "validated\|Validation\|valid"

# 8. Plugin Creator Test
if [ -f "tools/test-plugin-creator.ts" ]; then
  echo -e "${BLUE}🛠️  Testing Plugin Creator${NC}"
  test_tool "Plugin Creator" \
    "yarn test:plugin-creator 2>&1" \
    "PASS\|SUCCESS\|completed"
fi

# 9. TypeScript Compilation
echo -e "${BLUE}📝 Testing TypeScript Compilation${NC}"
test_tool "TypeScript Tools Compilation" \
  "tsc --noEmit tools/*.ts 2>&1 || true" \
  "^$"

# Summary
echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${CYAN}📊 TEST SUMMARY${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "Total Tests: ${TOTAL}"
echo -e "${GREEN}✅ Passed: ${PASSED}${NC}"
if [ $FAILED -gt 0 ]; then
  echo -e "${RED}❌ Failed: ${FAILED}${NC}"
  exit 1
else
  echo -e "${GREEN}✅ All tool tests passed!${NC}"
  exit 0
fi

