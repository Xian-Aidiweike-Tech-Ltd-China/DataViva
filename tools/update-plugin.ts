#!/usr/bin/env tsx
/**
 * Plugin Update Tool
 * 
 * Updates an existing plugin to a new version.
 * Supports updating from local build, archive, or remote URL.
 * 
 * Usage:
 *   yarn update:plugin [plugin-id] [source] [production-path]
 *   yarn update:plugin echarts dist/plugins/echarts /var/www/dashboard
 *   yarn update:plugin echarts plugins-all.tar.gz /var/www/dashboard
 *   yarn update:plugin echarts https://example.com/plugins/echarts.tar.gz /var/www/dashboard
 */

import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';
import * as http from 'http';
import { URL } from 'url';
import { execSync } from 'child_process';

interface UpdateOptions {
  pluginId: string;
  source: string;
  productionPath: string;
  rebuild?: boolean;
  backup?: boolean;
}

/**
 * Check if plugin exists in production
 * Checks both metadata.ts and plugin-list.ts for plugin ID
 */
function pluginExists(productionPath: string, pluginId: string): { exists: boolean; path: string; category?: string } {
  const pluginsPath = path.join(productionPath, 'src', 'plugins');
  const categories = ['presentation', 'data-source', 'utility', 'theme', 'extension'];
  
  for (const category of categories) {
    const categoryPath = path.join(pluginsPath, category);
    if (fs.existsSync(categoryPath)) {
      const entries = fs.readdirSync(categoryPath, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) {
          const pluginPath = path.join(categoryPath, entry.name);
          
          // Try metadata.ts first
          const metadataPath = path.join(pluginPath, 'src', 'metadata.ts');
          if (fs.existsSync(metadataPath)) {
            const content = fs.readFileSync(metadataPath, 'utf-8');
            const idMatch = content.match(/id:\s*['"]([^'"]+)['"]/);
            if (idMatch && idMatch[1] === pluginId) {
              return { exists: true, path: pluginPath, category };
            }
          }
          
          // Fallback to plugin-list.ts
          const pluginListPath = path.join(pluginPath, 'plugin-list.ts');
          if (fs.existsSync(pluginListPath)) {
            const content = fs.readFileSync(pluginListPath, 'utf-8');
            const idMatch = content.match(/id:\s*['"]([^'"]+)['"]/);
            if (idMatch && idMatch[1] === pluginId) {
              return { exists: true, path: pluginPath, category };
            }
          }
        }
      }
    }
  }
  
  return { exists: false, path: '' };
}

/**
 * Get plugin version from manifest or package.json
 */
function getPluginVersion(pluginPath: string): string | null {
  // Try manifest.json first
  const manifestPath = path.join(pluginPath, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      if (manifest.version) {
        return manifest.version;
      }
    } catch (err) {
      // Continue to next option
    }
  }

  // Try package.json
  const packageJsonPath = path.join(pluginPath, 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    try {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
      if (packageJson.version) {
        return packageJson.version;
      }
    } catch (err) {
      // Continue
    }
  }

  return null;
}

/**
 * Backup existing plugin
 */
function backupPlugin(pluginPath: string, pluginId: string): string {
  const backupDir = path.join(path.dirname(pluginPath), '.backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupDir, `${pluginId}-${timestamp}`);
  
  console.log(`💾 Creating backup...`);
  copyDirectory(pluginPath, backupPath);
  console.log(`   ✓ Backup created: ${backupPath}`);
  
  return backupPath;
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

    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.backups') {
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
 * Remove directory recursively
 */
function removeDirectory(dir: string): void {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Download file from URL (reused from install-plugin-remote)
 */
function downloadFile(url: string, destPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const protocol = urlObj.protocol === 'https:' ? https : http;
    
    console.log(`📥 Downloading from: ${url}`);
    
    const file = fs.createWriteStream(destPath);
    
    const request = protocol.get(url, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302 || response.statusCode === 307 || response.statusCode === 308) {
        const redirectUrl = response.headers.location;
        if (!redirectUrl) {
          reject(new Error('Redirect location not found'));
          return;
        }
        file.close();
        fs.unlinkSync(destPath);
        return downloadFile(redirectUrl, destPath).then(resolve).catch(reject);
      }
      
      if (response.statusCode !== 200) {
        file.close();
        fs.unlinkSync(destPath);
        reject(new Error(`HTTP ${response.statusCode}: ${response.statusMessage}`));
        return;
      }
      
      response.on('data', (chunk) => {
        file.write(chunk);
      });
      
      response.on('end', () => {
        file.end();
        console.log(`   ✓ Download complete`);
        resolve();
      });
      
      response.on('error', (error) => {
        file.close();
        fs.unlinkSync(destPath);
        reject(error);
      });
    });
    
    request.on('error', (error) => {
      file.close();
      if (fs.existsSync(destPath)) {
        fs.unlinkSync(destPath);
      }
      reject(error);
    });
  });
}

