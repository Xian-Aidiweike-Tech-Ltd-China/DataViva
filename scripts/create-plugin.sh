#!/bin/bash

# Plugin Creator Script
# 
# This script is a wrapper for the TypeScript plugin creator.
# It ensures we're in the correct directory and uses yarn 4 as per project rules.
# 
# Usage: ./scripts/create-plugin.sh [options]
# 
# For interactive mode, use: yarn create-plugin-interactive
# For command-line mode, use: yarn create-plugin [options]

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Please run this script from the project root directory"
    exit 1
fi

# Check if yarn is available
if ! command -v yarn &> /dev/null; then
    echo "❌ Error: yarn is not installed. Please install yarn 4 first."
    exit 1
fi

# Run the TypeScript plugin creator using yarn
yarn create-plugin "$@"
