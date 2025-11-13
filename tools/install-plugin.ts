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
 * Get plugin category from plugin-list.ts
 */
function getPluginCategory(pluginPath: string): string {
  const pluginListPath = path.join(pluginPath, 'plugin-list.ts');
  if (!fs.existsSync(pluginListPath)) {
    // Try to infer from path
    if (pluginPath.includes('presentation')) return 'presentation';
    if (pluginPath.includes('data-source')) return 'data-source';
    if (pluginPath.includes('utility')) return 'utility';
    return 'visualization';
  }

  // Read plugin-list.ts to get category
  const content = fs.readFileSync(pluginListPath, 'utf-8');
  const categoryMatch = content.match(/category:\s*['"]([^'"]+)['"]/);
  if (categoryMatch) {
    return categoryMatch[1];
  }

  return 'visualization';
}

/**
 * Get plugin ID from plugin-list.ts
 */
function getPluginId(pluginPath: string): string {
  const pluginListPath = path.join(pluginPath, 'plugin-list.ts');
  if (!fs.existsSync(pluginListPath)) {
    return path.basename(pluginPath);
  }

  const content = fs.readFileSync(pluginListPath, 'utf-8');
  const idMatch = content.match(/id:\s*['"]([^'"]+)['"]/);
  if (idMatch) {
    return idMatch[1];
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
 * Register plugin in index.ts
 */
function registerPlugin(productionPath: string, pluginId: string, category: string, directoryName: string): void {
  const indexPath = path.join(productionPath, 'src', 'plugins', 'index.ts');
  
  if (!fs.existsSync(indexPath)) {
    console.warn(`⚠️  plugins/index.ts not found, skipping registration`);
    console.warn(`   You'll need to manually register the plugin`);
    return;
  }

  let content = fs.readFileSync(indexPath, 'utf-8');

  // Check if already registered (check by plugin ID, not directory name)
  const importPattern = new RegExp(`import.*${pluginId.replace(/-/g, '')}.*from`, 'i');
  if (importPattern.test(content)) {
    console.log(`ℹ️  Plugin already registered in index.ts`);
    return;
  }

  // Determine import path based on category
  // Use directoryName for import path (has -plugin suffix), but pluginId for variable names
  let importPath: string;
  let importName: string;
  
  if (category === 'presentation') {
    importPath = `./presentation/${directoryName}/plugin-list`;
    importName = `${pluginId.replace(/-/g, '')}PluginList`;
  } else if (category === 'data-source') {
    importPath = `./data-source/${directoryName}/plugin-list`;
    importName = `${pluginId.replace(/-/g, '')}PluginList`;
  } else {
    importPath = `./${category}/${directoryName}/plugin-list`;
    importName = `${pluginId.replace(/-/g, '')}PluginList`;
  }

  // Add import statement
  const importStatement = `import ${importName} from '${importPath}';`;
  
  // Find the last import statement
  const importLines = content.split('\n');
  let lastImportIndex = -1;
  for (let i = importLines.length - 1; i >= 0; i--) {
    if (importLines[i].trim().startsWith('import ')) {
      lastImportIndex = i;
      break;
    }
  }

  if (lastImportIndex >= 0) {
    importLines.splice(lastImportIndex + 1, 0, importStatement);
  } else {
    // No imports found, add at the beginning
    importLines.unshift(importStatement);
  }

  // Add to pluginLists array
  const pluginListsMatch = content.match(/export const pluginLists = \[([\s\S]*?)\];/);
  if (pluginListsMatch) {
    const listsContent = pluginListsMatch[1];
    const newEntry = `  ${importName}.pluginList,`;
    
    if (!listsContent.includes(newEntry.trim())) {
      content = content.replace(
        /export const pluginLists = \[([\s\S]*?)\];/,
        `export const pluginLists = [$1  ${importName}.pluginList,\n];`
      );
    }
  }

  // Add to pluginClasses object
  const pluginClassesMatch = content.match(/export const pluginClasses = \{([\s\S]*?)\};/);
  if (pluginClassesMatch) {
    const classesContent = pluginClassesMatch[1];
    const newEntry = `  '${pluginId}': ${importName}.pluginClass,`;
    
    if (!classesContent.includes(newEntry.trim())) {
      content = content.replace(
        /export const pluginClasses = \{([\s\S]*?)\};/,
        `export const pluginClasses = {$1  '${pluginId}': ${importName}.pluginClass,\n};`
      );
    }
  } else {
    // pluginClasses doesn't exist, add it
    const beforeExport = content.lastIndexOf('export default');
    if (beforeExport >= 0) {
      content = content.slice(0, beforeExport) + 
        `export const pluginClasses = {\n  '${pluginId}': ${importName}.pluginClass,\n};\n\n` +
        content.slice(beforeExport);
    }
  }

  // Write back
  fs.writeFileSync(indexPath, content);
  console.log(`✓ Registered plugin in src/plugins/index.ts`);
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

