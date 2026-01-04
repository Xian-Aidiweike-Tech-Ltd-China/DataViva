#!/bin/bash
#
# Production Environment Startup Script (Linux/macOS)
# 
# Starts DataViva platform in production mode
#
# Usage:
#   ./scripts/start-production.sh [options]
#   ./scripts/start-production.sh --port 3003
#   ./scripts/start-production.sh --pm2
#   ./scripts/start-production.sh --systemd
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

# Default values
PORT=${PORT:-3003}
USE_PM2=false
USE_SYSTEMD=false
NODE_ENV=production

# Parse arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    --port)
      PORT="$2"
      shift 2
      ;;
    --pm2)
      USE_PM2=true
      shift
      ;;
    --systemd)
      USE_SYSTEMD=true
      shift
      ;;
    --help|-h)
      echo "Usage: $0 [options]"
      echo ""
      echo "Options:"
      echo "  --port PORT       Server port (default: 3003)"
      echo "  --pm2             Use PM2 to manage process"
      echo "  --systemd         Use systemd service (Linux only)"
      echo "  --help, -h        Show this help message"
      echo ""
      echo "Environment Variables:"
      echo "  PORT              Server port"
      echo "  NODE_ENV          Node environment (default: production)"
      echo ""
      exit 0
      ;;
    *)
      echo -e "${RED}❌ Unknown option: $1${NC}"
      exit 1
      ;;
  esac
done

# Change to project root
cd "$PROJECT_ROOT"

# Check if dist directory exists
if [ ! -d "dist" ]; then
    echo -e "${RED}❌ Error: dist/ directory not found${NC}"
    echo "Please run 'yarn build' first to build the production version."
    exit 1
fi

# Check if server directory exists
if [ ! -d "server" ]; then
    echo -e "${RED}❌ Error: server/ directory not found${NC}"
    exit 1
fi

# Check if tsx is available
if ! command -v tsx &> /dev/null; then
    echo -e "${YELLOW}⚠️  tsx not found, installing globally...${NC}"
    npm install -g tsx
fi

# Export environment variables
export NODE_ENV=$NODE_ENV
export PORT=$PORT

echo -e "${BLUE}🚀 Starting DataViva in production mode...${NC}"
echo -e "${BLUE}   Port: ${PORT}${NC}"
echo -e "${BLUE}   Environment: ${NODE_ENV}${NC}"
echo ""

# Create logs directory
mkdir -p logs

# Start based on method
if [ "$USE_SYSTEMD" = true ]; then
    # Systemd service
    if [ "$(uname)" != "Linux" ]; then
        echo -e "${RED}❌ Error: systemd is only available on Linux${NC}"
        exit 1
    fi
    
    echo -e "${BLUE}📦 Using systemd service...${NC}"
    sudo systemctl start dataviva
    sudo systemctl status dataviva
    
elif [ "$USE_PM2" = true ]; then
    # PM2
    if ! command -v pm2 &> /dev/null; then
        echo -e "${YELLOW}⚠️  PM2 not found, installing globally...${NC}"
        npm install -g pm2
    fi
    
    echo -e "${BLUE}📦 Using PM2...${NC}"
    
    # Check if ecosystem.config.js exists
    if [ ! -f "ecosystem.config.js" ]; then
        echo -e "${YELLOW}⚠️  ecosystem.config.js not found, creating default...${NC}"
        cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'dataviva',
    script: 'server/index.ts',
    interpreter: 'tsx',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: ${PORT}
    },
    error_file: './logs/pm2-error.log',
    out_file: './logs/pm2-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G'
  }]
};
EOF
    fi
    
    pm2 start ecosystem.config.js
    pm2 save
    echo ""
    echo -e "${GREEN}✅ Server started with PM2${NC}"
    echo "   Use 'pm2 logs dataviva' to view logs"
    echo "   Use 'pm2 stop dataviva' to stop"
    
else
    # Direct execution
    echo -e "${BLUE}📦 Starting server directly...${NC}"
    echo ""
    tsx server/index.ts
fi
