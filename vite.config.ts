import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import cesium from 'vite-plugin-cesium';
import { fileURLToPath, URL } from 'node:url';
import { copyFileSync, mkdirSync, readdirSync, statSync, existsSync, lstatSync, symlinkSync, unlinkSync, readlinkSync } from 'fs';
import { join, resolve, dirname, basename, relative } from 'path';

// Plugin to copy built-in themes from src/config/themes to public/themes
const copyThemesPlugin = () => {
  return {
    name: 'copy-built-in-themes',
    buildStart() {
      const themesSource = fileURLToPath(new URL('./src/config/themes', import.meta.url));
      const themesDest = fileURLToPath(new URL('./public/themes', import.meta.url));
      
      // Ensure destination directory exists
      if (!existsSync(themesDest)) {
        mkdirSync(themesDest, { recursive: true });
      }
      
      // Copy themes directory recursively
      const copyRecursive = (src: string, dest: string) => {
        if (!existsSync(src)) return;
        
        const entries = readdirSync(src, { withFileTypes: true });
        
        for (const entry of entries) {
          const srcPath = join(src, entry.name);
          const destPath = join(dest, entry.name);
          
          if (entry.isDirectory()) {
            if (!existsSync(destPath)) {
              mkdirSync(destPath, { recursive: true });
            }
            copyRecursive(srcPath, destPath);
          } else {
            copyFileSync(srcPath, destPath);
          }
        }
      };
      
      try {
        copyRecursive(themesSource, themesDest);
        console.log('✅ Built-in themes copied to public/themes');
      } catch (error) {
        console.warn('⚠️  Failed to copy built-in themes:', error);
      }
    }
  };
};

const watchDashboardDataPlugin = () => {
  let mode: string = 'development';
  const projectRoot = fileURLToPath(new URL('.', import.meta.url));

  const resolveDashboardDataPath = (): string | null => {
    const env = loadEnv(mode, projectRoot, '');
    const customDataPath = env.DASHBOARD_DATA_PATH || process.env.DASHBOARD_DATA_PATH;
    if (!customDataPath) {
      return null;
    }
    return customDataPath.startsWith('/') ? customDataPath : resolve(projectRoot, customDataPath);
  };

  return {
    name: 'watch-dashboard-data',
    configResolved(config: any) {
      mode = config.mode;
    },
    configureServer(server: any) {
      const resolvedPath = resolveDashboardDataPath();
      if (!resolvedPath || !existsSync(resolvedPath)) {
        // Still allow watching public globalBackground files
      }

      if (resolvedPath && existsSync(resolvedPath)) {
        server.watcher.add(resolvedPath);
        server.watcher.add(join(resolvedPath, '**/*'));
      }

      const publicDir = join(projectRoot, 'public');
      if (existsSync(publicDir)) {
        server.watcher.add(join(publicDir, '**/globalBackground*.json'));
        server.watcher.add(join(publicDir, '**/global-background*.json'));
      }

      const triggerReload = (file: string) => {
        if (typeof file !== 'string') {
          return;
        }

        if (resolvedPath && file.startsWith(resolvedPath)) {
          server.ws.send({ type: 'full-reload', path: '*' });
          return;
        }

        if (file.endsWith('.json') && /globalBackground|global-background/i.test(basename(file))) {
          server.ws.send({ type: 'full-reload', path: '*' });
        }
      };

      server.watcher.on('change', triggerReload);
      server.watcher.on('add', triggerReload);
      server.watcher.on('unlink', triggerReload);
    },
  };
};

