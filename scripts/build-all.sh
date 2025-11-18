#!/bin/bash
#
# Comprehensive Build Script
# 
# Builds all plugins and the platform in the correct order.
# This script ensures plugins are built before the platform build.
#
# Usage:
#   ./scripts/build-all.sh [options]
#   ./scripts/build-all.sh --plugins-only
#   ./scripts/build-all.sh --platform-only
#   ./scripts/build-all.sh --archive
#

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Get script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$( cd "$SCRIPT_DIR/.." && pwd )"

# Default options
BUILD_PLUGINS=true
BUILD_PLATFORM=true
CREATE_ARCHIVE=false
VALIDATE=true

# Parse arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    --plugins-only)
      BUILD_PLATFORM=false
      shift
      ;;
    --platform-only)
      BUILD_PLUGINS=false
      shift
      ;;
    --archive)
      CREATE_ARCHIVE=true
      shift
      ;;
    --no-validate)
      VALIDATE=false
      shift
      ;;
    --help)
      echo "Usage: $0 [options]"
      echo ""
      echo "Options:"
      echo "  --plugins-only    Build only plugins, skip platform"
      echo "  --platform-only   Build only platform, skip plugins"
      echo "  --archive         Create archives for all plugins"
      echo "  --no-validate     Skip validation before build"
      echo "  --help            Show this help message"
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

echo -e "${BLUE}🚀 Starting comprehensive build process...${NC}"
echo ""

# Step 1: Validate (if enabled)
if [ "$VALIDATE" = true ]; then
  echo -e "${BLUE}📋 Step 1: Validating plugins and dashboard...${NC}"
  if yarn validate-plugins && yarn validate-dashboard; then
    echo -e "${GREEN}✅ Validation passed${NC}"
  else
    echo -e "${RED}❌ Validation failed${NC}"
    exit 1
  fi
  echo ""
fi

# Step 2: Build plugins (if enabled)
if [ "$BUILD_PLUGINS" = true ]; then
  echo -e "${BLUE}📦 Step 2: Building all plugins...${NC}"
  
  if [ "$CREATE_ARCHIVE" = true ]; then
    if yarn build:plugins --archive; then
      echo -e "${GREEN}✅ Plugins built and archived${NC}"
    else
      echo -e "${RED}❌ Plugin build failed${NC}"
      exit 1
    fi
  else
    if yarn build:plugins; then
      echo -e "${GREEN}✅ Plugins built successfully${NC}"
    else
      echo -e "${RED}❌ Plugin build failed${NC}"
      exit 1
    fi
  fi
  echo ""
fi

# Step 3: Build platform (if enabled)
if [ "$BUILD_PLATFORM" = true ]; then
  echo -e "${BLUE}🏗️  Step 3: Building platform...${NC}"
  if yarn build; then
    echo -e "${GREEN}✅ Platform built successfully${NC}"
  else
    echo -e "${RED}❌ Platform build failed${NC}"
    exit 1
  fi
  echo ""
fi

# Summary
echo -e "${GREEN}🎉 Build process completed successfully!${NC}"
echo ""
echo "📊 Build Summary:"
if [ "$BUILD_PLUGINS" = true ]; then
  echo "  ✅ Plugins built"
  if [ "$CREATE_ARCHIVE" = true ]; then
    echo "  ✅ Plugin archives created"
  fi
fi
if [ "$BUILD_PLATFORM" = true ]; then
  echo "  ✅ Platform built"
fi
if [ "$VALIDATE" = true ]; then
  echo "  ✅ Validation passed"
fi
echo ""
echo "📁 Output locations:"
if [ "$BUILD_PLUGINS" = true ]; then
  echo "  - Plugins: dist/plugins/"
  if [ "$CREATE_ARCHIVE" = true ]; then
    echo "  - Archives: dist/plugins/*.tar.gz"
  fi
fi
if [ "$BUILD_PLATFORM" = true ]; then
  echo "  - Platform: dist/"
fi

