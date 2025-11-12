#!/usr/bin/env python3
"""
Dashboard JSON Optimizer

Optimizes dashboard JSON files by:
1. Removing redundant fields (id matching key, common scope values)
2. Minifying JSON structure
3. Extracting common configurations
4. Removing verbose descriptions (optional)
"""

import json
import sys
import argparse
from pathlib import Path


def optimize_dashboard(input_path: str, output_path: str = None, 
                      minify: bool = True, remove_redundant: bool = True,
                      remove_descriptions: bool = False):
    """
    Optimize a dashboard JSON file.
    
    Args:
        input_path: Path to input JSON file
        output_path: Path to output file (default: input_path with .optimized.json)
        minify: Whether to minify JSON (remove whitespace)
        remove_redundant: Whether to remove redundant fields
        remove_descriptions: Whether to remove description fields
    """
    input_file = Path(input_path)
    if not input_file.exists():
        print(f"Error: File not found: {input_path}", file=sys.stderr)
        return 1
    
    # Load JSON
    with open(input_file, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    original_size = len(json.dumps(data, indent=2, ensure_ascii=False))
    
    # Apply optimizations
    if remove_redundant:
        data = remove_redundant_fields(data)
    
    if remove_descriptions:
        data = remove_description_fields(data)
    
    # Determine output path
    if output_path is None:
        output_path = str(input_file.parent / f"{input_file.stem}.optimized{input_file.suffix}")
    
    # Save optimized JSON
    indent = None if minify else 2
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=indent, ensure_ascii=False)
    
    optimized_size = len(json.dumps(data, indent=indent, ensure_ascii=False))
    reduction = original_size - optimized_size
    reduction_pct = 100 * reduction / original_size if original_size > 0 else 0
    
    print(f"✅ Optimization complete!")
    print(f"   Original size: {original_size:,} bytes ({original_size/1024:.1f} KB)")
    print(f"   Optimized size: {optimized_size:,} bytes ({optimized_size/1024:.1f} KB)")
    print(f"   Reduction: {reduction:,} bytes ({reduction/1024:.1f} KB, {reduction_pct:.1f}%)")
    print(f"   Output: {output_path}")
    
    return 0


def remove_redundant_fields(data: dict) -> dict:
    """Remove redundant fields from data sources."""
    if 'dataSources' not in data:
        return data
    
    data = json.loads(json.dumps(data))  # Deep copy
    
    for ds_id, ds in data['dataSources'].items():
        # Remove 'id' if it matches the key
        if 'id' in ds and ds['id'] == ds_id:
            del ds['id']
        
        # Remove 'scope' if it's the default 'global'
        if 'scope' in ds and ds['scope'] == 'global':
            del ds['scope']
        
        # Remove cache if it's the default disabled
        if 'cache' in ds and ds.get('cache', {}).get('enabled') == False:
            del ds['cache']
    
    return data


def remove_description_fields(data: dict) -> dict:
    """Remove all description fields from the JSON."""
    if isinstance(data, dict):
        return {k: remove_description_fields(v) for k, v in data.items() if k != 'description'}
    elif isinstance(data, list):
        return [remove_description_fields(item) for item in data]
    else:
        return data


def main():
    parser = argparse.ArgumentParser(
        description='Optimize dashboard JSON files',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Optimize and minify
  python optimize-dashboard.py demo-dashboard.json
  
  # Optimize without minifying (keep formatting)
  python optimize-dashboard.py demo-dashboard.json --no-minify
  
  # Optimize and remove descriptions
  python optimize-dashboard.py demo-dashboard.json --remove-descriptions
  
  # Specify output file
  python optimize-dashboard.py demo-dashboard.json -o optimized.json
        """
    )
    
    parser.add_argument('input', help='Input JSON file path')
    parser.add_argument('-o', '--output', help='Output file path (default: input.optimized.json)')
    parser.add_argument('--no-minify', action='store_true', 
                       help='Keep JSON formatting (do not minify)')
    parser.add_argument('--no-redundant', action='store_true',
                       help='Do not remove redundant fields')
    parser.add_argument('--remove-descriptions', action='store_true',
                       help='Remove description fields (reduces file size but loses documentation)')
    
    args = parser.parse_args()
    
    return optimize_dashboard(
        args.input,
        args.output,
        minify=not args.no_minify,
        remove_redundant=not args.no_redundant,
        remove_descriptions=args.remove_descriptions
    )


if __name__ == '__main__':
    sys.exit(main())