// Plugin to automatically create symlink for DASHBOARD_DATA_PATH
const autoSymlinkPlugin = () => {
  // Shared function to create symlink
  const createSymlink = (mode: string) => {
    // Load environment variables from .env files
    // Vite only exposes VITE_* variables by default, so we need to load all env vars
    const projectRoot = fileURLToPath(new URL('.', import.meta.url));
    const env = loadEnv(mode, projectRoot, '');
    
    // Try to get DASHBOARD_DATA_PATH from env (loaded from .env.local)
    const customDataPath = env.DASHBOARD_DATA_PATH || process.env.DASHBOARD_DATA_PATH;
    
    if (!customDataPath) {
      console.log('ℹ️  DASHBOARD_DATA_PATH not configured, skipping symlink creation');
      return; // No custom path configured
    }
    
    console.log(`🔗 [auto-symlink] DASHBOARD_DATA_PATH=${customDataPath}`);
    
    const resolvedPath = customDataPath.startsWith('/')
      ? customDataPath
      : resolve(projectRoot, customDataPath);
    
    if (!existsSync(resolvedPath)) {
      console.warn(`⚠️  DASHBOARD_DATA_PATH does not exist: ${resolvedPath}`);
      return;
    }
    
    // Extract directory name from path (last component)
    const dirName = basename(resolvedPath);
    
    // Try to extract URL path from VITE_DASHBOARD_URL if available
    // Format: /path/to/manifest.json -> path
    let urlPathName = dirName; // Default to directory name
    const dashboardUrl = env.VITE_DASHBOARD_URL || process.env.VITE_DASHBOARD_URL;
    if (dashboardUrl) {
      // Extract first path component from URL (e.g., /test-layout/... -> test-layout)
      const urlMatch = dashboardUrl.match(/^\/([^\/]+)/);
      if (urlMatch && urlMatch[1]) {
        urlPathName = urlMatch[1];
      }
    }
    
    const publicSymlinkPath = join(projectRoot, 'public', urlPathName);
    
    // Check if symlink already exists and is correct
    if (existsSync(publicSymlinkPath)) {
      try {
        const stats = lstatSync(publicSymlinkPath);
        if (stats.isSymbolicLink()) {
          const currentTarget = resolve(dirname(publicSymlinkPath), readlinkSync(publicSymlinkPath));
          const expectedTarget = resolve(resolvedPath);
          
          // Check for circular reference
          if (currentTarget === expectedTarget) {
            // Symlink is already correct
            console.log(`✅ [auto-symlink] Symlink already exists and is correct: public/${urlPathName} -> ${relative(join(projectRoot, 'public'), resolvedPath)}`);
            return;
          } else {
            // Remove incorrect symlink
            console.log(`🔄 [auto-symlink] Updating incorrect symlink: ${publicSymlinkPath}`);
            unlinkSync(publicSymlinkPath);
          }
        } else {
          // Exists but is not a symlink - don't overwrite
          console.warn(`⚠️  [auto-symlink] ${publicSymlinkPath} exists but is not a symlink. Skipping.`);
          return;
        }
      } catch (error: any) {
        console.warn(`⚠️  [auto-symlink] Error checking symlink: ${error.message}`);
        return;
      }
    }
    
    // Check for circular symlink in target directory
    // Prevent creating symlink if target directory contains a symlink with the same name
    const targetSymlinkPath = join(resolvedPath, urlPathName);
    if (existsSync(targetSymlinkPath)) {
      try {
        const targetStats = lstatSync(targetSymlinkPath);
        if (targetStats.isSymbolicLink()) {
          const targetLinkTarget = resolve(dirname(targetSymlinkPath), readlinkSync(targetSymlinkPath));
          // Check if it would create a cycle
          if (targetLinkTarget === resolvedPath || targetLinkTarget === resolve(publicSymlinkPath)) {
            console.warn(`⚠️  [auto-symlink] Circular symlink detected in target directory: ${targetSymlinkPath}`);
            console.warn(`   Removing circular symlink to prevent ELOOP errors`);
            unlinkSync(targetSymlinkPath);
          }
        }
      } catch (error: any) {
        // Ignore errors when checking target directory
      }
    }
    
    // Determine symlink type based on platform
    // Windows: Use 'junction' for directories (works without admin privileges)
    // Linux/Mac: Use 'dir' for proper symbolic links
    const isWindows = process.platform === 'win32';
    const symlinkType: 'dir' | 'junction' = isWindows ? 'junction' : 'dir';
    
    // For junctions on Windows, use absolute path for better compatibility
    // For symlinks on Linux/Mac, use relative path to avoid issues with absolute paths
    const linkTarget = isWindows ? resolvedPath : relative(join(projectRoot, 'public'), resolvedPath);
    
    try {
      symlinkSync(linkTarget, publicSymlinkPath, symlinkType);
      console.log(`✅ [auto-symlink] Auto-created ${isWindows ? 'junction' : 'symlink'}: public/${urlPathName} -> ${isWindows ? resolvedPath : linkTarget}`);
    } catch (error: any) {
      if (error.code === 'EEXIST') {
        console.warn(`⚠️  [auto-symlink] Symlink already exists: ${publicSymlinkPath}`);
      } else if (error.code === 'EPERM' && isWindows) {
        // Windows permission error - provide helpful guidance
        console.warn(`⚠️  [auto-symlink] Failed to create junction on Windows: ${error.message}`);
        console.warn(`   💡 Junction points should work without admin privileges. If this fails:`);
        console.warn(`   1. Ensure the target and link are on the same drive (junctions only work on same drive)`);
        console.warn(`   2. Enable Developer Mode for true symlinks: Settings > Update & Security > For developers > Developer mode`);
        console.warn(`   3. Run as Administrator (if Developer Mode is not available)`);
        console.warn(`   Note: The platform will continue to work without the symlink.`);
      } else if (error.code === 'ENOENT' && isWindows) {
        // Common issue: target and link must be on same drive for junctions
        console.warn(`⚠️  [auto-symlink] Junction creation failed: ${error.message}`);
        console.warn(`   💡 Junctions only work on the same drive. Ensure DASHBOARD_DATA_PATH is on the same drive as the project.`);
        console.warn(`   Alternative: Enable Developer Mode for cross-drive symlinks.`);
      } else {
        console.warn(`⚠️  [auto-symlink] Failed to create ${isWindows ? 'junction' : 'symlink'}: ${error.message}`);
        if (isWindows) {
          console.warn(`   This might be a permission or drive limitation. Junctions only work on the same drive.`);
        }
      }
    }
  };

  return {
    name: 'auto-symlink-dashboard-data',
    configResolved(config) {
      // Execute in configResolved to ensure config is ready
      createSymlink(config.mode);
    },
    buildStart() {
      // Also execute in buildStart as a fallback
      // This ensures it runs even if configResolved doesn't fire
      // Use process.env.NODE_ENV directly (not from loadEnv) since loadEnv only loads .env files
      const mode = process.env.NODE_ENV === 'production' ? 'production' : 'development';
      createSymlink(mode);
    }
  };
};

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag.includes('cesium-')
        }
      }
    }), 
    cesium(),
    copyThemesPlugin(),
    autoSymlinkPlugin(), // Auto-create symlink for DASHBOARD_DATA_PATH
    watchDashboardDataPlugin()
  ],
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler', // 使用现代 Sass API
        silenceDeprecations: ['legacy-js-api'], // 静默弃用警告
        additionalData: `@use "sass:math";`, // 确保使用现代 Sass 功能
        quietDeps: true, // 静默依赖警告
        verbose: false, // 减少详细输出
        charset: false // 禁用字符集警告
      }
    }
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'vue': 'vue/dist/vue.esm-bundler.js'
    }
  },
  server: {
    port: 3002,
    strictPort: false,
    cors: true,
    hmr: {
      protocol: 'ws',
      host: 'localhost',
      port: 3002,
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false,
        ws: true,
      },
    },
  },
  publicDir: 'public',
  build: {
    target: 'esnext',
    minify: 'esbuild',
    sourcemap: true,
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Only ensure Vue is in a shared chunk to avoid duplication across plugins
          // This is critical for plugin compatibility - all plugins must use the same Vue instance
          if (id.includes('node_modules/vue') || id.includes('vue/dist')) {
            return 'vue-vendor';
          }
          // Cesium is handled by vite-plugin-cesium, don't include it here
          // Let Vite automatically handle chunking for all other dependencies
          // This allows plugins to add new dependencies without config changes
        }
      }
    },
    // Let Vite automatically optimize chunk sizes
    chunkSizeWarningLimit: 1000
  },
  optimizeDeps: {
    // Only include core dependencies that must be pre-bundled
    // Plugins can add their own dependencies without config changes
    include: ['vue']
  },
  // Environment variables for dashboard hot reload in production
  // VITE_DASHBOARD_HOT_RELOAD: set to 'false' to disable (default: enabled)
  // VITE_DASHBOARD_HOT_RELOAD_INTERVAL: polling interval in ms (default: 5000 in prod, 3000 in dev)
  // VITE_DASHBOARD_HOT_RELOAD_DEBOUNCE: debounce delay in ms (default: 1000)
});
