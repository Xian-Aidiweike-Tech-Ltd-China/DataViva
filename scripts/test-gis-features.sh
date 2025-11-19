#!/bin/bash
#
# GIS Plugin Feature Test Suite
# 
# Comprehensive tests for all GIS plugin features
#
# Usage:
#   ./scripts/test-gis-features.sh [options]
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
FAILED_TESTS=()

# Function to test a feature
test_feature() {
  local feature_name="$1"
  local test_path="$2"
  local description="$3"
  
  TOTAL=$((TOTAL + 1))
  echo -e "${CYAN}Testing: ${feature_name}${NC}"
  if [ -n "$description" ]; then
    echo -e "${YELLOW}  ${description}${NC}"
  fi
  
  if [ ! -f "$test_path" ]; then
    echo -e "${YELLOW}⚠️  Test file not found: ${test_path}${NC}"
    return 0  # Skip if test doesn't exist
  fi
  
  if yarn test "$test_path" > /tmp/gis_test.log 2>&1; then
    echo -e "${GREEN}✅ ${feature_name} - PASSED${NC}"
    PASSED=$((PASSED + 1))
    return 0
  else
    echo -e "${RED}❌ ${feature_name} - FAILED${NC}"
    cat /tmp/gis_test.log | tail -30
    FAILED=$((FAILED + 1))
    FAILED_TESTS+=("${feature_name}")
    return 1
  fi
}

echo -e "${CYAN}╔════════════════════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║                  GIS PLUGIN FEATURE TEST SUITE                                ║${NC}"
echo -e "${CYAN}╚════════════════════════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Core Features
echo -e "${BLUE}🎯 Core Features${NC}"
test_feature "GIS Plugin Core" \
  "src/plugins/presentation/gis-plugin/tests/index.test.ts" \
  "Core GIS plugin functionality"

# Animation Features
echo -e "${BLUE}🎬 Animation Features${NC}"
test_feature "Manual Animation Control" \
  "src/plugins/presentation/gis-plugin/tests/manual-animation.test.ts" \
  "Manual animation control for Cesium models"

test_feature "Unified Animation Settings" \
  "src/plugins/presentation/gis-plugin/tests/unified-animation-settings.test.ts" \
  "Unified animation settings schema for Cesium and Three.js"

# Coordinate System Features
echo -e "${BLUE}🌍 Coordinate System Features${NC}"
test_feature "Coordinate Transformation" \
  "src/plugins/presentation/gis-plugin/tests/coordinate-transformation.test.ts" \
  "Coordinate system transformation (WGS84, GCJ02, BD09)"

# Model Loading Features
echo -e "${BLUE}📦 Model Loading Features${NC}"
test_feature "Hybrid Model Loading" \
  "src/plugins/presentation/gis-plugin/tests/hybrid-model.test.ts" \
  "Hybrid Cesium/Three.js model loading"

# Schema Features
echo -e "${BLUE}📋 Schema Features${NC}"
test_feature "Enhanced Schema" \
  "src/plugins/presentation/gis-plugin/tests/enhanced-schema.test.ts" \
  "Enhanced JSON schema validation"

if [ -f "src/plugins/presentation/gis-plugin/tests/unified-features-settings.test.ts" ]; then
  test_feature "Unified Features Settings" \
    "src/plugins/presentation/gis-plugin/tests/unified-features-settings.test.ts" \
    "Unified features settings (materials, shadows, renderer options)"
fi

# Rendering Utilities
echo -e "${BLUE}⚙️  Rendering Utilities${NC}"
test_feature "Custom Primitive Utilities" \
  "src/plugins/presentation/gis-plugin/tests/custom-primitive-utils.test.ts" \
  "Ensures custom primitives run synchronously to avoid worker clone errors"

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
  echo -e "${RED}Failed Tests:${NC}"
  for test in "${FAILED_TESTS[@]}"; do
    echo -e "  ${RED}❌ ${test}${NC}"
  done
  echo ""
  exit 1
else
  echo -e "${GREEN}✅ All GIS feature tests passed!${NC}"
  echo ""
  exit 0
fi

