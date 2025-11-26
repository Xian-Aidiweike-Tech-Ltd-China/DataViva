#!/usr/bin/env tsx
/**
 * Plugin Installation Tool
 * 
 * Installs a built plugin into a production system.
 * 
 * Usage:
 *   yarn install:plugin [plugin-id] [production-path]
 */

import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

/**
 * Find plugin in dist directory
 */
function findBuiltPlugin(pluginId: string): string | null {
  const distPath = path.join(process.cwd(), 'dist', 'plugins', pluginId);
  if (fs.existsSync(distPath)) {
    return distPath;
  }
  return null;
}

/**
 * Get plugin category from metadata.ts or plugin-list.ts
 */
function getPluginCategory(pluginPath: string): string {
  // Try metadata.ts first (single source of truth)
  const metadataPath = path.join(pluginPath, 'src', 'metadata.ts');
  if (fs.existsSync(metadataPath)) {
    const content = fs.readFileSync(metadataPath, 'utf-8');
    const categoryMatch = content.match(/category:\s*['"]([^'"]+)['"]/);
    if (categoryMatch) {
      return categoryMatch[1];
    }
  }

  // Fallback to plugin-list.ts
  const pluginListPath = path.join(pluginPath, 'plugin-list.ts');
  if (fs.existsSync(pluginListPath)) {
    const content = fs.readFileSync(pluginListPath, 'utf-8');
    const categoryMatch = content.match(/category:\s*['"]([^'"]+)['"]/);
    if (categoryMatch) {
      return categoryMatch[1];
    }
  }

  // Try to infer from path
  if (pluginPath.includes('presentation')) return 'presentation';
  if (pluginPath.includes('data-source')) return 'data-source';
  if (pluginPath.includes('utility')) return 'utility';
  return 'presentation';
}

/**
 * Get plugin ID from metadata.ts or plugin-list.ts
 */
function getPluginId(pluginPath: string): string {
  // Try metadata.ts first (single source of truth)
  const metadataPath = path.join(pluginPath, 'src', 'metadata.ts');
  if (fs.existsSync(metadataPath)) {
    const content = fs.readFileSync(metadataPath, 'utf-8');
    const idMatch = content.match(/id:\s*['"]([^'"]+)['"]/);
    if (idMatch) {
      return idMatch[1];
    }
  }

  // Fallback to plugin-list.ts
  const pluginListPath = path.join(pluginPath, 'plugin-list.ts');
  if (fs.existsSync(pluginListPath)) {
    const content = fs.readFileSync(pluginListPath, 'utf-8');
    const idMatch = content.match(/id:\s*['"]([^'"]+)['"]/);
    if (idMatch) {
      return idMatch[1];
    }
  }

  return path.basename(pluginPath);
}

/**
 * Get directory name for plugin installation
 * Priority: manifest.json directoryName > package.json name > path basename
 */
function getDirectoryName(pluginPath: string): string {
  // Try manifest.json first
  const manifestPath = path.join(pluginPath, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      if (manifest.directoryName) {
        return manifest.directoryName;
      }
    } catch (err) {
      // Continue to next option
    }
  }

  // Try package.json name
  const packageJsonPath = path.join(pluginPath, 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    try {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
      if (packageJson.name) {
        return packageJson.name;
      }
    } catch (err) {
      // Continue to next option
    }
  }

  // Fall back to path basename
  return path.basename(pluginPath);
}

/**
 * Copy directory recursively
 */
