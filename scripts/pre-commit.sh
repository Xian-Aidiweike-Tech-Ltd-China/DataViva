#!/bin/bash

# Pre-commit hook for plugin validation
# This script runs before each commit to ensure plugin integrity

echo "🔍 Running pre-commit plugin validation..."

# Run plugin validation
if ! yarn validate-plugins; then
    echo "❌ Plugin validation failed! Please fix the errors above before committing."
    exit 1
fi

# Run type checking
if ! yarn type-check; then
    echo "❌ Type checking failed! Please fix the TypeScript errors before committing."
    exit 1
fi

echo "✅ All validations passed! Proceeding with commit."
exit 0
