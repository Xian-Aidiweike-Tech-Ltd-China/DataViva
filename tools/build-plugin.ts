#!/usr/bin/env tsx
/**
 * Plugin Build Tool
 * 
 * Builds a plugin for production distribution.
 * Supports building single plugins or all plugins at once.
 * Can create archives (tar.gz or zip) for distribution.
 * 
 * Usage:
 *   yarn build:plugin [plugin-id]
 *   yarn build:plugin [plugin-id] --standalone
 *   yarn build:plugin [plugin-id] --archive
 *   yarn build:plugin [plugin-id] --zip
 *   yarn build:plugin --all
 *   yarn build:plugin --all --archive
 */

import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

interface BuildOptions {
  pluginId?: string;
  standalone?: boolean;
  all?: boolean;
  outputDir?: string;
  skipTypeCheck?: boolean;
  compile?: boolean;
  archive?: boolean;
  archiveFormat?: 'tar' | 'zip';
}

/**
 * Find plugin directory
 */
function findPluginDirectory(pluginId: string): string | null {
  const possiblePaths = [
    path.join(process.cwd(), 'src', 'plugins', 'presentation', pluginId),
    path.join(process.cwd(), 'src', 'plugins', 'data-source', pluginId),
    path.join(process.cwd(), 'src', 'plugins', 'utility', pluginId),
    path.join(process.cwd(), 'src', 'plugins', pluginId),
  ];

  for (const pluginPath of possiblePaths) {
    if (fs.existsSync(pluginPath) && fs.existsSync(path.join(pluginPath, 'plugin-list.ts'))) {
      return pluginPath;
    }
  }

  return null;
}

/**
 * Get plugin category from path
 */
function getPluginCategory(pluginPath: string): string {
  if (pluginPath.includes('presentation')) return 'presentation';
  if (pluginPath.includes('data-source')) return 'data-source';
  if (pluginPath.includes('utility')) return 'utility';
  return 'visualization';
}

/**
 * Build a single plugin
 * 
 * By default, this packages the plugin source files without compilation.
 * Use --compile flag to enable TypeScript compilation.
 */
function buildPlugin(pluginId: string, options: BuildOptions): void {
  console.log(`🔨 Packaging plugin: ${pluginId}`);

  const pluginPath = findPluginDirectory(pluginId);
  if (!pluginPath) {
    console.error(`❌ Plugin not found: ${pluginId}`);
    console.error(`   Searched in:`);
    console.error(`   - src/plugins/presentation/${pluginId}`);
    console.error(`   - src/plugins/data-source/${pluginId}`);
    console.error(`   - src/plugins/utility/${pluginId}`);
    console.error(`   - src/plugins/${pluginId}`);
    process.exit(1);
  }

  const category = getPluginCategory(pluginPath);
  const pluginPackageJson = path.join(pluginPath, 'package.json');

  // Only compile if explicitly requested (default is to skip compilation for packaging)
  if (options.compile && fs.existsSync(pluginPackageJson)) {
    const packageJson = JSON.parse(fs.readFileSync(pluginPackageJson, 'utf-8'));
    
    if (packageJson.scripts && packageJson.scripts.build) {
      console.log(`📦 Running plugin build script...`);
      try {
        // Use skipLibCheck to avoid checking all dependencies
        const buildCmd = options.skipTypeCheck 
          ? 'tsc --skipLibCheck' 
          : 'npm run build';
        
        execSync(buildCmd, {
          cwd: pluginPath,
          stdio: 'inherit',
        });
      } catch (error) {
        console.warn(`⚠️  Plugin compilation had errors, but continuing with packaging...`);
        // Don't exit - continue with file copying for packaging
      }
    }
  } else {
    console.log(`ℹ️  Skipping TypeScript compilation (use --compile to enable)`);
  }

  // Create output directory
  const outputDir = options.outputDir || path.join(process.cwd(), 'dist', 'plugins', pluginId);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Copy plugin files
  console.log(`📋 Copying plugin files...`);
  copyPluginFiles(pluginPath, outputDir, pluginId);

  // Generate manifest if standalone
  if (options.standalone) {
    console.log(`📝 Generating standalone manifest...`);
    generateStandaloneManifest(pluginPath, outputDir, pluginId, category);
  }

  // Read manifest to get version info
  const manifestPath = path.join(outputDir, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      console.log(`✅ Plugin built successfully: ${outputDir}`);
      console.log(`   Version: ${manifest.version || 'unknown'}`);
      console.log(`   Category: ${manifest.category || category}`);
    } catch (err) {
      console.log(`✅ Plugin built successfully: ${outputDir}`);
    }
  } else {
    console.log(`✅ Plugin built successfully: ${outputDir}`);
  }
  
  // Create archive if requested
  if (options.archive) {
    createPluginArchive(pluginId, options.archiveFormat || 'tar');
  }
}

