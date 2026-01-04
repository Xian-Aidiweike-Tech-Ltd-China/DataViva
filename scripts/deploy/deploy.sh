#!/bin/bash

set -e

usage() {
  echo "Usage:"
  echo "  ./scripts/deploy.sh --target /opt/dataviva --artifacts /path/to/build --dashboard-path /data/dashboards [--dashboard-name foo] [--models-path /opt/models] [--keep 5]"
  echo ""
  echo "Required:"
  echo "  --target           Deployment root directory on this machine"
  echo "  --artifacts        Directory containing built artifacts (expected dist/ at minimum)"
  echo "  --dashboard-path   Dashboard JSON folder to link"
  echo ""
  echo "Optional:"
  echo "  --dashboard-name   Name under dist/ (default: basename(dashboard-path))"
  echo "  --models-path      External models directory to symlink (default: none)"
  echo "  --keep             How many releases to keep (default: 5)"
  echo "  --no-current        Do not update current symlink"
  exit 1
}

TARGET=""
ARTIFACTS=""
DASHBOARD_PATH=""
DASHBOARD_NAME=""
MODELS_PATH=""
KEEP=5
NO_CURRENT=false

while [[ $# -gt 0 ]]; do
  case $1 in
    --target)
      TARGET="$2"; shift 2;;
    --artifacts)
      ARTIFACTS="$2"; shift 2;;
    --dashboard-path)
      DASHBOARD_PATH="$2"; shift 2;;
    --dashboard-name)
      DASHBOARD_NAME="$2"; shift 2;;
    --models-path)
      MODELS_PATH="$2"; shift 2;;
    --keep)
      KEEP="$2"; shift 2;;
    --no-current)
      NO_CURRENT=true; shift;;
    --help|-h)
      usage;;
    *)
      echo "❌ Unknown option: $1"; usage;;
  esac
done

if [ -z "$TARGET" ] || [ -z "$ARTIFACTS" ] || [ -z "$DASHBOARD_PATH" ]; then
  echo "❌ Missing required args."
  usage
fi

# Validate models path if provided
if [ -n "$MODELS_PATH" ]; then
  if [ ! -d "$MODELS_PATH" ]; then
    echo "❌ Models directory not found: $MODELS_PATH"
    exit 1
  fi
  echo "ℹ️  Using external models directory: $MODELS_PATH"
fi

# Create target directory if it doesn't exist
if [ ! -d "$TARGET" ]; then
  echo "ℹ️  Creating target directory: $TARGET"
  mkdir -p "$TARGET" || { echo "❌ Failed to create target directory: $TARGET"; exit 1; }
fi

if [ ! -d "$ARTIFACTS" ]; then
  echo "❌ Artifacts directory not found: $ARTIFACTS"
  exit 1
fi

if [ ! -d "$DASHBOARD_PATH" ] && [ ! -f "$DASHBOARD_PATH" ]; then
  echo "❌ Dashboard directory or file not found: $DASHBOARD_PATH"
  exit 1
fi

if [ -z "$DASHBOARD_NAME" ]; then
  DASHBOARD_NAME="$(basename "$DASHBOARD_PATH")"
fi

TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
RELEASES_DIR="$TARGET/releases"
RELEASE_DIR="$RELEASES_DIR/$TIMESTAMP"
SHARED_DIR="$TARGET/shared"

mkdir -p "$RELEASE_DIR" "$RELEASES_DIR" "$SHARED_DIR"

if [ -d "$ARTIFACTS/dist" ]; then
  mkdir -p "$RELEASE_DIR/dist"
  if command -v rsync >/dev/null 2>&1; then
    rsync -a --delete "$ARTIFACTS/dist/" "$RELEASE_DIR/dist/"
  else
    cp -R "$ARTIFACTS/dist/." "$RELEASE_DIR/dist/"
  fi
else
  echo "❌ Expected dist/ under artifacts directory: $ARTIFACTS"
  exit 1
fi

if [ -d "$ARTIFACTS/public" ]; then
  mkdir -p "$RELEASE_DIR/dist"
  if command -v rsync >/dev/null 2>&1; then
    rsync -a "$ARTIFACTS/public/" "$RELEASE_DIR/dist/"
  else
    cp -R "$ARTIFACTS/public/." "$RELEASE_DIR/dist/"
  fi
else
  mkdir -p "$RELEASE_DIR/dist"
fi

if [ -d "$ARTIFACTS/server" ]; then
  mkdir -p "$RELEASE_DIR/server"
  if command -v rsync >/dev/null 2>&1; then
    rsync -a --delete "$ARTIFACTS/server/" "$RELEASE_DIR/server/"
  else
    cp -R "$ARTIFACTS/server/." "$RELEASE_DIR/server/"
  fi
fi

mkdir -p "$RELEASE_DIR/dist"
LINK_PATH="$RELEASE_DIR/dist/dashboard-json"

if [ -e "$LINK_PATH" ] || [ -L "$LINK_PATH" ]; then
  if [ -L "$LINK_PATH" ]; then
    rm -f "$LINK_PATH"
  else
    echo "❌ $LINK_PATH exists but is not a symlink. Refusing to overwrite."
    exit 1
  fi
fi

ln -s "$DASHBOARD_PATH" "$LINK_PATH"

# Create models symlink if models path is provided
if [ -n "$MODELS_PATH" ]; then
  MODELS_LINK_PATH="$RELEASE_DIR/dist/models"
  
  if [ -e "$MODELS_LINK_PATH" ] || [ -L "$MODELS_LINK_PATH" ]; then
    if [ -L "$MODELS_LINK_PATH" ]; then
      rm -f "$MODELS_LINK_PATH"
    else
      echo "❌ $MODELS_LINK_PATH exists but is not a symlink. Refusing to overwrite."
      exit 1
    fi
  fi
  
  ln -s "$MODELS_PATH" "$MODELS_LINK_PATH"
  echo "✅ Created models symlink: $MODELS_LINK_PATH -> $MODELS_PATH"
fi

if [ "$NO_CURRENT" = false ]; then
  ln -sfn "$RELEASE_DIR" "$TARGET/current"
fi

if [ -d "$RELEASES_DIR" ]; then
  COUNT=$(ls -1 "$RELEASES_DIR" | wc -l | tr -d ' ')
  if [ "$COUNT" -gt "$KEEP" ]; then
    TO_DELETE=$(ls -1t "$RELEASES_DIR" | tail -n +$((KEEP+1)))
    for d in $TO_DELETE; do
      rm -rf "$RELEASES_DIR/$d"
    done
  fi
fi

echo "✅ Deployed release: $RELEASE_DIR"
if [ "$NO_CURRENT" = false ]; then
  echo "✅ current -> $RELEASE_DIR"
fi
echo "✅ dashboard link: dist/$DASHBOARD_NAME -> $DASHBOARD_PATH"
if [ -n "$MODELS_PATH" ]; then
  echo "✅ models link: dist/models -> $MODELS_PATH"
fi