/**
 * Determine source type and get plugin path
 */
function getSourcePluginPath(source: string): { type: 'local' | 'archive' | 'remote'; path: string } {
  // Check if it's a URL
  try {
    const url = new URL(source);
    return { type: 'remote', path: source };
  } catch (error) {
    // Not a URL, check if it's a file path
  }

  // Check if it's an archive file
  const archiveExt = path.extname(source).toLowerCase();
  if (archiveExt === '.gz' || archiveExt === '.zip' || archiveExt === '.tar' || source.endsWith('.tar.gz')) {
    const resolvedPath = path.isAbsolute(source) ? source : path.resolve(source);
    if (fs.existsSync(resolvedPath)) {
      return { type: 'archive', path: resolvedPath };
    }
    throw new Error(`Archive not found: ${resolvedPath}`);
  }

  // Assume it's a local directory
  const resolvedPath = path.isAbsolute(source) ? source : path.resolve(source);
  if (fs.existsSync(resolvedPath)) {
    return { type: 'local', path: resolvedPath };
  }

  throw new Error(`Source not found: ${resolvedPath}`);
}

/**
 * Extract plugin from archive
 */
function extractPluginFromArchive(archivePath: string, extractDir: string): string {
  console.log(`📦 Extracting archive...`);
  
  if (!fs.existsSync(extractDir)) {
    fs.mkdirSync(extractDir, { recursive: true });
  }

  const archiveExt = path.extname(archivePath).toLowerCase();
  const archiveName = path.basename(archivePath);
  
  try {
    if (archiveExt === '.gz' || archiveName.endsWith('.tar.gz')) {
      execSync(`tar -xzf "${archivePath}" -C "${extractDir}"`, {
        stdio: 'inherit',
      });
    } else if (archiveExt === '.zip') {
      execSync(`unzip -q "${archivePath}" -d "${extractDir}"`, {
        stdio: 'inherit',
      });
    } else if (archiveExt === '.tar') {
      execSync(`tar -xf "${archivePath}" -C "${extractDir}"`, {
        stdio: 'inherit',
      });
    } else {
      throw new Error(`Unsupported archive format: ${archiveExt}`);
    }
    
    // Find plugin directory
    const extractedPluginsPath = path.join(extractDir, 'plugins');
    if (fs.existsSync(extractedPluginsPath)) {
      const entries = fs.readdirSync(extractedPluginsPath, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) {
          const pluginListPath = path.join(extractedPluginsPath, entry.name, 'plugin-list.ts');
          if (fs.existsSync(pluginListPath)) {
            return path.join(extractedPluginsPath, entry.name);
          }
        }
      }
    }
    
    // Search in extract directory
    const entries = fs.readdirSync(extractDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const pluginListPath = path.join(extractDir, entry.name, 'plugin-list.ts');
        if (fs.existsSync(pluginListPath)) {
          return path.join(extractDir, entry.name);
        }
      }
    }
    
    return extractDir;
  } catch (error) {
    throw new Error(`Failed to extract archive: ${error}`);
  }
}

/**
 * Get plugin information from metadata.ts or plugin-list.ts
 */
