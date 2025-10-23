#!/bin/bash

# Plugin Creator Script
# Usage: ./scripts/create-plugin.sh [options]

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Please run this script from the project root directory"
    exit 1
fi

# Run the TypeScript plugin creator
npm run create-plugin "$@"
