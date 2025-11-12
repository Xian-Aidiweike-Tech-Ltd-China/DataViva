#!/usr/bin/env python3
"""
Split dashboard JSON file into multiple files
"""

import json
import sys
import os
from pathlib import Path

def split_dashboard(input_file: str, output_dir: str):
    """Split a dashboard JSON file into multiple files"""
    
    # Read the dashboard file
    with open(input_file, 'r', encoding='utf-8') as f:
        dashboard = json.load(f)
    
    # Create output directory
    output_path = Path(output_dir)
    output_path.mkdir(parents=True, exist_ok=True)
    pages_dir = output_path / 'pages'
    pages_dir.mkdir(exist_ok=True)
    
    # Extract metadata
    if 'metadata' in dashboard:
        with open(output_path / 'metadata.json', 'w', encoding='utf-8') as f:
            json.dump(dashboard['metadata'], f, indent=2, ensure_ascii=False)
        print(f"✓ Created metadata.json")
    
    # Extract dataSources
    if 'dataSources' in dashboard:
        with open(output_path / 'dataSources.json', 'w', encoding='utf-8') as f:
            json.dump(dashboard['dataSources'], f, indent=2, ensure_ascii=False)
        print(f"✓ Created dataSources.json")
    
    # Extract theme
    if 'theme' in dashboard:
        with open(output_path / 'theme.json', 'w', encoding='utf-8') as f:
            json.dump(dashboard['theme'], f, indent=2, ensure_ascii=False)
        print(f"✓ Created theme.json")
    
    # Extract navigation
    if 'navigation' in dashboard:
        with open(output_path / 'navigation.json', 'w', encoding='utf-8') as f:
            json.dump(dashboard['navigation'], f, indent=2, ensure_ascii=False)
        print(f"✓ Created navigation.json")
    
    # Extract globalBackground
    if 'globalBackground' in dashboard:
        with open(output_path / 'globalBackground.json', 'w', encoding='utf-8') as f:
            json.dump(dashboard['globalBackground'], f, indent=2, ensure_ascii=False)
        print(f"✓ Created globalBackground.json")
    
    # Extract globalLayout (if exists)
    if 'globalLayout' in dashboard:
        with open(output_path / 'globalLayout.json', 'w', encoding='utf-8') as f:
            json.dump(dashboard['globalLayout'], f, indent=2, ensure_ascii=False)
        print(f"✓ Created globalLayout.json")
    
    # Extract header
    if 'header' in dashboard:
        with open(output_path / 'header.json', 'w', encoding='utf-8') as f:
            json.dump(dashboard['header'], f, indent=2, ensure_ascii=False)
        print(f"✓ Created header.json")
    
    # Extract layout
    if 'layout' in dashboard:
        with open(output_path / 'layout.json', 'w', encoding='utf-8') as f:
            json.dump(dashboard['layout'], f, indent=2, ensure_ascii=False)
        print(f"✓ Created layout.json")
    
    # Extract errorHandling
    if 'errorHandling' in dashboard:
        with open(output_path / 'errorHandling.json', 'w', encoding='utf-8') as f:
            json.dump(dashboard['errorHandling'], f, indent=2, ensure_ascii=False)
        print(f"✓ Created errorHandling.json")
    
    # Extract pages
    page_files = []
    if 'pages' in dashboard:
        for page in dashboard['pages']:
            page_id = page.get('id', 'unknown')
            page_file = f'pages/{page_id}.json'
            with open(output_path / page_file, 'w', encoding='utf-8') as f:
                json.dump(page, f, indent=2, ensure_ascii=False)
            page_files.append(page_file)
            print(f"✓ Created {page_file}")
    
    # Create manifest
    manifest = {
        "$schema": "../dashboard-schema.json",
        "version": dashboard.get('version', '2.0.0'),
        "mode": "split",
        "files": {}
    }
    
    if 'metadata' in dashboard:
        manifest['files']['metadata'] = 'metadata.json'
    if 'dataSources' in dashboard:
        manifest['files']['dataSources'] = 'dataSources.json'
    if 'theme' in dashboard:
        manifest['files']['theme'] = 'theme.json'
    if 'navigation' in dashboard:
        manifest['files']['navigation'] = 'navigation.json'
    if 'globalBackground' in dashboard:
        manifest['files']['globalBackground'] = 'globalBackground.json'
    if 'globalLayout' in dashboard:
        manifest['files']['globalLayout'] = 'globalLayout.json'
    if 'header' in dashboard:
        manifest['files']['header'] = 'header.json'
    if 'layout' in dashboard:
        manifest['files']['layout'] = 'layout.json'
    if 'errorHandling' in dashboard:
        manifest['files']['errorHandling'] = 'errorHandling.json'
    if page_files:
        manifest['files']['pages'] = page_files
    
    with open(output_path / 'manifest.json', 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
    
    print(f"\n✓ Created manifest.json")
    print(f"\n✅ Dashboard split successfully!")
    print(f"📁 Output directory: {output_dir}")
    print(f"📄 Manifest file: {output_dir}/manifest.json")

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print("Usage: python3 split-dashboard.py <input-file> [output-dir]")
        print("Example: python3 split-dashboard.py public/demo-dashboard.json public/demo-dashboard-split")
        sys.exit(1)
    
    input_file = sys.argv[1]
    output_dir = sys.argv[2] if len(sys.argv) > 2 else 'public/demo-dashboard-split'
    
    if not os.path.exists(input_file):
        print(f"❌ Error: Input file not found: {input_file}")
        sys.exit(1)
    
    split_dashboard(input_file, output_dir)

