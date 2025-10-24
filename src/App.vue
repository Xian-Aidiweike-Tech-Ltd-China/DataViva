<template>
  <div id="app">
    <main class="app-main">
      <dashboard-viewer />
    </main>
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
  console.log('🎨 Applying theme variables:', themeVariables);

  Object.entries(themeVariables).forEach(([key, value]) => {
    if (typeof value === 'string' && value.startsWith('#')) {
      const cssVarName = `--theme-${key}`;
      root.style.setProperty(cssVarName, value);
      console.log(`✅ Applied ${cssVarName} = ${value}`);
    }
  });
};

// Watch for dashboard changes to apply theme
watch(() => dashboardStore.currentDashboard, (newDashboard) => {
  if (newDashboard?.theme?.variables) {
    console.log('Applying dashboard theme:', newDashboard.theme.name);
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
    console.log('📊 Demo dashboard config loaded:', dashboardConfig);
    console.log('📊 First page plugins:', dashboardConfig.pages?.[0]?.plugins?.slice(0, 3));
    console.log('📊 Data sources available:', Object.keys(dashboardConfig.dataSources || {}));
    
    // Debug: Check data source configurations
    dashboardConfig.pages?.forEach((page: any) => {
      page.plugins?.forEach((plugin: any) => {
        console.log(`[App] Plugin ${plugin.pluginId} dataSource:`, plugin.dataSource);
        if (plugin.dataSource) {
          console.log(`[App] Plugin ${plugin.pluginId} dataSource details:`, plugin.dataSource);
          // Check if data source exists in dataSources section
          if (typeof plugin.dataSource === 'string' && dashboardConfig.dataSources) {
            const resolvedDataSource = dashboardConfig.dataSources[plugin.dataSource];
            console.log(`[App] Resolved data source for ${plugin.pluginId}:`, resolvedDataSource);
          }
        }
      });
    });
    
    dashboardStore.setDashboard(dashboardConfig);

    console.log('✅ Demo dashboard loaded successfully');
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
  margin: 0;
  padding: 0;
}

.app-main {
  flex: 1;
  overflow: hidden;
  background-color: var(--theme-backgroundColor, #f7fafc);
}
</style>
