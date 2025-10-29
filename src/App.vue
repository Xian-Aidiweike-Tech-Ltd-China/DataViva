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
    // Load the demo dashboard from public folder
    const response = await fetch('/demo-dashboard.json');
    if (!response.ok) {
      throw new Error(`Failed to load dashboard: ${response.statusText}`);
    }

    const dashboardConfig = await response.json();
    
    dashboardStore.setDashboard(dashboardConfig);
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
  z-index: 1000; /* Base z-index for modal layer */
}

.app-main {
  flex: 1;
  overflow: hidden;
  background-color: var(--theme-backgroundColor, #f7fafc);
}
</style>