function getPluginInfo(pluginPath: string): { id: string; category: string; directoryName: string; version: string | null } {
  let id: string = path.basename(pluginPath);
  let category: string = 'presentation';
  
  // Try metadata.ts first (single source of truth)
  const metadataPath = path.join(pluginPath, 'src', 'metadata.ts');
  if (fs.existsSync(metadataPath)) {
    const metadataContent = fs.readFileSync(metadataPath, 'utf-8');
    const idMatch = metadataContent.match(/id:\s*['"]([^'"]+)['"]/);
    const categoryMatch = metadataContent.match(/category:\s*['"]([^'"]+)['"]/);
    
    if (idMatch) id = idMatch[1];
    if (categoryMatch) category = categoryMatch[1];
  }
  
  // Fallback to plugin-list.ts
  const pluginListPath = path.join(pluginPath, 'plugin-list.ts');
  if (fs.existsSync(pluginListPath)) {
    const content = fs.readFileSync(pluginListPath, 'utf-8');
    const idMatch = content.match(/id:\s*['"]([^'"]+)['"]/);
    const categoryMatch = content.match(/category:\s*['"]([^'"]+)['"]/);
    
    if (!id || id === path.basename(pluginPath)) {
      if (idMatch) id = idMatch[1];
    }
    if (category === 'presentation') {
      if (categoryMatch) category = categoryMatch[1];
    }
  } else if (!fs.existsSync(metadataPath)) {
    throw new Error(`Neither metadata.ts nor plugin-list.ts found in: ${pluginPath}`);
  }
  
  // Get directory name
  const manifestPath = path.join(pluginPath, 'manifest.json');
  let directoryName = path.basename(pluginPath);
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      if (manifest.directoryName) {
        directoryName = manifest.directoryName;
      }
    } catch (err) {
      // Use default
    }
  }
  
  const version = getPluginVersion(pluginPath);
  
  return { id, category, directoryName, version };
}

/**
 * Update plugin
 */
