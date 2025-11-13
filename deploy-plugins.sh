#!/bin/bash
# Automated plugin deployment script
# Installs plugins from archive and optionally rebuilds production

set -e

ARCHIVE_PATH="$1"
AUTO_REBUILD="${2:---rebuild}"

if [ -z "$ARCHIVE_PATH" ]; then
  echo "Usage: ./deploy-plugins.sh [archive-path] [--rebuild|--no-rebuild]"
  echo ""
  echo "Examples:"
  echo "  ./deploy-plugins.sh plugins-all.tar.gz"
  echo "  ./deploy-plugins.sh plugins-all.tar.gz --rebuild"
  echo "  ./deploy-plugins.sh plugins-all.tar.gz --no-rebuild"
  exit 1
fi

echo "🚀 Automated Plugin Deployment"
echo "================================"
echo ""

# Install plugins
echo "📦 Installing plugins from archive..."
if [ "$AUTO_REBUILD" = "--rebuild" ]; then
  yarn install:from-archive "$ARCHIVE_PATH" --rebuild
else
  yarn install:from-archive "$ARCHIVE_PATH"
  
  if [ "$AUTO_REBUILD" != "--no-rebuild" ]; then
    echo ""
    read -p "Rebuild production now? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
      echo "🔨 Rebuilding production..."
      yarn build
      echo "✅ Rebuild complete!"
    fi
  fi
fi

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📌 Next step: Restart production server (if needed)"
