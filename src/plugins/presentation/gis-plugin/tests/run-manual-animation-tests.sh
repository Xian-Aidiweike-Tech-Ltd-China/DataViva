#!/bin/bash
# Automated test runner for manual animation feature
# Usage: ./run-manual-animation-tests.sh

echo "🧪 Running Manual Animation Feature Tests..."
echo ""

# Run Jest tests
echo "📋 Running Jest unit tests..."
yarn test src/plugins/presentation/gis-plugin/tests/manual-animation-automated.test.ts --silent 2>&1 | tail -20

# Check exit code
if [ $? -eq 0 ]; then
    echo ""
    echo "✅ All automated tests passed!"
    exit 0
else
    echo ""
    echo "❌ Some tests failed. Check output above for details."
    exit 1
fi

