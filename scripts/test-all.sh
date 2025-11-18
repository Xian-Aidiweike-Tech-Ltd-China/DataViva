#!/bin/bash
#
# Comprehensive Test Suite Runner
# 
# Runs all test suites for the visualization platform
#
# Usage:
#   ./scripts/test-all.sh [options]
#   ./scripts/test-all.sh --unit
#   ./scripts/test-all.sh --integration
#   ./scripts/test-all.sh --tools
#   ./scripts/test-all.sh --plugins
#   ./scripts/test-all.sh --coverage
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

# Test flags
RUN_UNIT=true
RUN_INTEGRATION=true
RUN_TOOLS=true
RUN_PLUGINS=true
RUN_COVERAGE=false
VERBOSE=false
FAIL_FAST=false

# Parse arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    --unit)
      RUN_UNIT=true
      RUN_INTEGRATION=false
      RUN_TOOLS=false
      RUN_PLUGINS=false
      shift
      ;;
    --integration)
      RUN_UNIT=false
      RUN_INTEGRATION=true
      RUN_TOOLS=false
      RUN_PLUGINS=false
      shift
      ;;
    --tools)
      RUN_UNIT=false
      RUN_INTEGRATION=false
      RUN_TOOLS=true
      RUN_PLUGINS=false
      shift
      ;;
    --plugins)
      RUN_UNIT=false
      RUN_INTEGRATION=false
      RUN_TOOLS=false
      RUN_PLUGINS=true
      shift
      ;;
    --coverage)
      RUN_COVERAGE=true
      shift
      ;;
    --verbose|-v)
      VERBOSE=true
      shift
      ;;
    --fail-fast|-f)
      FAIL_FAST=true
      shift
      ;;
    --help)
      echo "Usage: $0 [options]"
      echo ""
      echo "Options:"
      echo "  --unit           Run only unit tests"
      echo "  --integration    Run only integration tests"
      echo "  --tools          Run only tool tests"
      echo "  --plugins        Run only plugin tests"
      echo "  --coverage       Generate coverage report"
      echo "  --verbose, -v    Verbose output"
      echo "  --fail-fast, -f  Stop on first failure"
      echo "  --help           Show this help message"
      exit 0
      ;;
    *)
      echo -e "${RED}Unknown option: $1${NC}"
      echo "Use --help for usage information"
      exit 1
      ;;
  esac
done

# Change to project root
cd "$PROJECT_ROOT"

# Test results tracking
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0
FAILED_SUITES=()

# Function to run a test suite
run_test_suite() {
  local suite_name="$1"
  local command="$2"
  local description="$3"
  
  echo ""
  echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo -e "${CYAN}🧪 Running: ${suite_name}${NC}"
  echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  if [ -n "$description" ]; then
    echo -e "${YELLOW}📋 ${description}${NC}"
  fi
  echo ""
  
  if [ "$VERBOSE" = true ]; then
    eval "$command"
    local exit_code=$?
  else
    eval "$command" > /tmp/test_output.log 2>&1
    local exit_code=$?
    if [ $exit_code -ne 0 ]; then
      cat /tmp/test_output.log
    fi
  fi
  
  if [ $exit_code -eq 0 ]; then
    echo -e "${GREEN}✅ ${suite_name} PASSED${NC}"
    PASSED_TESTS=$((PASSED_TESTS + 1))
  else
    echo -e "${RED}❌ ${suite_name} FAILED${NC}"
    FAILED_TESTS=$((FAILED_TESTS + 1))
    FAILED_SUITES+=("${suite_name}")
    if [ "$FAIL_FAST" = true ]; then
      echo -e "${RED}⏹️  Stopping due to --fail-fast${NC}"
      exit 1
    fi
  fi
  
  TOTAL_TESTS=$((TOTAL_TESTS + 1))
}

# Start test execution
echo -e "${CYAN}╔════════════════════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║                    COMPREHENSIVE TEST SUITE RUNNER                            ║${NC}"
echo -e "${CYAN}╚════════════════════════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${YELLOW}Test Configuration:${NC}"
echo "  - Unit Tests: $RUN_UNIT"
echo "  - Integration Tests: $RUN_INTEGRATION"
echo "  - Tool Tests: $RUN_TOOLS"
echo "  - Plugin Tests: $RUN_PLUGINS"
echo "  - Coverage: $RUN_COVERAGE"
echo "  - Verbose: $VERBOSE"
echo "  - Fail Fast: $FAIL_FAST"
echo ""

# 1. Type Checking
echo -e "${BLUE}📋 Step 1: Type Checking${NC}"
run_test_suite "Type Checking" "yarn type-check" "TypeScript type checking"

# 2. Unit Tests
if [ "$RUN_UNIT" = true ]; then
  echo -e "${BLUE}📋 Step 2: Unit Tests${NC}"
  
  if [ "$RUN_COVERAGE" = true ]; then
    run_test_suite "Unit Tests (with coverage)" "yarn test:coverage" "Jest unit tests with coverage"
  else
    run_test_suite "Unit Tests" "yarn test" "Jest unit tests"
  fi
