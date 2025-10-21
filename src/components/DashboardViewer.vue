<template>
  <div class="dashboard-viewer">
    <div v-if="!dashboard" class="empty-state">
      <p>No dashboard loaded. Please load a dashboard configuration.</p>
      <button @click="loadExampleDashboard" class="btn btn-primary">
        Load Example Dashboard
      </button>
    </div>
    
    <div v-else class="dashboard-container">
      <!-- Background layer - covers entire dashboard -->
      <div 
        v-if="currentPage?.background"
        class="dashboard-background"
        :style="backgroundStyle"
      >
        <div class="background-plugin-container">
          <plugin-renderer
            :plugin-id="currentPage.background.pluginId || ''"
            :config="currentPage.background.config"
            :theme="dashboard?.theme"
            :allow-pointer-events="false"
            :key="`${currentPage.id}-background`"
            @plugin-event="handleBackgroundEvent"
          />
        </div>
      </div>
      
      <div class="dashboard-header">
        <h2>{{ dashboard.metadata.title }}</h2>
        <p v-if="dashboard.metadata.description">{{ dashboard.metadata.description }}</p>
      </div>
      
      <div class="dashboard-navigation">
        <button 
          v-for="page in dashboard.pages" 
          :key="page.id"
          @click="currentPageId = page.id"
          :class="['tab-button', { active: currentPageId === page.id }]"
        >
          {{ page.title }}
        </button>
      </div>
      
      <div class="dashboard-content">
        <component 
          v-if="currentPage"
          :is="getLayoutComponent(currentPage.layout.type)"
          :page="currentPage"
          :theme="dashboard?.theme"
          :key="currentPage.id"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useDashboardStore } from '@/stores/dashboard';
import GridLayout from '@/components/layout/GridLayout.vue';
import PluginRenderer from '@/components/PluginRenderer.vue';
import { eventBus } from '@/core/event-bus';
import type { DashboardConfig, PageConfig } from '@/types/dashboard';

const dashboardStore = useDashboardStore();
const currentPageId = ref<string>('');

const dashboard = computed<DashboardConfig | null>(() => dashboardStore.currentDashboard);
const currentPage = computed<PageConfig | undefined>(() => {
  if (!dashboard.value) return undefined;
  return dashboard.value.pages.find(page => page.id === currentPageId.value) || 
         dashboard.value.pages[0];
});

// Background style for full dashboard coverage
const backgroundStyle = computed(() => {
  if (!currentPage.value?.background) return {};
  
  return {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    zIndex: 1,
    pointerEvents: 'auto' as const,
  };
});

// Set the first page as default when dashboard loads
watch(() => dashboard.value, (newVal) => {
  if (newVal?.pages?.length) {
    currentPageId.value = newVal.navigation?.defaultPage || newVal.pages[0].id;
  }
}, { immediate: true });

// Handle page navigation events
const handlePageNavigation = (pageId: string) => {
  if (dashboard.value?.pages.some(p => p.id === pageId)) {
    currentPageId.value = pageId;
  }
};

const handleBackgroundEvent = (event: any) => {
  console.log('Background plugin event:', event);
  // Forward plugin events to the event bus
  eventBus.emit('background:plugin-event', event);
};

// Global event handler to catch events that might need to be forwarded to background
const handleGlobalEvent = (event: Event) => {
  // Check if the event target is not a panel or interactive element
  const target = event.target as HTMLElement;
  const isPanelElement = target.closest('.grid-item');
  const isInteractiveElement = target.closest('button, input, select, textarea, a, [role="button"], [tabindex]');
  
  // If the event is not on a panel or interactive element, forward it to background
  if (!isPanelElement && !isInteractiveElement) {
    const eventType = event.type;
    console.log(`Forwarding global ${eventType} event to background:`, event);
    eventBus.emit(`background:${eventType}`, event);
  }
};

eventBus.on('navigateToPage', handlePageNavigation);

// Layout component mapping
const getLayoutComponent = (layoutType: string) => {
  switch (layoutType) {
    case 'grid':
      return GridLayout;
    // Add more layout types as needed
    default:
      return GridLayout; // Default to grid layout
  }
};

// Example dashboard loading
const loadExampleDashboard = async () => {
  try {
    const exampleDashboard: DashboardConfig = {
      version: '1.0.0',
      metadata: {
        title: 'Example Dashboard',
        description: 'A sample dashboard to demonstrate the visualization platform',
        createdAt: new Date().toISOString(),
        author: 'System'
      },
      navigation: {
        type: 'tabs',
        position: 'top',
        defaultPage: 'overview'
      },
      pages: [
        {
          id: 'overview',
          title: 'Overview',
          layout: {
            type: 'grid',
            gridColumns: 12,
            gap: 16
          },
          plugins: [
            // Will be populated with example plugins
          ]
        }
      ]
    };
    
    dashboardStore.setDashboard(exampleDashboard);
  } catch (error) {
    console.error('Failed to load example dashboard:', error);
    // Show error to user
  }
};

