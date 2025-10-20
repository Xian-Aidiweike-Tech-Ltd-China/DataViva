<template>
  <div id="app">
    <header class="app-header">
      <h1>🏭 Factory Production Dashboard</h1>
      <div class="header-actions">
        <button @click="loadDemoDashboard" class="btn-reload">
          🔄 Reload Demo
        </button>
        <div v-if="loading" class="loading-indicator">
          <span class="spinner"></span> Loading...
        </div>
        <div v-if="error" class="error-message">
          ⚠️ {{ error }}
        </div>
      </div>
    </header>
    
    <main class="app-main">
      <dashboard-viewer />
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import DashboardViewer from './components/DashboardViewer.vue';
import { useDashboardStore } from '@/stores/dashboard';
import { corePlatform } from '@/core/platform/CorePlatform';

const dashboardStore = useDashboardStore();
const loading = ref(false);
const error = ref<string | null>(null);

const loadDemoDashboard = async () => {
  try {
    loading.value = true;
    error.value = null;
    
    // Load the demo dashboard from public folder
    const response = await fetch('/demo-dashboard.json');
    if (!response.ok) {
      throw new Error(`Failed to load dashboard: ${response.statusText}`);
    }
    
    const dashboardConfig = await response.json();
    dashboardStore.setDashboard(dashboardConfig);
    
    console.log('✅ Demo dashboard loaded successfully');
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to load dashboard';
    console.error('❌ Failed to load demo dashboard:', err);
  } finally {
    loading.value = false;
  }
};

onMounted(async () => {
  // Wait for platform to be ready before loading dashboard
  const checkPlatformReady = () => {
    return new Promise<void>((resolve) => {
      const checkInterval = setInterval(() => {
        const status = corePlatform.getStatus();
        if (status.initialized) {
          clearInterval(checkInterval);
          console.log('✅ Platform ready, loading dashboard...');
          resolve();
        }
      }, 100);
    });
  };

  await checkPlatformReady();
  await loadDemoDashboard();
});
</script>

<style lang="scss">
#app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  font-family: Arial, sans-serif;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 1.5rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  z-index: 100;
  min-height: 50px;

  h1 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
}

.header-actions {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.btn-reload {
  padding: 0.4rem 0.8rem;
  border: none;
  border-radius: 6px;
  background-color: rgba(255, 255, 255, 0.2);
  color: white;
  cursor: pointer;
  transition: all 0.2s;
  font-weight: 500;
  font-size: 0.85rem;
  backdrop-filter: blur(10px);

  &:hover {
    background-color: rgba(255, 255, 255, 0.3);
    transform: translateY(-1px);
  }

  &:active {
    transform: translateY(0);
  }
}

.loading-indicator {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.9);
}

.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.error-message {
  padding: 0.4rem 0.8rem;
  background-color: rgba(245, 101, 101, 0.9);
  border-radius: 4px;
  font-size: 0.85rem;
}

.app-main {
  flex: 1;
  overflow: hidden;
  background-color: #f7fafc;
}
</style>
