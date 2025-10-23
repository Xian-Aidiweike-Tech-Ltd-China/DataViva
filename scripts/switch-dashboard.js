#!/usr/bin/env node

/**
 * Dashboard Switcher Script
 * 
 * This script allows easy switching between different dashboard configurations
 * for development and testing purposes.
 * 
 * Usage:
 *   node scripts/switch-dashboard.js [dashboard-name]
 *   
 * Available dashboards:
 *   - optimized (default): demo-dashboard-optimized.json
 *   - original: demo-dashboard.json
 */

const fs = require('fs');
const path = require('path');

const dashboards = {
  'optimized': 'demo-dashboard-optimized.json',
  'original': 'demo-dashboard.json'
};

const dashboardName = process.argv[2] || 'optimized';

if (!dashboards[dashboardName]) {
  console.error(`❌ Unknown dashboard: ${dashboardName}`);
  console.log('Available dashboards:', Object.keys(dashboards).join(', '));
  process.exit(1);
}

const targetFile = dashboards[dashboardName];
const sourcePath = path.join(__dirname, '..', 'public', targetFile);
const targetPath = path.join(__dirname, '..', 'public', 'demo-dashboard.json');

try {
  // Check if source file exists
  if (!fs.existsSync(sourcePath)) {
    console.error(`❌ Source dashboard file not found: ${sourcePath}`);
    process.exit(1);
  }

  // Create backup of current demo-dashboard.json if it exists
  if (fs.existsSync(targetPath)) {
    const backupPath = path.join(__dirname, '..', 'public', 'demo-dashboard.json.backup');
    fs.copyFileSync(targetPath, backupPath);
    console.log(`📁 Created backup: ${backupPath}`);
  }

  // Copy the selected dashboard to demo-dashboard.json
  fs.copyFileSync(sourcePath, targetPath);
  
  console.log(`✅ Switched to ${dashboardName} dashboard`);
  console.log(`📄 Using: ${targetFile}`);
  console.log(`📊 File size: ${(fs.statSync(targetPath).size / 1024).toFixed(1)}KB`);
  
  // Show optimization info for optimized dashboard
  if (dashboardName === 'optimized') {
    console.log('\n🎯 Optimized Dashboard Features:');
    console.log('  - Two-page structure (生产总览 + 实时监控)');
    console.log('  - 12 comprehensive monitoring panels');
    console.log('  - Centralized theme tokens');
    console.log('  - Unified positioning system');
    console.log('  - Comprehensive validation');
    console.log('  - Error handling & fallbacks');
  }
  
} catch (error) {
  console.error(`❌ Error switching dashboard: ${error.message}`);
  process.exit(1);
}
