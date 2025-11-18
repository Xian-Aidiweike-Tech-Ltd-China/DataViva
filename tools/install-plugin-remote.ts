#!/usr/bin/env tsx
/**
 * Remote Plugin Installation Tool
 * 
 * Downloads and installs a plugin from a remote URL (HTTP/HTTPS).
 * Supports tar.gz, zip, and direct plugin directory URLs.
 * 
 * Usage:
 *   yarn install:plugin:remote [plugin-url] [production-path]
 *   yarn install:plugin:remote https://example.com/plugins/my-plugin.tar.gz /var/www/dashboard
 *   yarn install:plugin:remote https://example.com/plugins/my-plugin.zip /var/www/dashboard --rebuild
 */

import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';
import * as http from 'http';
import { URL } from 'url';
import { execSync } from 'child_process';

interface InstallOptions {
  url: string;
  productionPath: string;
  rebuild?: boolean;
  extractDir?: string;
  verifyChecksum?: boolean;
  checksum?: string;
}

/**
 * Download file from URL
 */
export function downloadFile(url: string, destPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const protocol = urlObj.protocol === 'https:' ? https : http;
    
    console.log(`📥 Downloading from: ${url}`);
    console.log(`   Destination: ${path.basename(destPath)}`);
    
    const file = fs.createWriteStream(destPath);
    
    const request = protocol.get(url, (response) => {
      // Handle redirects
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
      
      const totalSize = parseInt(response.headers['content-length'] || '0', 10);
      let downloadedSize = 0;
      
      response.on('data', (chunk) => {
        downloadedSize += chunk.length;
        file.write(chunk);
        
        if (totalSize > 0) {
          const percent = ((downloadedSize / totalSize) * 100).toFixed(1);
          process.stdout.write(`\r   Progress: ${percent}% (${formatBytes(downloadedSize)} / ${formatBytes(totalSize)})`);
        }
      });
      
      response.on('end', () => {
        file.end();
        console.log('\n   ✓ Download complete');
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
 * Format bytes to human readable format
 */
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Verify file checksum (SHA256)
 */
function verifyChecksum(filePath: string, expectedChecksum: string): boolean {
  try {
    const crypto = require('crypto');
    const fileBuffer = fs.readFileSync(filePath);
    const hashSum = crypto.createHash('sha256');
    hashSum.update(fileBuffer);
    const actualChecksum = hashSum.digest('hex');
    return actualChecksum.toLowerCase() === expectedChecksum.toLowerCase();
  } catch (error) {
    console.warn(`⚠️  Could not verify checksum: ${error}`);
    return false;
  }
}

/**
 * Extract archive
 */
function extractArchive(archivePath: string, extractDir: string): string {
  console.log(`📦 Extracting archive: ${path.basename(archivePath)}...`);
  
  if (!fs.existsSync(archivePath)) {
    throw new Error(`Archive not found: ${archivePath}`);
  }

  // Create extract directory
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
    
    console.log(`   ✓ Extracted to: ${extractDir}`);
    
    // Find the plugin directory in extracted content
    const extractedPluginsPath = path.join(extractDir, 'plugins');
    if (fs.existsSync(extractedPluginsPath)) {
      return extractedPluginsPath;
    }
    
    // Search for plugin directory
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
 * Get plugin category from plugin-list.ts
 */
function getPluginCategory(pluginPath: string): string {
  const pluginListPath = path.join(pluginPath, 'plugin-list.ts');
  if (!fs.existsSync(pluginListPath)) {
    if (pluginPath.includes('presentation')) return 'presentation';
    if (pluginPath.includes('data-source')) return 'data-source';
    if (pluginPath.includes('utility')) return 'utility';
    return 'visualization';
  }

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
 */
function getDirectoryName(pluginPath: string): string {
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
    return;
  }

  let content = fs.readFileSync(indexPath, 'utf-8');

  // Check if already registered
  const importPattern = new RegExp(`import.*${pluginId.replace(/-/g, '')}.*from`, 'i');
  if (importPattern.test(content)) {
    console.log(`ℹ️  Plugin already registered in index.ts`);
    return;
  }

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

  const importStatement = `import ${importName} from '${importPath}';`;
  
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
    const beforeExport = content.lastIndexOf('export default');
    if (beforeExport >= 0) {
      content = content.slice(0, beforeExport) + 
        `export const pluginClasses = {\n  '${pluginId}': ${importName}.pluginClass,\n};\n\n` +
        content.slice(beforeExport);
    }
  }

  fs.writeFileSync(indexPath, content);
  console.log(`✓ Registered plugin in src/plugins/index.ts`);
}

/**
 * Install plugin from remote URL
 */
async function installPluginRemote(options: InstallOptions): Promise<void> {
  const { url, productionPath, rebuild, extractDir, verifyChecksum: shouldVerify, checksum } = options;
  
  console.log(`📦 Installing plugin from remote URL`);
  console.log(`   URL: ${url}`);
  console.log(`   Production: ${productionPath}\n`);

  // Verify production path
  if (!fs.existsSync(productionPath)) {
    throw new Error(`Production path does not exist: ${productionPath}`);
  }

  const productionPluginsPath = path.join(productionPath, 'src', 'plugins');
  if (!fs.existsSync(productionPluginsPath)) {
    throw new Error(`Production plugins directory not found: ${productionPluginsPath}`);
  }

  // Create temporary directory for download
  const tempDir = extractDir || path.join(productionPath, '.plugin-temp');
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  const urlObj = new URL(url);
  const fileName = path.basename(urlObj.pathname) || 'plugin-archive.tar.gz';
  const downloadPath = path.join(tempDir, fileName);

  try {
    // Download file
    await downloadFile(url, downloadPath);

    // Verify checksum if provided
    if (shouldVerify && checksum) {
      console.log(`🔐 Verifying checksum...`);
      if (!verifyChecksum(downloadPath, checksum)) {
        throw new Error('Checksum verification failed! File may be corrupted or tampered with.');
      }
      console.log(`   ✓ Checksum verified`);
    }

    // Extract archive
    const extractPath = path.join(tempDir, 'extracted');
    const pluginPath = extractArchive(downloadPath, extractPath);

    // Get plugin information
    const category = getPluginCategory(pluginPath);
    const pluginId = getPluginId(pluginPath);
    const directoryName = getDirectoryName(pluginPath);

    console.log(`\n📋 Plugin Information:`);
    console.log(`   ID: ${pluginId}`);
    console.log(`   Category: ${category}`);
    console.log(`   Directory: ${directoryName}`);

    // Determine destination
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
    console.log(`\n📋 Copying plugin files...`);
    copyDirectory(pluginPath, destPath);
    console.log(`   ✓ Copied to: ${destPath}`);

    // Register plugin
    console.log(`\n📝 Registering plugin...`);
    registerPlugin(productionPath, pluginId, category, directoryName);

    // Cleanup
    console.log(`\n🧹 Cleaning up temporary files...`);
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
      console.log(`   ✓ Cleaned up`);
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
      console.log(`\n✅ Plugin installed successfully!`);
      console.log(`\n📌 Next steps:`);
      console.log(`   1. Validate plugin: cd ${productionPath} && yarn validate-plugins`);
      console.log(`   2. Rebuild production: cd ${productionPath} && yarn build`);
      console.log(`   3. Restart production server (if needed)`);
      console.log(`\n💡 Tip: Use --rebuild flag to auto-rebuild after installation`);
    }
  } catch (error) {
    // Cleanup on error
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
    throw error;
  }
}

/**
 * Main function
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.length < 2) {
    console.error('❌ Usage: yarn install:plugin:remote [plugin-url] [production-path] [options]');
    console.error('');
    console.error('Options:');
    console.error('  --rebuild, --auto-rebuild  Automatically rebuild after installation');
    console.error('  --checksum <hash>          Verify SHA256 checksum of downloaded file');
    console.error('');
    console.error('Examples:');
    console.error('  yarn install:plugin:remote https://example.com/plugins/my-plugin.tar.gz /var/www/dashboard');
    console.error('  yarn install:plugin:remote https://example.com/plugins/my-plugin.zip /var/www/dashboard --rebuild');
    console.error('  yarn install:plugin:remote https://example.com/plugins/my-plugin.tar.gz /var/www/dashboard --checksum abc123...');
    process.exit(1);
  }

  const url = args[0];
  const productionPath = path.resolve(args[1]);
  const rebuild = args.includes('--rebuild') || args.includes('--auto-rebuild');
  const checksumIndex = args.indexOf('--checksum');
  const checksum = checksumIndex >= 0 && args[checksumIndex + 1] ? args[checksumIndex + 1] : undefined;

  // Validate URL
  try {
    new URL(url);
  } catch (error) {
    console.error(`❌ Invalid URL: ${url}`);
    process.exit(1);
  }

  try {
    await installPluginRemote({
      url,
      productionPath,
      rebuild,
      verifyChecksum: !!checksum,
      checksum,
    });
  } catch (error: any) {
    console.error(`\n❌ Installation failed: ${error.message}`);
    process.exit(1);
  }
}

main();

