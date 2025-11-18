import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import cesium from 'vite-plugin-cesium';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag.includes('cesium-')
        }
      }
    }), 
    cesium()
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
