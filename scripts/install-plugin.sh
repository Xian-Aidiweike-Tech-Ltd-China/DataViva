#!/bin/bash
#
# Plugin Installation Script (Linux/macOS)
# 
# Installs a plugin from local build or archive
#
# Usage:
#   ./scripts/install-plugin.sh [plugin-id] [production-path] [options]
#   ./scripts/install-plugin.sh echarts /var/www/dashboard
#   ./scripts/install-plugin.sh echarts /var/www/dashboard --rebuild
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

# Check if yarn is available
if ! command -v yarn &> /dev/null; then
    echo -e "${RED}❌ Error: yarn is not installed${NC}"
    echo "Please install yarn first: https://yarnpkg.com/getting-started/install"
    exit 1
fi

# Check arguments
if [ $# -lt 2 ]; then
    echo -e "${RED}❌ Error: Missing required arguments${NC}"
    echo ""
    echo "Usage:"
    echo "  ./scripts/install-plugin.sh [plugin-id] [production-path] [options]"
    echo ""
    echo "Options:"
    echo "  --rebuild, --auto-rebuild  Automatically rebuild after installation"
    echo ""
    echo "Examples:"
    echo "  ./scripts/install-plugin.sh echarts /var/www/dashboard"
    echo "  ./scripts/install-plugin.sh echarts /var/www/dashboard --rebuild"
    exit 1
fi

PLUGIN_ID="$1"
PRODUCTION_PATH="$2"
shift 2
OPTIONS="$@"

# Resolve production path
if [[ "$PRODUCTION_PATH" != /* ]]; then
    PRODUCTION_PATH="$(cd "$PRODUCTION_PATH" && pwd)"
fi

echo -e "${BLUE}📦 Installing plugin: ${PLUGIN_ID}${NC}"
echo -e "${BLUE}   Production path: ${PRODUCTION_PATH}${NC}"
echo ""

# Change to project root
cd "$PROJECT_ROOT"

# Run installation
if yarn install:plugin "$PLUGIN_ID" "$PRODUCTION_PATH" $OPTIONS; then
    echo ""
    echo -e "${GREEN}✅ Plugin installation completed successfully!${NC}"
    exit 0
else
    echo ""
    echo -e "${RED}❌ Plugin installation failed${NC}"
    exit 1
fi

