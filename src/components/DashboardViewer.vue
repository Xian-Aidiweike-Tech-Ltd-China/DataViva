<template>
  <div class="dashboard-viewer">
    <div v-if="!dashboard" class="empty-state">
      <p>No dashboard loaded. Please load a dashboard configuration.</p>
      <button @click="loadExampleDashboard" class="btn btn-primary">
        Load Example Dashboard
      </button>
    </div>
    
    <div v-else class="dashboard-container">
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

// Cleanup event listeners
onUnmounted(() => {
  eventBus.off('navigateToPage', handlePageNavigation);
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
}

.dashboard-header {
  padding: 0.5rem 1rem;
  background-color: var(--theme-headerBackgroundColor, #fff);
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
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
  background-color: var(--theme-navigationBackgroundColor, #f7fafc);
  border-bottom: 1px solid var(--color-border);
  overflow-x: auto;
  flex-shrink: 0;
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
  background-color: var(--theme-contentBackgroundColor, #f8fafc);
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