function copyDirectory(src: string, dest: string): void {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    // Skip node_modules and dist if they exist
    if (entry.name === 'node_modules' || entry.name === '.git') {
      continue;
    }

    if (entry.isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * Verify plugin registration (auto-discovery)
 * 
 * Plugins are now automatically discovered via Vite's import.meta.glob in src/plugins/index.ts.
 * No manual registration is needed - just ensure the plugin has a plugin-list.ts file.
 * 
 * Also validates that plugins use the new metadata.ts structure.
 */
function registerPlugin(productionPath: string, pluginId: string, category: string, directoryName: string): void {
  const pluginPath = path.join(
    productionPath,
    'src',
    'plugins',
    category,
    directoryName
  );
  
  const pluginListPath = path.join(pluginPath, 'plugin-list.ts');
  const metadataPath = path.join(pluginPath, 'src', 'metadata.ts');
  
  // Check for metadata.ts (new structure)
  if (fs.existsSync(metadataPath)) {
    const metadataContent = fs.readFileSync(metadataPath, 'utf-8');
    const hasPLUGIN_METADATA = /export\s+(const|let)\s+PLUGIN_METADATA/.test(metadataContent);
    
    if (hasPLUGIN_METADATA) {
      console.log(`✓ Plugin uses metadata.ts (single source of truth)`);
    } else {
      console.warn(`⚠️  metadata.ts found but missing PLUGIN_METADATA export`);
    }
  } else {
    console.warn(`⚠️  metadata.ts not found - plugin should use new metadata structure`);
    console.warn(`   See: docs/plugin-development/PLUGIN_METADATA.md`);
  }
  
  if (!fs.existsSync(pluginListPath)) {
    console.warn(`⚠️  plugin-list.ts not found at: ${pluginListPath}`);
    console.warn(`   Plugins are auto-discovered - ensure your plugin has a plugin-list.ts file`);
    return;
  }

  // Verify plugin-list.ts has the correct structure
  const content = fs.readFileSync(pluginListPath, 'utf-8');
  const hasPluginList = /export\s+(const|let)\s+pluginList/.test(content);
  const hasPluginClass = /export\s+(const|let)\s+pluginClass/.test(content);
  const hasDefaultExport = /export\s+default/.test(content);
  
  // Check if plugin-list.ts uses metadata.ts
  const usesMetadata = /from\s+['"]\.\/src\/metadata['"]/.test(content) || 
                       /PLUGIN_METADATA/.test(content);

  if (!hasPluginList || !hasPluginClass || !hasDefaultExport) {
    console.warn(`⚠️  plugin-list.ts may be missing required exports:`);
    if (!hasPluginList) console.warn(`   - Missing: export const pluginList`);
    if (!hasPluginClass) console.warn(`   - Missing: export const pluginClass`);
    if (!hasDefaultExport) console.warn(`   - Missing: export default { pluginList, pluginClass }`);
    console.warn(`   Plugin will not be auto-discovered without these exports`);
    return;
  }
  
  if (usesMetadata) {
    console.log(`✓ plugin-list.ts uses metadata.ts (recommended structure)`);
  } else {
    console.warn(`⚠️  plugin-list.ts doesn't use metadata.ts - consider migrating to new structure`);
  }

  console.log(`✓ Plugin will be auto-discovered from plugin-list.ts`);
  console.log(`  No manual registration needed - plugins are automatically discovered!`);
}

/**
 * Install plugin
 */
function installPlugin(pluginId: string, productionPath: string): void {
  console.log(`📦 Installing plugin: ${pluginId}`);
  console.log(`   Production path: ${productionPath}`);

  // Find built plugin
  const builtPluginPath = findBuiltPlugin(pluginId);
  if (!builtPluginPath) {
    console.error(`❌ Built plugin not found: ${pluginId}`);
    console.error(`   Expected at: dist/plugins/${pluginId}`);
    console.error(`   Please build the plugin first: yarn build:plugin ${pluginId}`);
    process.exit(1);
  }

  // Verify production path
  if (!fs.existsSync(productionPath)) {
    console.error(`❌ Production path does not exist: ${productionPath}`);
    process.exit(1);
  }

  const productionPluginsPath = path.join(productionPath, 'src', 'plugins');
  if (!fs.existsSync(productionPluginsPath)) {
    console.error(`❌ Production plugins directory not found: ${productionPluginsPath}`);
    process.exit(1);
  }

  // Get plugin category
  const category = getPluginCategory(builtPluginPath);
  const actualPluginId = getPluginId(builtPluginPath);
  // Get directory name from manifest.json, package.json, or path
  // Directory names still use -plugin suffix, but plugin IDs don't
  const directoryName = getDirectoryName(builtPluginPath);

  // Determine destination - use directory name to match source structure
  let destPath: string;
  if (category === 'presentation') {
    destPath = path.join(productionPluginsPath, 'presentation', directoryName);
  } else if (category === 'data-source') {
    destPath = path.join(productionPluginsPath, 'data-source', directoryName);
  } else {
    destPath = path.join(productionPluginsPath, category, directoryName);
  }

  // Create destination directory
  if (!fs.existsSync(destPath)) {
    fs.mkdirSync(destPath, { recursive: true });
  }

  // Copy plugin files
  console.log(`📋 Copying plugin files...`);
  copyDirectory(builtPluginPath, destPath);
  console.log(`   ✓ Copied to: ${destPath}`);

  // Register plugin
  console.log(`📝 Registering plugin...`);
  registerPlugin(productionPath, actualPluginId, category, directoryName);

  // Check if auto-rebuild is requested
  const autoRebuild = process.argv.includes('--rebuild') || process.argv.includes('--auto-rebuild');
  
  if (autoRebuild) {
    console.log(`\n🔨 Auto-rebuilding production...`);
    try {
      execSync('yarn build', {
        cwd: productionPath,
        stdio: 'inherit',
      });
      console.log(`✅ Production rebuild complete!`);
      console.log(`\n📌 Next step: Restart production server (if needed)`);
    } catch (error) {
      console.error(`❌ Rebuild failed. Please run manually: yarn build`);
      console.log(`\n📌 Next steps:`);
      console.log(`   1. Fix any build errors`);
      console.log(`   2. Rebuild production: cd ${productionPath} && yarn build`);
      console.log(`   3. Restart production server (if needed)`);
    }
  } else {
    console.log(`✅ Plugin installed successfully!`);
    console.log(`\n📌 Next steps:`);
    console.log(`   1. Rebuild production: cd ${productionPath} && yarn build`);
    console.log(`   2. Restart production server (if needed)`);
    console.log(`   3. Verify plugin in dashboard`);
    console.log(`\n💡 Tip: Use --rebuild flag to auto-rebuild after installation`);
    console.log(`   Example: yarn install:plugin [plugin-id] [path] --rebuild`);
  }
}

/**
 * Main function
 */
function main(): void {
  const args = process.argv.slice(2);

  if (args.length < 2) {
    console.error('❌ Usage: yarn install:plugin [plugin-id] [production-path] [--rebuild]');
    console.error('');
    console.error('Options:');
    console.error('  --rebuild, --auto-rebuild  Automatically rebuild after installation');
    console.error('');
    console.error('Examples:');
    console.error('  yarn install:plugin echarts /var/www/dashboard');
    console.error('  yarn install:plugin echarts /var/www/dashboard --rebuild');
    process.exit(1);
  }

  const pluginId = args[0];
  const productionPath = path.resolve(args[1]);

  installPlugin(pluginId, productionPath);
}

main();

