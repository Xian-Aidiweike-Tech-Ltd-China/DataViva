#!/bin/bash
#
# Plugin Feature Test Suite
# 
# Tests all plugin features and functionality
#
# Usage:
#   ./scripts/test-plugins.sh [options]
#   ./scripts/test-plugins.sh --gis
#   ./scripts/test-plugins.sh --all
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
TEST_GIS=true
TEST_ECHARTS=true
TEST_TABLE=true
TEST_PANEL=true
TEST_CARD=true
TEST_BUTTON_GROUP=true
TEST_DATA_SOURCE=true
TEST_ALL=false

# Parse arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    --gis)
      TEST_GIS=true
      TEST_ECHARTS=false
      TEST_TABLE=false
      TEST_PANEL=false
      TEST_CARD=false
      TEST_BUTTON_GROUP=false
      TEST_DATA_SOURCE=false
      shift
      ;;
    --echarts)
      TEST_GIS=false
      TEST_ECHARTS=true
      TEST_TABLE=false
      TEST_PANEL=false
      TEST_CARD=false
      TEST_BUTTON_GROUP=false
      TEST_DATA_SOURCE=false
      shift
      ;;
    --all)
      TEST_ALL=true
      shift
      ;;
    --help)
      echo "Usage: $0 [options]"
      echo ""
      echo "Options:"
      echo "  --gis          Test only GIS plugin"
      echo "  --echarts      Test only ECharts plugin"
      echo "  --all          Test all plugins"
      echo "  --help         Show this help message"
      exit 0
      ;;
    *)
      echo -e "${RED}Unknown option: $1${NC}"
      exit 1
      ;;
  esac
done

cd "$PROJECT_ROOT"

# Test results
TOTAL=0
PASSED=0
FAILED=0
FAILED_PLUGINS=()

# Function to test a plugin
test_plugin() {
  local plugin_name="$1"
  local test_path="$2"
  local description="$3"
  
  TOTAL=$((TOTAL + 1))
  echo -e "${CYAN}Testing: ${plugin_name}${NC}"
  if [ -n "$description" ]; then
    echo -e "${YELLOW}  ${description}${NC}"
  fi
  
  if [ ! -f "$test_path" ]; then
    echo -e "${YELLOW}⚠️  Test file not found: ${test_path}${NC}"
    return 0  # Skip if test doesn't exist
  fi
  
  if yarn test "$test_path" > /tmp/plugin_test.log 2>&1; then
    echo -e "${GREEN}✅ ${plugin_name} - PASSED${NC}"
    PASSED=$((PASSED + 1))
    return 0
  else
    echo -e "${RED}❌ ${plugin_name} - FAILED${NC}"
    cat /tmp/plugin_test.log
    FAILED=$((FAILED + 1))
    FAILED_PLUGINS+=("${plugin_name}")
    return 1
  fi
}

echo -e "${CYAN}╔════════════════════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║                    PLUGIN FEATURE TEST SUITE                                  ║${NC}"
echo -e "${CYAN}╚════════════════════════════════════════════════════════════════════════════════╝${NC}"
echo ""

# GIS Plugin Tests
if [ "$TEST_GIS" = true ] || [ "$TEST_ALL" = true ]; then
  echo -e "${BLUE}🗺️  Testing GIS Plugin${NC}"
  
  # Main GIS plugin tests
  test_plugin "GIS Plugin - Main" \
    "src/plugins/presentation/gis-plugin/tests/index.test.ts" \
    "Core GIS plugin functionality"
  
  # Manual animation tests
  test_plugin "GIS Plugin - Manual Animation" \
    "src/plugins/presentation/gis-plugin/tests/manual-animation.test.ts" \
    "Manual animation control"
  
  # Unified animation settings
  test_plugin "GIS Plugin - Unified Animation" \
    "src/plugins/presentation/gis-plugin/tests/unified-animation-settings.test.ts" \
    "Unified animation settings schema"
  
  # Coordinate transformation
  test_plugin "GIS Plugin - Coordinate Transformation" \
    "src/plugins/presentation/gis-plugin/tests/coordinate-transformation.test.ts" \
    "Coordinate system transformation"
  
  # Hybrid model tests
  test_plugin "GIS Plugin - Hybrid Models" \
    "src/plugins/presentation/gis-plugin/tests/hybrid-model.test.ts" \
    "Hybrid Cesium/Three.js model loading"
  
  # Enhanced schema tests
  test_plugin "GIS Plugin - Enhanced Schema" \
    "src/plugins/presentation/gis-plugin/tests/enhanced-schema.test.ts" \
    "Enhanced JSON schema validation"
  
  # Unified features settings
  if [ -f "src/plugins/presentation/gis-plugin/tests/unified-features-settings.test.ts" ]; then
    test_plugin "GIS Plugin - Unified Features" \
      "src/plugins/presentation/gis-plugin/tests/unified-features-settings.test.ts" \
      "Unified features settings schema"
  fi
fi

# ECharts Plugin Tests
if [ "$TEST_ECHARTS" = true ] || [ "$TEST_ALL" = true ]; then
  echo -e "${BLUE}📊 Testing ECharts Plugin${NC}"
  test_plugin "ECharts Plugin" \
    "src/plugins/presentation/echarts-plugin/tests/index.test.ts" \
    "ECharts visualization plugin"
fi

# Table Plugin Tests
if [ "$TEST_TABLE" = true ] || [ "$TEST_ALL" = true ]; then
  echo -e "${BLUE}📋 Testing Table Plugin${NC}"
  test_plugin "Table Plugin" \
    "src/plugins/presentation/table-plugin/tests/index.test.ts" \
    "Table visualization plugin"
fi

# Panel Plugin Tests
if [ "$TEST_PANEL" = true ] || [ "$TEST_ALL" = true ]; then
  echo -e "${BLUE}📦 Testing Panel Plugin${NC}"
  test_plugin "Panel Plugin" \
    "src/plugins/presentation/panel-plugin/tests/PanelPlugin.test.ts" \
    "Panel container plugin"
fi

# Card Plugin Tests
if [ "$TEST_CARD" = true ] || [ "$TEST_ALL" = true ]; then
  echo -e "${BLUE}🃏 Testing Card Plugin${NC}"
  test_plugin "Card Plugin" \
    "src/plugins/presentation/card-plugin/tests/index.test.ts" \
    "Card visualization plugin"
fi

# Data Source Plugin Tests
if [ "$TEST_DATA_SOURCE" = true ] || [ "$TEST_ALL" = true ]; then
  echo -e "${BLUE}🔌 Testing Data Source Plugins${NC}"
  
  test_plugin "HTTP API Plugin" \
    "src/plugins/data-source/http-api-plugin/tests/index.test.ts" \
    "HTTP API data source"
  
  test_plugin "Static Data Plugin" \
    "src/plugins/data-source/static-data-plugin/tests/index.test.ts" \
    "Static data source"
fi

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
  echo ""
  echo -e "${RED}Failed Plugins:${NC}"
  for plugin in "${FAILED_PLUGINS[@]}"; do
    echo -e "  ${RED}❌ ${plugin}${NC}"
  done
  echo ""
  exit 1
else
  echo -e "${GREEN}✅ All plugin tests passed!${NC}"
  echo ""
  exit 0
fi

