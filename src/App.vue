<template>
  <div id="app">
    <div v-if="showControls" class="dashboard-controls">
      <button @click="toggleFullscreen" class="btn-control">
        {{ isFullscreen ? '🗗 Exit Fullscreen' : '🗖 Enter Fullscreen' }}
      </button>
      <button @click="loadDemoDashboard" class="btn-control">
        🔄 Reload Demo
      </button>
      <button @click="reloadTheme" class="btn-control">
        🎨 Reload Theme
      </button>
      <div v-if="loading" class="loading-indicator">
        <span class="spinner"></span> Loading...
      </div>
      <div v-if="error" class="error-message">
        ⚠️ {{ error }}
      </div>
    </div>

    <main class="app-main">
      <dashboard-viewer />
    </main>

    <!-- Debug theme variables -->
    <div v-if="showControls" class="theme-debug">
      <div class="debug-item">
        <strong>Background:</strong>
        <div class="color-preview" :style="{ backgroundColor: backgroundColor }"></div>
        <span>{{ backgroundColor }}</span>
      </div>
      <div class="debug-item">
        <strong>Cards:</strong>
        <div class="color-preview" :style="{ backgroundColor: cardBackgroundColor }"></div>
        <span>{{ cardBackgroundColor }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import DashboardViewer from './components/DashboardViewer.vue';
import { useDashboardStore } from '@/stores/dashboard';
import { corePlatform } from '@/core/platform/CorePlatform';

const dashboardStore = useDashboardStore();
const loading = ref(false);
const error = ref<string | null>(null);
const showControls = ref(true);
const isFullscreen = ref(false);

// Reactive theme variable values for debugging
const backgroundColor = ref('#f7fafc');
const cardBackgroundColor = ref('#ffffff');

// Function to update theme debug values
const updateThemeDebug = () => {
  const root = document.documentElement;
  const computedStyle = getComputedStyle(root);
  backgroundColor.value = computedStyle.getPropertyValue('--theme-backgroundColor').trim() || '#f7fafc';
  cardBackgroundColor.value = computedStyle.getPropertyValue('--theme-cardBackgroundColor').trim() || '#ffffff';
};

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

  // Update debug values after applying theme
  setTimeout(updateThemeDebug, 10);

  // Force a style recalculation
  document.body.style.display = 'none';
  document.body.offsetHeight; // Trigger reflow
  document.body.style.display = '';
  console.log('🔄 Forced style recalculation');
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

const reloadTheme = () => {
  const currentDashboard = dashboardStore.currentDashboard;
  if (currentDashboard?.theme?.variables) {
    console.log('🔄 Manually reloading theme');
    applyTheme(currentDashboard.theme.variables);
  } else {
    console.log('⚠️ No theme variables found to reload');
  }
};

const toggleFullscreen = () => {
  const element = document.documentElement;

  if (!isFullscreen.value) {
    // Enter fullscreen
    if (element.requestFullscreen) {
      element.requestFullscreen();
    } else if ((element as any).webkitRequestFullscreen) {
      (element as any).webkitRequestFullscreen();
    } else if ((element as any).mozRequestFullScreen) {
      (element as any).mozRequestFullScreen();
    } else if ((element as any).msRequestFullscreen) {
      (element as any).msRequestFullscreen();
    }
  } else {
    // Exit fullscreen
    if (document.exitFullscreen) {
      document.exitFullscreen();
    } else if ((document as any).webkitExitFullscreen) {
      (document as any).webkitExitFullscreen();
    } else if ((document as any).mozCancelFullScreen) {
      (document as any).mozCancelFullScreen();
    } else if ((document as any).msExitFullscreen) {
      (document as any).msExitFullscreen();
    }
  }
};

// Listen for fullscreen changes
const handleFullscreenChange = () => {
  isFullscreen.value = !!(
    document.fullscreenElement ||
    (document as any).webkitFullscreenElement ||
    (document as any).mozFullScreenElement ||
    (document as any).msFullscreenElement
  );

  // Hide controls in fullscreen mode
  showControls.value = !isFullscreen.value;
};

onMounted(async () => {
  // Add fullscreen event listeners
  document.addEventListener('fullscreenchange', handleFullscreenChange);
  document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
  document.addEventListener('mozfullscreenchange', handleFullscreenChange);
  document.addEventListener('MSFullscreenChange', handleFullscreenChange);

  // Check for fullscreen URL parameter (for monitoring displays)
  const urlParams = new URLSearchParams(window.location.search);
  const autoFullscreen = urlParams.get('fullscreen') === 'true';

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

  // Auto-enter fullscreen if requested
  if (autoFullscreen) {
    setTimeout(() => {
      toggleFullscreen();
    }, 1000); // Small delay to ensure dashboard is rendered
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
}

.dashboard-controls {
  position: fixed;
  top: 10px;
  right: 10px;
  z-index: 10000;
  display: flex;
  gap: 0.5rem;
  align-items: center;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(10px);
  border-radius: 8px;
  padding: 0.5rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.btn-control {
  padding: 0.4rem 0.8rem;
  border: none;
  border-radius: 6px;
  background-color: rgba(255, 255, 255, 0.1);
  color: white;
  cursor: pointer;
  transition: all 0.2s;
  font-weight: 500;
  font-size: 0.85rem;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);

  &:hover {
    background-color: rgba(255, 255, 255, 0.2);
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
  background-color: var(--theme-backgroundColor, #f7fafc);
}

/* Fullscreen styles */
:fullscreen {
  background-color: var(--theme-backgroundColor, #f7fafc) !important;
}

:fullscreen #app {
  height: 100vh !important;
}

:fullscreen .dashboard-controls {
  display: none !important;
}

:fullscreen .app-main {
  height: 100vh !important;
}

/* Webkit browsers */
:-webkit-full-screen {
  background-color: var(--theme-backgroundColor, #f7fafc) !important;
}

:-webkit-full-screen #app {
  height: 100vh !important;
}

:-webkit-full-screen .dashboard-controls {
  display: none !important;
}

:-webkit-full-screen .app-main {
  height: 100vh !important;
}

.theme-debug {
  position: fixed;
  bottom: 10px;
  left: 10px;
  background: rgba(0, 0, 0, 0.9);
  color: white;
  padding: 10px;
  border-radius: 8px;
  font-size: 12px;
  z-index: 10000;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.debug-item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.debug-item:last-child {
  margin-bottom: 0;
}

.color-preview {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

/* Mozilla browsers */
:-moz-full-screen {
  background-color: var(--theme-backgroundColor, #f7fafc) !important;
}

:-moz-full-screen #app {
  height: 100vh !important;
}

:-moz-full-screen .dashboard-controls {
  display: none !important;
}

:-moz-full-screen .app-main {
  height: 100vh !important;
}
</style>
