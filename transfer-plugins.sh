#!/bin/bash
# Script to transfer all built plugins to production server
# Usage: ./transfer-plugins.sh user@production-server:/path/to/dashboard

if [ -z "$1" ]; then
  echo "Usage: $0 user@production-server:/path/to/dashboard"
  echo "Example: $0 admin@192.168.1.100:/var/www/dashboard"
  exit 1
fi

PRODUCTION_PATH="$1"
DIST_PLUGINS="dist/plugins"

if [ ! -d "$DIST_PLUGINS" ]; then
  echo "Error: $DIST_PLUGINS not found. Please build plugins first: yarn build:plugins"
  exit 1
fi

echo "📦 Transferring plugins to production..."
echo "   Source: $DIST_PLUGINS"
echo "   Destination: $PRODUCTION_PATH/dist/plugins/"

# Use rsync if available, otherwise use scp
if command -v rsync &> /dev/null; then
  rsync -avz --progress "$DIST_PLUGINS/" "$PRODUCTION_PATH/dist/plugins/"
else
  scp -r "$DIST_PLUGINS" "$PRODUCTION_PATH/dist/"
fi

echo ""
echo "✅ Transfer complete!"
echo ""
echo "📌 Next steps on production server:"
echo "   1. cd $(echo $PRODUCTION_PATH | cut -d: -f2)"
echo "   2. Install plugins: yarn install:plugin [plugin-id] ."
echo "   3. Rebuild: yarn build"
echo "   4. Restart server if needed"
