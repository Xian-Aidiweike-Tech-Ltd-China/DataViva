#!/bin/bash

# Test script for header sections title and description
# Tests all section configurations using the test JSON files

echo "=========================================="
echo "Testing Header Sections - Title and Description"
echo "=========================================="
echo ""

TEST_DIR="../dashboard-test-json/test-header"

# Test cases to verify
declare -a TEST_CASES=(
  "test-header-title-description-section-left"
  "test-header-title-description-section-right"
  "test-header-title-description-section-mixed"
  "test-header-title-description-section-default"
)

echo "Checking test case JSON files..."
echo ""

for test_case in "${TEST_CASES[@]}"; do
  echo "----------------------------------------"
  echo "Testing: $test_case"
  echo "----------------------------------------"
  
  if [ ! -d "$TEST_DIR/$test_case" ]; then
    echo "❌ Test case directory not found: $test_case"
    continue
  fi
  
  # Check if manifest.json exists
  if [ ! -f "$TEST_DIR/$test_case/manifest.json" ]; then
    echo "❌ manifest.json not found"
    continue
  fi
  
  # Check if header.json exists
  if [ ! -f "$TEST_DIR/$test_case/header.json" ]; then
    echo "❌ header.json not found"
    continue
  fi
  
  # Check if metadata.json exists
  if [ ! -f "$TEST_DIR/$test_case/metadata.json" ]; then
    echo "❌ metadata.json not found"
    continue
  fi
  
  # Extract titleSection and descriptionSection from header.json
  echo "Header configuration:"
  if command -v jq &> /dev/null; then
    title_section=$(jq -r '.titleSection // "center"' "$TEST_DIR/$test_case/header.json")
    desc_section=$(jq -r '.descriptionSection // "center"' "$TEST_DIR/$test_case/header.json")
    show_title=$(jq -r '.showTitle // true' "$TEST_DIR/$test_case/header.json")
    show_desc=$(jq -r '.showDescription // true' "$TEST_DIR/$test_case/header.json")
    
    echo "  - titleSection: $title_section"
    echo "  - descriptionSection: $desc_section"
    echo "  - showTitle: $show_title"
    echo "  - showDescription: $show_desc"
    
    # Check metadata
    title=$(jq -r '.title // ""' "$TEST_DIR/$test_case/metadata.json")
    description=$(jq -r '.description // ""' "$TEST_DIR/$test_case/metadata.json")
    
    echo "Metadata:"
    echo "  - title: $title"
    echo "  - description: $description"
    
    # Validate configuration
    if [ "$show_title" = "true" ] && [ -n "$title" ]; then
      echo "✅ Title configuration valid"
    else
      echo "⚠️  Title not configured or missing"
    fi
    
    if [ "$show_desc" = "true" ] && [ -n "$description" ]; then
      echo "✅ Description configuration valid"
    else
      echo "⚠️  Description not configured or missing"
    fi
    
    # Check section configuration
    case "$title_section" in
      "left"|"center"|"right")
        echo "✅ titleSection is valid: $title_section"
        ;;
      *)
        echo "❌ Invalid titleSection: $title_section"
        ;;
    esac
    
    case "$desc_section" in
      "left"|"center"|"right")
        echo "✅ descriptionSection is valid: $desc_section"
        ;;
      *)
        echo "❌ Invalid descriptionSection: $desc_section"
        ;;
    esac
  else
    echo "⚠️  jq not installed, skipping JSON validation"
    echo "   Install jq for better validation: sudo apt-get install jq"
  fi
  
  echo "✅ Test case structure valid"
  echo ""
done

echo "=========================================="
echo "Test Summary"
echo "=========================================="
echo "All test cases checked."
echo ""
echo "To test in the application:"
echo "1. Update .env.local with:"
for test_case in "${TEST_CASES[@]}"; do
  echo "   VITE_DASHBOARD_URL=/test-header/$test_case/manifest.json"
done
echo ""
echo "2. Start the development server:"
echo "   npm run dev"
echo ""
echo "3. Check the browser to verify title and description"
echo "   appear in the correct sections"
