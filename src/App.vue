<template>
  <n-config-provider :theme-overrides="naiveThemeOverrides">
  <div id="app">
    <main class="app-main">
      <dashboard-viewer />
    </main>
    <!-- Modal portal container for teleporting modals outside the layout system -->
    <div id="modal-root"></div>
  </div>
  </n-config-provider>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue';
import { NConfigProvider } from 'naive-ui';
import DashboardViewer from './components/DashboardViewer.vue';
import { useDashboardStore } from '@/stores/dashboard';
import { corePlatform } from '@/core/platform/CorePlatform';
import { dashboardHotReloader } from '@/utils/dashboard-hot-reload';

const dashboardStore = useDashboardStore();

const DEBUG_DASHBOARD = import.meta.env.VITE_DEBUG_DASHBOARD === 'true';

function debugLog(...args: any[]) {
  if (DEBUG_DASHBOARD) {
    console.log(...args);
  }
}

const naiveThemeOverrides = computed(() => {
  const vars = dashboardStore.currentDashboard?.theme?.variables || {};
  const baseText = (vars as any).textColorBase || (vars as any).textColor;
  const secondaryText = (vars as any).textColor2 || (vars as any).textColorSecondary;
  const tertiaryText = (vars as any).textColor3 || (vars as any).textColorTertiary;

  if (!baseText && !secondaryText && !tertiaryText) return undefined;

  return {
    common: {
      ...(baseText ? { textColorBase: baseText, textColor1: baseText } : {}),
      ...(secondaryText ? { textColor2: secondaryText } : {}),
      ...(tertiaryText ? { textColor3: tertiaryText } : {})
    }
  };
});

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

const loadDemoDashboard = async (enableHotReload: boolean = true) => {
  try {
    // Load dashboard from configured URL
    // Supports both single-file and split-file modes (auto-detected)
    // Must be configured via environment variable: VITE_DASHBOARD_URL
    const dashboardUrl = import.meta.env.VITE_DASHBOARD_URL;

    debugLog('[App] loadDemoDashboard: resolved VITE_DASHBOARD_URL', {
      dashboardUrl,
      isDev: import.meta.env.DEV
    });
    
    if (!dashboardUrl) {
      throw new Error(
        'Dashboard URL not configured. Please set VITE_DASHBOARD_URL environment variable.\n' +
        'Examples:\n' +
        '  - Single file: VITE_DASHBOARD_URL=/demo-dashboard.json\n' +
        '  - Split files: VITE_DASHBOARD_URL=/demo-dashboard-split/\n' +
        '  - Custom: VITE_DASHBOARD_URL=/path/to/dashboard.json'
      );
    }
    
    // Detect mode for hot reload (auto-detect based on URL)
    let mode: 'auto' | 'single' | 'split' = 'auto';
    if (dashboardUrl.endsWith('/') || dashboardUrl.includes('manifest.json')) {
      mode = 'split';
    } else if (dashboardUrl.endsWith('.json')) {
      mode = 'single';
    }
    
    await dashboardStore.loadDashboardFromUrl(dashboardUrl, mode);
    
    // Start hot reload if enabled
    debugLog('[App] Hot reload check:', {
      enableHotReload,
      hasHotReloader: !!dashboardHotReloader,
      isDev: import.meta.env.DEV,
      isProd: import.meta.env.PROD,
      mode
    });
    
    if (enableHotReload && dashboardHotReloader) {
      debugLog('[App] Starting hot reload watcher...');
      dashboardHotReloader.startWatching(
        dashboardUrl,
        mode,
        async (dashboard) => {
          // Reload callback: update the dashboard store
          // Skip localStorage during hot reload to prevent flicker
          // Mark as hot reload so data sources can be properly cleaned up
          // Extract validation warnings from dashboard object
          try {
            const warnings = (dashboard as any).__validationWarnings || [];
            delete (dashboard as any).__validationWarnings;
            await dashboardStore.setDashboard(dashboard, true, true, warnings);
            debugLog('[App] Dashboard hot-reloaded');
          } catch (err) {
            console.warn('[App] Dashboard hot-reload handler failed:', err);
          }
        }
      );
    } else {
      console.warn('[App] Hot reload not started:', {
        enableHotReload,
        hasHotReloader: !!dashboardHotReloader
      });
    }
  } catch (err) {
    console.error('❌ Failed to load dashboard:', err);
    if (err instanceof Error && err.message.includes('not configured')) {
      // Show user-friendly error message
      console.error('\n📝 Configuration Required:\n' + err.message);
    }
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

onUnmounted(() => {
  // Stop hot reload when component is unmounted
  if (dashboardHotReloader) {
    dashboardHotReloader.stopWatching();
  }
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
