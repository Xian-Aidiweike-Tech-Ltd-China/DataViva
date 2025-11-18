#!/bin/bash
#
# Plugin Update Script (Linux/macOS)
# 
# Updates an existing plugin to a new version
#
# Usage:
#   ./scripts/update-plugin.sh [plugin-id] [source] [production-path] [options]
#   ./scripts/update-plugin.sh echarts dist/plugins/echarts /var/www/dashboard
#   ./scripts/update-plugin.sh echarts plugins-all.tar.gz /var/www/dashboard --rebuild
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
if [ $# -lt 3 ]; then
    echo -e "${RED}❌ Error: Missing required arguments${NC}"
    echo ""
    echo "Usage:"
    echo "  ./scripts/update-plugin.sh [plugin-id] [source] [production-path] [options]"
    echo ""
    echo "Source can be:"
    echo "  - Local directory: dist/plugins/echarts"
    echo "  - Archive file: plugins-all.tar.gz"
    echo "  - Remote URL: https://example.com/plugins/echarts.tar.gz"
    echo ""
    echo "Options:"
    echo "  --rebuild, --auto-rebuild  Automatically rebuild after update"
    echo "  --no-backup                Skip creating backup of old version"
    echo "  --force                    Force update even if versions match"
    echo ""
    echo "Examples:"
    echo "  ./scripts/update-plugin.sh echarts dist/plugins/echarts /var/www/dashboard"
    echo "  ./scripts/update-plugin.sh echarts plugins-all.tar.gz /var/www/dashboard --rebuild"
    echo "  ./scripts/update-plugin.sh echarts https://example.com/plugins/echarts.tar.gz /var/www/dashboard"
    exit 1
fi

PLUGIN_ID="$1"
SOURCE="$2"
PRODUCTION_PATH="$3"
shift 3
OPTIONS="$@"

# Resolve paths
if [[ "$SOURCE" != http* ]] && [[ "$SOURCE" != /* ]]; then
    SOURCE="$(cd "$(dirname "$SOURCE")" && pwd)/$(basename "$SOURCE")"
fi

if [[ "$PRODUCTION_PATH" != /* ]]; then
    PRODUCTION_PATH="$(cd "$PRODUCTION_PATH" && pwd)"
fi

echo -e "${BLUE}🔄 Updating plugin: ${PLUGIN_ID}${NC}"
echo -e "${BLUE}   Source: ${SOURCE}${NC}"
echo -e "${BLUE}   Production path: ${PRODUCTION_PATH}${NC}"
echo ""

# Change to project root
cd "$PROJECT_ROOT"

# Run update
if yarn update:plugin "$PLUGIN_ID" "$SOURCE" "$PRODUCTION_PATH" $OPTIONS; then
    echo ""
    echo -e "${GREEN}✅ Plugin update completed successfully!${NC}"
    exit 0
else
    echo ""
    echo -e "${RED}❌ Plugin update failed${NC}"
    exit 1
fi

