#!/usr/bin/env node
/**
 * Test script to verify symlink creation logic
 * Run: node scripts/test-symlink.js
 */

const { loadEnv } = require('vite');
const path = require('path');
const fs = require('fs');

const projectRoot = path.resolve(__dirname, '..');
const mode = process.env.NODE_ENV === 'production' ? 'production' : 'development';
const env = loadEnv(mode, projectRoot, '');

console.log('=== Testing Symlink Creation ===\n');

const customDataPath = env.DASHBOARD_DATA_PATH || process.env.DASHBOARD_DATA_PATH;

if (!customDataPath) {
  console.log('❌ DASHBOARD_DATA_PATH not configured');
  process.exit(1);
}

console.log(`1. DASHBOARD_DATA_PATH: ${customDataPath}`);

const resolvedPath = customDataPath.startsWith('/')
  ? customDataPath
  : path.resolve(projectRoot, customDataPath);

console.log(`2. Resolved path: ${resolvedPath}`);
console.log(`3. Path exists: ${fs.existsSync(resolvedPath)}`);

if (!fs.existsSync(resolvedPath)) {
  console.log('❌ Target path does not exist');
  process.exit(1);
}

const dirName = path.basename(resolvedPath);
console.log(`4. Directory name: ${dirName}`);

const dashboardUrl = env.VITE_DASHBOARD_URL || process.env.VITE_DASHBOARD_URL;
console.log(`5. VITE_DASHBOARD_URL: ${dashboardUrl}`);

let urlPathName = dirName;
if (dashboardUrl) {
  const urlMatch = dashboardUrl.match(/^\/([^\/]+)/);
  if (urlMatch && urlMatch[1]) {
    urlPathName = urlMatch[1];
  }
}

console.log(`6. URL path name: ${urlPathName}`);

const publicSymlinkPath = path.join(projectRoot, 'public', urlPathName);
console.log(`7. Public symlink path: ${publicSymlinkPath}`);

const relativePath = path.relative(path.join(projectRoot, 'public'), resolvedPath);
console.log(`8. Relative path: ${relativePath}\n`);

// Check if symlink exists
if (fs.existsSync(publicSymlinkPath)) {
  try {
    const stats = fs.lstatSync(publicSymlinkPath);
    if (stats.isSymbolicLink()) {
      const currentTarget = path.resolve(path.dirname(publicSymlinkPath), fs.readlinkSync(publicSymlinkPath));
      const expectedTarget = path.resolve(resolvedPath);
      
      if (currentTarget === expectedTarget) {
        console.log('✅ Symlink already exists and is correct');
      } else {
        console.log(`⚠️  Symlink exists but points to wrong target:`);
        console.log(`   Current: ${currentTarget}`);
        console.log(`   Expected: ${expectedTarget}`);
      }
    } else {
      console.log('⚠️  Path exists but is not a symlink');
    }
  } catch (error) {
    console.log(`⚠️  Error checking symlink: ${error.message}`);
  }
} else {
  console.log('ℹ️  Symlink does not exist yet');
  console.log(`   Would create: ${publicSymlinkPath} -> ${relativePath}`);
}

console.log('\n=== Test Complete ===');