// Add global event listeners for background interaction
onMounted(() => {
  // Add global event listeners to catch events that should be forwarded to background
  document.addEventListener('click', handleGlobalEvent, true);
  document.addEventListener('mousemove', handleGlobalEvent, true);
  document.addEventListener('mousedown', handleGlobalEvent, true);
  document.addEventListener('mouseup', handleGlobalEvent, true);
  document.addEventListener('wheel', handleGlobalEvent, true);
  document.addEventListener('keydown', handleGlobalEvent, true);
});

// Cleanup event listeners
onUnmounted(() => {
  eventBus.off('navigateToPage', handlePageNavigation);
  
  // Remove global event listeners
  document.removeEventListener('click', handleGlobalEvent, true);
  document.removeEventListener('mousemove', handleGlobalEvent, true);
  document.removeEventListener('mousedown', handleGlobalEvent, true);
  document.removeEventListener('mouseup', handleGlobalEvent, true);
  document.removeEventListener('wheel', handleGlobalEvent, true);
  document.removeEventListener('keydown', handleGlobalEvent, true);
});
</script>

<style scoped>
.dashboard-viewer {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.empty-state {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
  text-align: center;
  padding: 2rem;
  color: #666;
}

.dashboard-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  position: relative; /* Enable absolute positioning for background */
}

.dashboard-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1; /* Lower than panels */
  pointer-events: none; /* Allow events to pass through to plugin */
}

.background-plugin-container {
  width: 100%;
  height: 100%;
  pointer-events: auto; /* Allow plugin to receive events */
  z-index: 15; /* Higher than panels to ensure it can receive events */
}

.background-plugin-container * {
  pointer-events: auto; /* Ensure plugin can receive events */
}

.dashboard-header {
  padding: 0.5rem 1rem;
  background-color: var(--theme-headerBackgroundColor, rgba(255, 255, 255, 0.9));
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
  position: relative;
  z-index: 10; /* Ensure header appears above background */
  backdrop-filter: blur(10px); /* Add blur effect for better readability */
  pointer-events: none; /* Allow events to pass through */
}

.dashboard-header * {
  pointer-events: auto; /* Re-enable events for interactive elements */
}

.dashboard-header h2 {
  margin: 0 0 0.125rem 0;
  color:rgb(255, 255, 255);
  font-size: 1.1rem;
}

.dashboard-header p {
  margin: 0;
  color: #718096;
  font-size: 0.75rem;
}

.dashboard-navigation {
  display: flex;
  padding: 0 1rem;
  background-color: var(--theme-navigationBackgroundColor, rgba(247, 250, 252, 0.9));
  border-bottom: 1px solid var(--color-border);
  overflow-x: auto;
  flex-shrink: 0;
  position: relative;
  z-index: 10; /* Ensure navigation appears above background */
  backdrop-filter: blur(10px); /* Add blur effect for better readability */
  pointer-events: none; /* Allow events to pass through */
}

.dashboard-navigation * {
  pointer-events: auto; /* Re-enable events for interactive elements */
}

.tab-button {
  padding: 0.5rem 1rem;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  font-size: 0.8rem;
  color: #4a5568;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}

.tab-button:hover {
  color: #2b6cb0;
  background-color: #ebf8ff;
}

.tab-button.active {
  color: #2b6cb0;
  border-bottom-color: #2b6cb0;
  font-weight: 500;
}

.dashboard-content {
  flex: 1;
  overflow: auto;
  padding: 0.75rem 1rem;
  background-color: transparent; /* Make content area transparent to show background */
  position: relative;
  z-index: 5; /* Ensure content appears above background but below header/nav */
  pointer-events: none; /* Allow events to pass through */
}

/* Only re-enable events for specific interactive elements, not the grid layout */
.dashboard-content button,
.dashboard-content input,
.dashboard-content select,
.dashboard-content textarea,
.dashboard-content a,
.dashboard-content [role="button"],
.dashboard-content [tabindex] {
  pointer-events: auto; /* Re-enable events for interactive elements */
}

.btn {
  padding: 0.5rem 1rem;
  border-radius: 4px;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary {
  background-color: #4299e1;
  color: white;
  border: 1px solid #3182ce;
}

.btn-primary:hover {
  background-color: #3182ce;
}
</style>
