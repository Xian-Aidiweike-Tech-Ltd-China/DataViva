#!/usr/bin/env python3
"""
Dashboard Structure Optimizer

Optimizes dashboard JSON by removing fields that match schema defaults.
This reduces file size while maintaining full functionality.
"""

import json
import sys
import argparse
from pathlib import Path


# Schema defaults (from dashboard-schema.json)
SCHEMA_DEFAULTS = {
    # Navigation defaults
    'navigation.persistState': False,
    'navigation.animation.type': 'slide',
    'navigation.animation.duration': 300,
    
    # Layout defaults
    'layout.grid.columns': 12,
    'layout.grid.gap': '8px',
    'layout.grid.showGrid': False,
    
    # Header defaults
    'header.showTitle': True,
    'header.showDescription': False,
    
    # Error handling defaults
    'errorHandling.onPluginError': 'fallback',
    'errorHandling.retryAttempts': 3,
    
    # Page defaults
    'pages[].hidden': False,
}

# Common data source patterns (not in schema but commonly default)
DATA_SOURCE_PATTERNS = {
    'cache.enabled': False,
    'scope': 'global',
}


def get_nested_value(obj, path):
    """Get value from nested object using dot notation path."""
    keys = path.split('.')
    current = obj
    for key in keys:
        if isinstance(current, dict):
            current = current.get(key)
        elif isinstance(current, list) and key.endswith('[]'):
            # Handle array items
            return [get_nested_value(item, key[:-2]) for item in current]
        else:
            return None
        if current is None:
            return None
    return current


def set_nested_value(obj, path, value):
    """Set value in nested object using dot notation path."""
    keys = path.split('.')
    current = obj
    for key in keys[:-1]:
        if key not in current:
            current[key] = {}
        current = current[key]
    current[keys[-1]] = value


def remove_defaults_recursive(obj, path="", removed=None, in_data_source=False):
    """
    Recursively remove fields that match default values.
    
    Args:
        obj: The object to process
        path: Current path in dot notation
        removed: List to track removed fields
        in_data_source: Whether we're inside a data source
    """
    import copy
    
    if removed is None:
        removed = []
    
    if isinstance(obj, dict):
        obj = copy.deepcopy(obj)
        keys_to_remove = []
        
        for key, value in obj.items():
            current_path = f"{path}.{key}" if path else key
            
            # Check if we're in a data source
            is_in_ds = in_data_source or 'dataSources' in path or key == 'dataSources'
            
            # Check data source specific patterns
            if is_in_ds:
                # Remove redundant 'id' if it matches the parent key
                if key == 'id':
                    parent_key = path.split('.')[-1] if '.' in path else ''
                    if value == parent_key:
                        keys_to_remove.append(key)
                        removed.append(current_path)
                        continue
                
                # Remove 'scope: global'
                if key == 'scope' and value == 'global':
                    keys_to_remove.append(key)
                    removed.append(current_path)
                    continue
                
                # Remove 'cache: { enabled: false }'
                if key == 'cache' and isinstance(value, dict):
                    if value.get('enabled') == False:
                        keys_to_remove.append(key)
                        removed.append(current_path)
                        continue
            
            # Check schema defaults
            if current_path in SCHEMA_DEFAULTS:
                if value == SCHEMA_DEFAULTS[current_path]:
                    keys_to_remove.append(key)
                    removed.append(current_path)
                    continue
            
            # Recursively process nested objects
            if key not in keys_to_remove:
                new_value, sub_removed = remove_defaults_recursive(
                    value, 
                    current_path, 
                    [],
                    is_in_ds
                )
                obj[key] = new_value
                removed.extend(sub_removed)
        
        # Remove marked keys
        for key in keys_to_remove:
            del obj[key]
        
        return obj, removed
    
    elif isinstance(obj, list):
        result = []
        for i, item in enumerate(obj):
            new_item, sub_removed = remove_defaults_recursive(
                item, 
                f"{path}[{i}]", 
                [],
                in_data_source
            )
            result.append(new_item)
            removed.extend(sub_removed)
        return result, removed
    
    else:
        return obj, removed


def optimize_structure(input_path: str, output_path: str = None, minify: bool = False):
    """
    Optimize dashboard JSON structure by removing default values.
    
    Args:
        input_path: Path to input JSON file
        output_path: Path to output file
        minify: Whether to minify the output
    """
    input_file = Path(input_path)
    if not input_file.exists():
        print(f"Error: File not found: {input_path}", file=sys.stderr)
        return 1
    
    # Load JSON
    with open(input_file, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    original_size = len(json.dumps(data, indent=2, ensure_ascii=False))
    
    # Remove defaults
    optimized, removed = remove_defaults_recursive(data)
    
    # Determine output path
    if output_path is None:
        suffix = '.min.json' if minify else '.structured.json'
        output_path = str(input_file.parent / f"{input_file.stem}{suffix}")
    
    # Save optimized JSON
    indent = None if minify else 2
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(optimized, f, indent=indent, ensure_ascii=False)
    
    optimized_size = len(json.dumps(optimized, indent=indent, ensure_ascii=False))
    reduction = original_size - optimized_size
    reduction_pct = 100 * reduction / original_size if original_size > 0 else 0
    
    print(f"✅ Structure optimization complete!")
    print(f"   Removed {len(set(removed))} default value fields")
    print(f"   Original size: {original_size:,} bytes ({original_size/1024:.1f} KB)")
    print(f"   Optimized size: {optimized_size:,} bytes ({optimized_size/1024:.1f} KB)")
    print(f"   Reduction: {reduction:,} bytes ({reduction/1024:.1f} KB, {reduction_pct:.1f}%)")
    print(f"   Output: {output_path}")
    
    if removed:
        print(f"\n   Removed fields (sample):")
        for field in sorted(set(removed))[:10]:
            print(f"     - {field}")
        if len(set(removed)) > 10:
            print(f"     ... and {len(set(removed)) - 10} more")
    
    return 0


def main():
    parser = argparse.ArgumentParser(
        description='Optimize dashboard JSON structure by removing schema defaults',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Optimize structure (keep formatting)
  python optimize-structure.py demo-dashboard.json
  
  # Optimize and minify
  python optimize-structure.py demo-dashboard.json --minify
  
  # Specify output file
  python optimize-structure.py demo-dashboard.json -o optimized.json
        """
    )
    
    parser.add_argument('input', help='Input JSON file path')
    parser.add_argument('-o', '--output', help='Output file path')
    parser.add_argument('--minify', action='store_true', 
                       help='Minify JSON output (remove whitespace)')
    
    args = parser.parse_args()
    
    return optimize_structure(
        args.input,
        args.output,
        minify=args.minify
    )


if __name__ == '__main__':
    sys.exit(main())

