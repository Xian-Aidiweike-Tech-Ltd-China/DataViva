#!/bin/bash
# Test script for archive installation
# This simulates the production installation process

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ARCHIVE_PATH="$SCRIPT_DIR/dist/plugins-all.tar.gz"
TEST_DIR="$SCRIPT_DIR/.test-install"

echo "🧪 Testing Archive Installation"
echo "================================"
echo ""

# Check archive exists
if [ ! -f "$ARCHIVE_PATH" ]; then
  echo "❌ Archive not found: $ARCHIVE_PATH"
  echo "   Please run: yarn build:plugins:archive"
  exit 1
fi

echo "✅ Archive found: $ARCHIVE_PATH"
echo "   Size: $(du -h "$ARCHIVE_PATH" | cut -f1)"
echo ""

# Create test directory
echo "📁 Creating test directory..."
rm -rf "$TEST_DIR"
mkdir -p "$TEST_DIR/src/plugins"

# Create empty index.ts
cat > "$TEST_DIR/src/plugins/index.ts" << 'EOF'
/**
 * Plugin Registry Index - TEST VERSION
 */
export const pluginLists: any[] = [];
export const pluginClasses: Record<string, any> = {};
export default { pluginLists, pluginClasses };
EOF

echo "✅ Test directory created: $TEST_DIR"
echo ""

# Extract archive
echo "📦 Extracting archive..."
cd "$TEST_DIR"
tar -xzf "$ARCHIVE_PATH"
echo "✅ Archive extracted"
echo ""

# Check extracted plugins
if [ -d "plugins" ]; then
  PLUGIN_COUNT=$(find plugins -name "plugin-list.ts" | wc -l)
  echo "✅ Found $PLUGIN_COUNT plugins in archive"
  echo ""
  echo "Plugins found:"
  find plugins -name "plugin-list.ts" | sed 's|plugins/||' | sed 's|/plugin-list.ts||' | sort
  echo ""
else
  echo "❌ Plugins directory not found in archive"
  exit 1
fi

# Simulate installation
echo "📋 Simulating installation..."
echo ""

PLUGINS_INSTALLED=0
for plugin_dir in plugins/*/; do
  if [ -f "${plugin_dir}plugin-list.ts" ]; then
    plugin_name=$(basename "$plugin_dir")
    
    # Determine category
    if grep -q "category.*presentation" "${plugin_dir}plugin-list.ts" 2>/dev/null; then
      category="presentation"
    elif grep -q "category.*data-source" "${plugin_dir}plugin-list.ts" 2>/dev/null; then
      category="data-source"
    else
      category="visualization"
    fi
    
    dest_dir="src/plugins/${category}/${plugin_name}"
    mkdir -p "$dest_dir"
    
    echo "  ✓ $plugin_name -> $dest_dir"
    ((PLUGINS_INSTALLED++))
  fi
done

echo ""
echo "✅ Installation simulation complete!"
echo "   Plugins installed: $PLUGINS_INSTALLED"
echo ""

# Check structure
echo "📁 Installed structure:"
echo "   Presentation plugins:"
ls -1 src/plugins/presentation/ 2>/dev/null | sed 's/^/     - /' || echo "     (none)"
echo "   Data-source plugins:"
ls -1 src/plugins/data-source/ 2>/dev/null | sed 's/^/     - /' || echo "     (none)"
echo ""

# Cleanup
echo "🧹 Cleaning up test directory..."
rm -rf "$TEST_DIR"
echo "✅ Test complete!"
echo ""
echo "📌 Archive is ready for production installation!"
echo "   Transfer: dist/plugins-all.tar.gz"
echo "   Install: yarn install:from-archive /path/to/plugins-all.tar.gz"