async function updatePlugin(options: UpdateOptions): Promise<void> {
  const { pluginId, source, productionPath, rebuild, backup } = options;
  
  console.log(`🔄 Updating plugin: ${pluginId}`);
  console.log(`   Source: ${source}`);
  console.log(`   Production: ${productionPath}\n`);

  // Check if plugin exists
  const existing = pluginExists(productionPath, pluginId);
  if (!existing.exists) {
    throw new Error(`Plugin not found: ${pluginId}. Use install:plugin instead.`);
  }

  const oldVersion = getPluginVersion(existing.path);
  console.log(`📋 Current version: ${oldVersion || 'unknown'}`);

  // Get source plugin path
  let sourcePluginPath: string;
  let tempExtractDir: string | null = null;

  try {
    const sourceInfo = getSourcePluginPath(source);
    
    if (sourceInfo.type === 'remote') {
      // For remote URLs, download first then proceed as archive
      console.log(`\n📥 Downloading from remote URL...`);
      const tempDir = path.join(productionPath, '.plugin-update-temp');
      tempExtractDir = tempDir;
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      const urlObj = new URL(source);
      const fileName = path.basename(urlObj.pathname) || 'plugin-archive.tar.gz';
      const downloadPath = path.join(tempDir, fileName);
      
      // Download the file
      await downloadFile(source, downloadPath);
      
      // Now treat it as an archive
      sourcePluginPath = extractPluginFromArchive(downloadPath, path.join(tempDir, 'extracted'));
    } else if (sourceInfo.type === 'archive') {
      // Extract archive
      const extractDir = path.join(productionPath, '.plugin-update-temp');
      tempExtractDir = extractDir;
      sourcePluginPath = extractPluginFromArchive(sourceInfo.path, extractDir);
    } else {
      // Local directory
      sourcePluginPath = sourceInfo.path;
    }

    // Get new plugin information
    const newPluginInfo = getPluginInfo(sourcePluginPath);
    
    // Verify plugin ID matches
    if (newPluginInfo.id !== pluginId) {
      throw new Error(`Plugin ID mismatch: expected ${pluginId}, got ${newPluginInfo.id}`);
    }

    const newVersion = newPluginInfo.version;
    console.log(`📋 New version: ${newVersion || 'unknown'}`);

    if (oldVersion && newVersion && oldVersion === newVersion) {
      console.warn(`⚠️  Warning: New version (${newVersion}) is the same as current version.`);
      const proceed = process.argv.includes('--force');
      if (!proceed) {
        console.log(`   Use --force to proceed anyway.`);
        return;
      }
    }

    // Backup existing plugin if requested
    if (backup !== false) {
      backupPlugin(existing.path, pluginId);
    }

    // Remove old plugin
    console.log(`\n🗑️  Removing old plugin...`);
    removeDirectory(existing.path);
    console.log(`   ✓ Removed`);

    // Copy new plugin
    console.log(`\n📋 Installing new version...`);
    const productionPluginsPath = path.join(productionPath, 'src', 'plugins');
    let destPath: string;
    
    if (newPluginInfo.category === 'presentation') {
      destPath = path.join(productionPluginsPath, 'presentation', newPluginInfo.directoryName);
    } else if (newPluginInfo.category === 'data-source') {
      destPath = path.join(productionPluginsPath, 'data-source', newPluginInfo.directoryName);
    } else {
      destPath = path.join(productionPluginsPath, newPluginInfo.category, newPluginInfo.directoryName);
    }

    if (!fs.existsSync(destPath)) {
      fs.mkdirSync(destPath, { recursive: true });
    }

    copyDirectory(sourcePluginPath, destPath);
    console.log(`   ✓ Installed to: ${destPath}`);

    // Cleanup temp directory
    if (tempExtractDir && fs.existsSync(tempExtractDir)) {
      fs.rmSync(tempExtractDir, { recursive: true, force: true });
    }

    // Rebuild if requested
    if (rebuild) {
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
      console.log(`\n✅ Plugin updated successfully!`);
      console.log(`   ${oldVersion || 'unknown'} → ${newVersion || 'unknown'}`);
      console.log(`\n📌 Next steps:`);
      console.log(`   1. Validate plugin: cd ${productionPath} && yarn validate-plugins`);
      console.log(`   2. Rebuild production: cd ${productionPath} && yarn build`);
      console.log(`   3. Restart production server (if needed)`);
      console.log(`\n💡 Tip: Use --rebuild flag to auto-rebuild after update`);
    }
  } catch (error: any) {
    // Cleanup on error
    if (tempExtractDir && fs.existsSync(tempExtractDir)) {
      fs.rmSync(tempExtractDir, { recursive: true, force: true });
    }
    throw error;
  }
}

/**
 * Main function
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.length < 3) {
    console.error('❌ Usage: yarn update:plugin [plugin-id] [source] [production-path] [options]');
    console.error('');
    console.error('Source can be:');
    console.error('  - Local directory: dist/plugins/echarts');
    console.error('  - Archive file: plugins-all.tar.gz');
    console.error('  - Remote URL: https://example.com/plugins/echarts.tar.gz');
    console.error('');
    console.error('Options:');
    console.error('  --rebuild, --auto-rebuild  Automatically rebuild after update');
    console.error('  --no-backup                Skip creating backup of old version');
    console.error('  --force                    Force update even if versions match');
    console.error('');
    console.error('Examples:');
    console.error('  yarn update:plugin echarts dist/plugins/echarts /var/www/dashboard');
    console.error('  yarn update:plugin echarts plugins-all.tar.gz /var/www/dashboard --rebuild');
    console.error('  yarn update:plugin echarts https://example.com/plugins/echarts.tar.gz /var/www/dashboard');
    process.exit(1);
  }

  const pluginId = args[0];
  const source = args[1];
  const productionPath = path.resolve(args[2]);
  const rebuild = args.includes('--rebuild') || args.includes('--auto-rebuild');
  const backup = !args.includes('--no-backup');

  try {
    await updatePlugin({
      pluginId,
      source,
      productionPath,
      rebuild,
      backup,
    });
  } catch (error: any) {
    console.error(`\n❌ Update failed: ${error.message}`);
    process.exit(1);
  }
}

main();