/**
 * Create archive for a single plugin
 */
function createPluginArchive(pluginId: string, format: 'tar' | 'zip'): void {
  const pluginDir = path.join(process.cwd(), 'dist', 'plugins', pluginId);
  const archiveName = `${pluginId}.${format === 'tar' ? 'tar.gz' : 'zip'}`;
  const archivePath = path.join(process.cwd(), 'dist', 'plugins', archiveName);
  
  console.log(`📦 Creating archive: ${archiveName}...`);
  
  try {
    if (format === 'tar') {
      execSync(`tar -czf "${archivePath}" -C "${path.dirname(pluginDir)}" "${path.basename(pluginDir)}"`, {
        stdio: 'inherit',
      });
    } else {
      execSync(`cd "${path.dirname(pluginDir)}" && zip -r "${archivePath}" "${path.basename(pluginDir)}"`, {
        stdio: 'inherit',
      });
    }
    console.log(`   ✓ Created: ${archivePath}`);
  } catch (error) {
    console.error(`❌ Failed to create archive: ${error}`);
  }
}

/**
 * Create archive for all plugins
 */
function createArchive(format: 'tar' | 'zip'): void {
  const pluginsDir = path.join(process.cwd(), 'dist', 'plugins');
  const archiveName = `plugins-all.${format === 'tar' ? 'tar.gz' : 'zip'}`;
  const archivePath = path.join(process.cwd(), 'dist', archiveName);
  
  console.log(`\n📦 Creating archive for all plugins: ${archiveName}...`);
  
  try {
    if (format === 'tar') {
      execSync(`tar -czf "${archivePath}" -C "${path.dirname(pluginsDir)}" "${path.basename(pluginsDir)}"`, {
        stdio: 'inherit',
      });
    } else {
      execSync(`cd "${path.dirname(pluginsDir)}" && zip -r "${archivePath}" "${path.basename(pluginsDir)}"`, {
        stdio: 'inherit',
      });
    }
    console.log(`   ✓ Created: ${archivePath}`);
    console.log(`\n📌 Archive ready for transfer to production!`);
  } catch (error) {
    console.error(`❌ Failed to create archive: ${error}`);
  }
}

/**
 * Copy plugin files to output directory
 */
