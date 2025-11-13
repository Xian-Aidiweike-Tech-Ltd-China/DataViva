#!/bin/bash
# Script to install all plugins on production system
# Usage: Run this on the production computer in the dashboard directory

PLUGINS=(
  "button-group-plugin"
  "card-plugin"
  "echarts-plugin"
  "gis-plugin"
  "http-api-plugin"
  "modal-plugin"
  "panel-plugin"
  "static-data-plugin"
  "table-plugin"
  "view-switcher-plugin"
)

DASHBOARD_PATH="${1:-.}"

echo "📦 Installing all plugins to: $DASHBOARD_PATH"
echo ""

for plugin in "${PLUGINS[@]}"; do
  echo "Installing $plugin..."
  if yarn install:plugin "$plugin" "$DASHBOARD_PATH" 2>/dev/null; then
    echo "  ✅ $plugin installed"
  else
    echo "  ⚠️  $plugin installation failed (may already be installed)"
  fi
done

echo ""
echo "✅ Installation complete!"
echo ""
echo "📌 Next steps:"
echo "   1. Validate: yarn validate-plugins"
echo "   2. Rebuild: yarn build"
echo "   3. Restart server if needed"
