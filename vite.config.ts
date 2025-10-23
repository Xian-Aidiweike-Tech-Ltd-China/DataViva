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
        manualChunks: {
          'cesium': ['cesium'],
          'echarts': ['echarts'],
          'three': ['three'],
          'd3': ['d3']
        }
      }
    }
  },
  optimizeDeps: {
    include: ['cesium', 'echarts', 'three', 'd3']
  }
});