function copyPluginFiles(pluginPath: string, outputDir: string, pluginId: string): void {
  const filesToCopy = [
    'plugin-list.ts',
    'package.json',
    'manifest.json',
    'README.md',
  ];

  // Copy required files
  for (const file of filesToCopy) {
    const srcPath = path.join(pluginPath, file);
    if (fs.existsSync(srcPath)) {
      const destPath = path.join(outputDir, file);
      fs.copyFileSync(srcPath, destPath);
      console.log(`   ✓ Copied ${file}`);
    }
  }

  // Copy src directory if it exists
  const srcDir = path.join(pluginPath, 'src');
  if (fs.existsSync(srcDir)) {
    const destSrcDir = path.join(outputDir, 'src');
    copyDirectory(srcDir, destSrcDir);
    console.log(`   ✓ Copied src/ directory`);
  }

  // Copy dist directory if it exists (from plugin's own build)
  const distDir = path.join(pluginPath, 'dist');
  if (fs.existsSync(distDir)) {
    const destDistDir = path.join(outputDir, 'dist');
    copyDirectory(distDir, destDistDir);
    console.log(`   ✓ Copied dist/ directory`);
  }

  // Copy assets if they exist
  const assetsDir = path.join(pluginPath, 'assets');
  if (fs.existsSync(assetsDir)) {
    const destAssetsDir = path.join(outputDir, 'assets');
    copyDirectory(assetsDir, destAssetsDir);
    console.log(`   ✓ Copied assets/ directory`);
  }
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

    if (entry.isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * Generate standalone manifest for dynamic loading
 */
function generateStandaloneManifest(
  pluginPath: string,
  outputDir: string,
  pluginId: string,
  category: string
): void {
  const pluginListPath = path.join(pluginPath, 'plugin-list.ts');
  if (!fs.existsSync(pluginListPath)) {
    console.warn(`⚠️  plugin-list.ts not found, skipping manifest generation`);
    return;
  }

  // Read plugin-list.ts to extract metadata
  const pluginListContent = fs.readFileSync(pluginListPath, 'utf-8');
  
  // Try to extract plugin metadata (simplified - in production, you'd use a proper parser)
  const manifest: any = {
    id: pluginId,
    name: pluginId,
    version: '0.1.0',
    category: category,
    entry: `./dist/index.js`,
    platformVersion: '0.1.0',
    description: `Plugin ${pluginId}`,
  };

  // Try to read from existing manifest.json if available
  const existingManifestPath = path.join(pluginPath, 'manifest.json');
  if (fs.existsSync(existingManifestPath)) {
    const existingManifest = JSON.parse(fs.readFileSync(existingManifestPath, 'utf-8'));
    Object.assign(manifest, existingManifest);
  }

  // Ensure directoryName is set (use pluginId parameter which is the directory name)
  if (!manifest.directoryName) {
    manifest.directoryName = pluginId;
  }

  const manifestPath = path.join(outputDir, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`   ✓ Generated manifest.json`);
}

/**
 * Build all plugins
 */
function buildAllPlugins(options: BuildOptions): void {
  console.log(`🔨 Building all plugins...\n`);

  const pluginsDir = path.join(process.cwd(), 'src', 'plugins');
  const categories = ['presentation', 'data-source', 'utility'];

  const pluginsByCategory: Record<string, string[]> = {
    'presentation': [],
    'data-source': [],
    'utility': []
  };

  for (const category of categories) {
    const categoryPath = path.join(pluginsDir, category);
    if (fs.existsSync(categoryPath)) {
      const entries = fs.readdirSync(categoryPath, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) {
          const pluginPath = path.join(categoryPath, entry.name);
          if (fs.existsSync(path.join(pluginPath, 'plugin-list.ts'))) {
            pluginsByCategory[category].push(entry.name);
          }
        }
      }
    }
  }

  // Flatten all plugins
  const allPlugins: string[] = [];
  for (const category of categories) {
    allPlugins.push(...pluginsByCategory[category]);
  }

  // Display summary by category
  console.log(`📦 Found ${allPlugins.length} plugins to build:\n`);
  for (const category of categories) {
    const plugins = pluginsByCategory[category];
    if (plugins.length > 0) {
      console.log(`  ${category}: ${plugins.length} plugin(s)`);
      plugins.forEach(pluginId => console.log(`    - ${pluginId}`));
    }
  }
  console.log('');

  for (const pluginId of allPlugins) {
    console.log(`\n${'='.repeat(50)}`);
    buildPlugin(pluginId, options);
  }

  console.log(`\n✅ All plugins built successfully!`);
  console.log(`   Total: ${allPlugins.length} plugins`);
  console.log(`   - Presentation: ${pluginsByCategory['presentation'].length}`);
  console.log(`   - Data Source: ${pluginsByCategory['data-source'].length}`);
  console.log(`   - Utility: ${pluginsByCategory['utility'].length}`);
  console.log(`\n📦 Output directory: ${path.join(process.cwd(), 'dist', 'plugins')}`);
  
  // Create archive if requested
  if (options.archive) {
    createArchive(options.archiveFormat || 'tar');
  } else {
    console.log(`\n💡 Tip: Use --archive or --zip flag to create distribution archive`);
    console.log(`   Example: yarn build:plugins --archive`);
  }
}

/**
 * Main function
 */
function main(): void {
  const args = process.argv.slice(2);
  const options: BuildOptions = {
    standalone: args.includes('--standalone'),
    all: args.includes('--all'),
    compile: args.includes('--compile'),
    skipTypeCheck: args.includes('--skip-type-check'),
    archive: args.includes('--archive') || args.includes('--tar') || args.includes('--zip'),
    archiveFormat: args.includes('--zip') ? 'zip' : args.includes('--tar') ? 'tar' : 'tar',
  };

  if (options.all) {
    buildAllPlugins(options);
  } else if (args.length === 0 || args[0].startsWith('--')) {
    console.error('❌ Please specify a plugin ID or use --all');
    console.error('');
    console.error('Usage:');
    console.error('  yarn build:plugin [plugin-id]');
    console.error('  yarn build:plugin [plugin-id] --standalone');
    console.error('  yarn build:plugin [plugin-id] --compile          # Enable TypeScript compilation');
    console.error('  yarn build:plugin [plugin-id] --skip-type-check  # Skip type checking');
    console.error('  yarn build:plugin [plugin-id] --archive          # Create tar.gz archive');
    console.error('  yarn build:plugin [plugin-id] --zip              # Create zip archive');
    console.error('  yarn build:plugin --all                          # Build all plugins');
    console.error('  yarn build:plugin --all --archive                # Build all and create archive');
    console.error('');
    console.error('Examples:');
    console.error('  yarn build:plugin echarts');
    console.error('  yarn build:plugin echarts --archive');
    console.error('  yarn build:plugins --all --zip');
    process.exit(1);
  } else {
    options.pluginId = args[0];
    buildPlugin(options.pluginId, options);
  }
}

main();