fi

# 3. Plugin Validation
if [ "$RUN_PLUGINS" = true ]; then
  echo -e "${BLUE}📋 Step 3: Plugin Validation${NC}"
  run_test_suite "Plugin Validation" "yarn validate-plugins" "Validate all plugin structures"
fi

# 4. Dashboard Validation
if [ "$RUN_INTEGRATION" = true ]; then
  echo -e "${BLUE}📋 Step 4: Dashboard Validation${NC}"
  run_test_suite "Dashboard Validation" "yarn validate-dashboard" "Validate dashboard JSON schemas"
fi

# 5. Tool Tests
if [ "$RUN_TOOLS" = true ]; then
  echo -e "${BLUE}📋 Step 5: Plugin Management Tools${NC}"
  
  # Build plugin tool
  run_test_suite "Build Plugin Tool" "yarn build:plugin --help 2>&1 | head -5" "Build plugin tool help"
  
  # Install plugin tool
  run_test_suite "Install Plugin Tool" "yarn install:plugin 2>&1 | head -5" "Install plugin tool help"
  
  # Update plugin tool
  run_test_suite "Update Plugin Tool" "yarn update:plugin 2>&1 | head -5" "Update plugin tool help"
  
  # Plugin creator test
  if [ -f "tools/test-plugin-creator.ts" ]; then
    run_test_suite "Plugin Creator Test" "yarn test:plugin-creator" "Plugin creation tool test"
  fi
fi

# 6. Plugin-Specific Tests
if [ "$RUN_PLUGINS" = true ]; then
  echo -e "${BLUE}📋 Step 6: Plugin-Specific Tests${NC}"
  
  # GIS Plugin tests
  if [ -d "src/plugins/presentation/gis-plugin/tests" ]; then
    run_test_suite "GIS Plugin Tests" \
      "yarn test src/plugins/presentation/gis-plugin/tests" \
      "GIS plugin feature tests"
  fi
  
  # ECharts Plugin tests
  if [ -f "src/plugins/presentation/echarts-plugin/tests/index.test.ts" ]; then
    run_test_suite "ECharts Plugin Tests" \
      "yarn test src/plugins/presentation/echarts-plugin/tests" \
      "ECharts plugin tests"
  fi
  
  # Table Plugin tests
  if [ -f "src/plugins/presentation/table-plugin/tests/index.test.ts" ]; then
    run_test_suite "Table Plugin Tests" \
      "yarn test src/plugins/presentation/table-plugin/tests" \
      "Table plugin tests"
  fi
  
  # Panel Plugin tests
  if [ -f "src/plugins/presentation/panel-plugin/tests/PanelPlugin.test.ts" ]; then
    run_test_suite "Panel Plugin Tests" \
      "yarn test src/plugins/presentation/panel-plugin/tests" \
      "Panel plugin tests"
  fi
  
  # Data Source Plugin tests
  if [ -f "src/plugins/data-source/http-api-plugin/tests/index.test.ts" ]; then
    run_test_suite "HTTP API Plugin Tests" \
      "yarn test src/plugins/data-source/http-api-plugin/tests" \
      "HTTP API data source plugin tests"
  fi
  
  if [ -f "src/plugins/data-source/static-data-plugin/tests/index.test.ts" ]; then
    run_test_suite "Static Data Plugin Tests" \
      "yarn test src/plugins/data-source/static-data-plugin/tests" \
      "Static data source plugin tests"
  fi
fi

# 7. Integration Tests
if [ "$RUN_INTEGRATION" = true ]; then
  echo -e "${BLUE}📋 Step 7: Integration Tests${NC}"
  
  # Dashboard integration tests
  if [ -f "src/__tests__/dashboard.spec.ts" ]; then
    run_test_suite "Dashboard Integration Tests" \
      "yarn test src/__tests__/dashboard.spec.ts" \
      "Dashboard integration tests"
  fi
  
  # Component integration tests
  if [ -f "src/__tests__/components/DashboardViewer.spec.ts" ]; then
    run_test_suite "Dashboard Viewer Tests" \
      "yarn test src/__tests__/components/DashboardViewer.spec.ts" \
      "Dashboard viewer component tests"
  fi
fi

# Summary
echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${CYAN}📊 TEST SUMMARY${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "Total Test Suites: ${TOTAL_TESTS}"
echo -e "${GREEN}✅ Passed: ${PASSED_TESTS}${NC}"
if [ $FAILED_TESTS -gt 0 ]; then
  echo -e "${RED}❌ Failed: ${FAILED_TESTS}${NC}"
  echo ""
  echo -e "${RED}Failed Test Suites:${NC}"
  for suite in "${FAILED_SUITES[@]}"; do
    echo -e "  ${RED}❌ ${suite}${NC}"
  done
  echo ""
  exit 1
else
  echo -e "${GREEN}✅ All tests passed!${NC}"
  echo ""
  exit 0
fi

