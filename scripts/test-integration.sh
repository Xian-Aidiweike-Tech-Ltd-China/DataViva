#!/bin/bash
#
# Integration Test Suite
# 
# Tests integration between components, plugins, and the platform
#
# Usage:
#   ./scripts/test-integration.sh [options]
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

# Function to test integration
test_integration() {
  local test_name="$1"
  local command="$2"
  local description="$3"
  
  TOTAL=$((TOTAL + 1))
  echo -e "${CYAN}Testing: ${test_name}${NC}"
  if [ -n "$description" ]; then
    echo -e "${YELLOW}  ${description}${NC}"
  fi
  
  if eval "$command" > /tmp/integration_test.log 2>&1; then
    echo -e "${GREEN}✅ ${test_name} - PASSED${NC}"
    PASSED=$((PASSED + 1))
    return 0
  else
    echo -e "${RED}❌ ${test_name} - FAILED${NC}"
    cat /tmp/integration_test.log | tail -20
    FAILED=$((FAILED + 1))
    return 1
  fi
}

echo -e "${CYAN}╔════════════════════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║                    INTEGRATION TEST SUITE                                     ║${NC}"
echo -e "${CYAN}╚════════════════════════════════════════════════════════════════════════════════╝${NC}"
echo ""

# 1. Dashboard Integration Tests
echo -e "${BLUE}📋 Testing Dashboard Integration${NC}"
test_integration "Dashboard Integration" \
  "yarn test src/__tests__/dashboard.spec.ts" \
  "Dashboard loading and rendering"

# 2. Dashboard Viewer Component Tests
echo -e "${BLUE}👁️  Testing Dashboard Viewer${NC}"
test_integration "Dashboard Viewer Component" \
  "yarn test src/__tests__/components/DashboardViewer.spec.ts" \
  "Dashboard viewer component integration"

# 3. Plugin Loading Integration
echo -e "${BLUE}🔌 Testing Plugin Loading${NC}"
test_integration "Plugin Loading" \
  "yarn validate-plugins && yarn test src/plugins/presentation/echarts-plugin/tests/index.test.ts" \
  "Plugin discovery and loading"

# 4. Data Flow Integration
echo -e "${BLUE}📊 Testing Data Flow${NC}"
test_integration "Data Source to Visualization" \
  "yarn test src/plugins/data-source/http-api-plugin/tests/index.test.ts && yarn test src/plugins/presentation/echarts-plugin/tests/index.test.ts" \
  "Data flow from source to visualization"

# 5. Build Integration
echo -e "${BLUE}🏗️  Testing Build Integration${NC}"
test_integration "Build Process" \
  "yarn build:validate" \
  "Full build process with validation"

# 6. Schema Validation Integration
echo -e "${BLUE}✅ Testing Schema Validation${NC}"
test_integration "Schema Validation" \
  "yarn validate-plugins && yarn validate-dashboard" \
  "Plugin and dashboard schema validation"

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
  echo -e "${GREEN}✅ All integration tests passed!${NC}"
  exit 0
fi

