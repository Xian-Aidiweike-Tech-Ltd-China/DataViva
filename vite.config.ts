import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import cesium from 'vite-plugin-cesium';
import { fileURLToPath, URL } from 'node:url';
import { copyFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'fs';
import { join } from 'path';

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
    copyThemesPlugin()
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
