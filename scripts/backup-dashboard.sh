#!/bin/bash

# Backup script for demo-dashboard.json and demo-dashboard-split
# Backs up to schema-archive directory with timestamp

set -e

# Get the script directory and project root
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
PUBLIC_DIR="$PROJECT_ROOT/public"
ARCHIVE_DIR="$PUBLIC_DIR/schema-archive"

# Create archive directory if it doesn't exist
mkdir -p "$ARCHIVE_DIR"

# Generate timestamp
TIMESTAMP=$(date +%Y%m%d-%H%M%S)

echo "🔄 Starting backup at $(date)"
echo "📁 Archive directory: $ARCHIVE_DIR"
echo "⏰ Timestamp: $TIMESTAMP"

# Backup demo-dashboard.json (check multiple possible locations/names)
DASHBOARD_FILES=(
    "$PUBLIC_DIR/demo-dashboard.json"
    "$PUBLIC_DIR/demo-dashboard-single.json"
    "$PROJECT_ROOT/dist/demo-dashboard.json"
    "$PROJECT_ROOT/dist/demo-dashboard-single.json"
)

DASHBOARD_BACKED_UP=false

for DASHBOARD_FILE in "${DASHBOARD_FILES[@]}"; do
    if [ -f "$DASHBOARD_FILE" ]; then
        FILENAME=$(basename "$DASHBOARD_FILE")
        BACKUP_NAME="demo-dashboard.json.bk-${TIMESTAMP}"
        BACKUP_PATH="$ARCHIVE_DIR/$BACKUP_NAME"
        
        echo "📄 Backing up $FILENAME to $BACKUP_NAME"
        cp "$DASHBOARD_FILE" "$BACKUP_PATH"
        echo "✅ Backed up: $BACKUP_NAME"
        DASHBOARD_BACKED_UP=true
        break
    fi
done

if [ "$DASHBOARD_BACKED_UP" = false ]; then
    echo "⚠️  Warning: demo-dashboard.json not found in expected locations"
    echo "   Searched: ${DASHBOARD_FILES[*]}"
fi

# Backup demo-dashboard-split directory
SPLIT_DIRS=(
    "$PUBLIC_DIR/demo-dashboard-split"
    "$PROJECT_ROOT/dist/demo-dashboard-split"
)

SPLIT_BACKED_UP=false

for SPLIT_DIR in "${SPLIT_DIRS[@]}"; do
    if [ -d "$SPLIT_DIR" ]; then
        BACKUP_NAME="demo-dashboard-split.bk-${TIMESTAMP}.tar.gz"
        BACKUP_PATH="$ARCHIVE_DIR/$BACKUP_NAME"
        
        echo "📦 Backing up demo-dashboard-split directory to $BACKUP_NAME"
        
        # Create tar.gz archive
        cd "$(dirname "$SPLIT_DIR")"
        tar -czf "$BACKUP_PATH" "$(basename "$SPLIT_DIR")"
        
        # Get file size
        SIZE=$(du -h "$BACKUP_PATH" | cut -f1)
        echo "✅ Backed up: $BACKUP_NAME (Size: $SIZE)"
        SPLIT_BACKED_UP=true
        break
    fi
done

if [ "$SPLIT_BACKED_UP" = false ]; then
    echo "⚠️  Warning: demo-dashboard-split directory not found in expected locations"
    echo "   Searched: ${SPLIT_DIRS[*]}"
fi

# Summary
echo ""
echo "📊 Backup Summary:"
if [ "$DASHBOARD_BACKED_UP" = true ]; then
    echo "   ✅ demo-dashboard.json: Backed up"
else
    echo "   ❌ demo-dashboard.json: Not found"
fi

if [ "$SPLIT_BACKED_UP" = true ]; then
    echo "   ✅ demo-dashboard-split: Backed up"
else
    echo "   ❌ demo-dashboard-split: Not found"
fi

echo ""
echo "✨ Backup completed at $(date)"
echo "📁 Archive location: $ARCHIVE_DIR"

