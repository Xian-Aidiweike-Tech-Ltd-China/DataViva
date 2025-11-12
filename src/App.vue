<template>
  <div id="app">
    <main class="app-main">
      <dashboard-viewer />
    </main>
    <!-- Modal portal container for teleporting modals outside the layout system -->
    <div id="modal-root"></div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, watch } from 'vue';
import DashboardViewer from './components/DashboardViewer.vue';
import { useDashboardStore } from '@/stores/dashboard';
import { corePlatform } from '@/core/platform/CorePlatform';

const dashboardStore = useDashboardStore();

// Theme application function
const applyTheme = (themeVariables: Record<string, any>) => {
  const root = document.documentElement;

  Object.entries(themeVariables).forEach(([key, value]) => {
    if (typeof value === 'string' && value.startsWith('#')) {
      const cssVarName = `--theme-${key}`;
      root.style.setProperty(cssVarName, value);
    }
  });
};

// Watch for dashboard changes to apply theme
watch(() => dashboardStore.currentDashboard, (newDashboard) => {
  if (newDashboard?.theme?.variables) {
    applyTheme(newDashboard.theme.variables);
  }
}, { immediate: true });

const loadDemoDashboard = async () => {
  try {
    // Load dashboard from configured URL or default
    // Supports both single-file and split-file modes (auto-detected)
    // Can be configured via environment variable: VITE_DASHBOARD_URL
    const dashboardUrl = import.meta.env.VITE_DASHBOARD_URL || '/demo-dashboard.json';
    await dashboardStore.loadDashboardFromUrl(dashboardUrl, 'auto');
  } catch (err) {
    console.error('❌ Failed to load demo dashboard:', err);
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
  margin: 0;
  padding: 0;
  position: relative;
}

/* Modal root container - separate layer for modals */
#modal-root {
  position: relative;
}

.app-main {
  flex: 1;
  overflow: hidden;
  background-color: var(--theme-backgroundColor, #f7fafc);
}
</style>
