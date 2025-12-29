<template>
  <div class="dashboard-editor">
    <div class="editor-header">
      <h2>Dashboard Editor</h2>
      <div class="editor-actions">
        <button class="btn btn-secondary" @click="addNewPage">
          Add Page
        </button>
        <button class="btn btn-primary" @click="saveDashboard">
          Save Dashboard
        </button>
      </div>
    </div>

    <div class="editor-content">
      <div class="editor-sidebar">
        <div class="sidebar-section">
          <h3>Dashboard Settings</h3>
          <div class="form-group">
            <label>Title:</label>
            <input
              v-model="dashboardConfig.metadata.title"
              type="text"
              placeholder="Dashboard Title"
            />
          </div>
          <div class="form-group">
            <label>Description:</label>
            <textarea
              v-model="dashboardConfig.metadata.description"
              placeholder="Dashboard Description"
              rows="3"
            />
          </div>
        </div>

        <div class="sidebar-section">
          <h3>Pages</h3>
          <div class="pages-list">
            <div
              v-for="page in dashboardConfig.pages"
              :key="page.id"
              class="page-item"
              :class="{ active: selectedPageId === page.id }"
              @click="selectPage(page.id)"
            >
              {{ page.title }}
              <button
                class="btn-remove"
                @click.stop="removePage(page.id)"
              >
                ×
              </button>
            </div>
          </div>
        </div>

        <div class="sidebar-section">
          <h3>Available Plugins</h3>
          <div class="plugins-list">
            <div
              v-for="plugin in availablePlugins"
              :key="plugin.id"
              class="plugin-item"
              @click="addPluginToCurrentPage(plugin)"
            >
              <div class="plugin-icon">{{ plugin.icon }}</div>
              <div class="plugin-info">
                <div class="plugin-name">{{ plugin.name }}</div>
                <div class="plugin-description">{{ plugin.description }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="editor-main">
        <div v-if="selectedPage" class="page-editor">
          <div class="page-header">
            <h3>Editing: {{ selectedPage.title }}</h3>
            <div class="page-actions">
              <div class="form-group">
                <label>Page Title:</label>
                <input
                  v-model="selectedPage.title"
                  type="text"
                  placeholder="Page Title"
                />
              </div>
              <div class="form-group">
                <label>Layout Type:</label>
                <select v-model="selectedPage.layout?.type">
                  <option value="grid">Grid</option>
                  <option value="flex">Flex</option>
                </select>
              </div>
            </div>
          </div>

          <div class="page-plugins">
            <div class="plugins-grid">
              <div
                v-for="(plugin, index) in ((selectedPage.children || []) as any[])"
                :key="index"
                class="plugin-instance"
              >
                <div class="plugin-header">
                  <span class="plugin-title">{{ plugin.pluginId || plugin.pluginType || plugin.type || 'plugin' }}</span>
                  <button
                    class="btn-remove"
                    @click="removePluginFromCurrentPage(index)"
                  >
                    ×
                  </button>
                </div>
                <div class="plugin-config">
                  <!-- Plugin configuration would go here -->
                  <pre>{{ JSON.stringify(plugin, null, 2) }}</pre>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="no-selection">
          <p>Select a page to start editing</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useDashboardStore } from '@/stores/dashboard';
import type { PageConfig, PluginType } from '@/types/dashboard';

const dashboardStore = useDashboardStore();
const selectedPageId = ref<string | null>(null);

// Mock available plugins for demo
const availablePlugins = ref([
  {
    id: 'echarts',
    name: 'ECharts',
    description: 'Interactive charts and graphs',
    icon: '📊',
    type: 'echarts'
  },
  {
    id: 'gis',
    name: 'GIS Map',
    description: 'Geographic information system',
    icon: '🗺️',
    type: 'map'
  },
  {
    id: 'table',
    name: 'Data Table',
    description: 'Sortable and filterable tables',
    icon: '📋',
    type: 'table'
  },
  {
    id: 'panel',
    name: 'Panel',
    description: 'Custom content panels',
    icon: '📱',
    type: 'panel'
  }
]);

// Dashboard configuration
const dashboardConfig = computed({
  get: () => dashboardStore.currentDashboard || {
    version: '0.1.0',
    metadata: {
      title: 'New Dashboard',
      description: '',
      createdAt: new Date().toISOString(),
      author: 'User'
    },
    navigation: {
      type: 'tabs',
      position: 'top',
      defaultPage: 'page-1'
    },
    pages: [
      {
        id: 'page-1',
        title: 'Page 1',
        layout: {
          type: 'grid',
          gridColumns: 12,
          gap: 16
        },
        children: []
      }
    ]
  },
  set: (value) => {
    dashboardStore.setDashboard(value, false, false, []);
  }
});

const selectedPage = computed(() =>
  dashboardConfig.value.pages.find(p => p.id === selectedPageId.value) || null
);

const selectPage = (pageId: string) => {
  selectedPageId.value = pageId;
};

const addNewPage = () => {
  const newPage: PageConfig = {
    id: `page-${Date.now()}`,
    title: 'New Page',
    layout: {
      type: 'grid',
      gridColumns: 12,
      gap: 16
    },
    children: []
  };

  dashboardConfig.value.pages.push(newPage);
  selectedPageId.value = newPage.id;
};

const removePage = (pageId: string) => {
  const index = dashboardConfig.value.pages.findIndex(p => p.id === pageId);
  if (index > -1) {
    dashboardConfig.value.pages.splice(index, 1);
    if (selectedPageId.value === pageId) {
      selectedPageId.value = dashboardConfig.value.pages[0]?.id || null;
    }
  }
};

const addPluginToCurrentPage = (plugin: any) => {
  if (!selectedPage.value) return;

  const newPlugin = {
    id: `${plugin.id}-${Date.now()}`,
    type: undefined as PluginType | undefined, // Deprecated: type is optional, use pluginId instead
    pluginId: plugin.id,
    title: plugin.name,
    position: {
      x: 0,
      y: 0,
      w: 6,
      h: 4
    },
    config: {}
  };

  if (!selectedPage.value.children) {
    selectedPage.value.children = [];
  }
  (selectedPage.value.children as any[]).push({
    ...newPlugin,
    type: 'plugin',
    pluginType: plugin.id
  });
};

const removePluginFromCurrentPage = (pluginIndex: number) => {
  if (selectedPage.value && selectedPage.value.children) {
    (selectedPage.value.children as any[]).splice(pluginIndex, 1);
  }
};

const saveDashboard = () => {
  // Save logic would go here
  // You could save to localStorage, send to API, etc.
};

// Initialize with first page selected if available
onMounted(() => {
  if (dashboardConfig.value.pages.length > 0 && !selectedPageId.value) {
    selectedPageId.value = dashboardConfig.value.pages[0].id;
  }
});
</script>

<style scoped>
.dashboard-editor {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: var(--color-bg-secondary);
}

.editor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background-color: var(--color-bg-card);
  border-bottom: 1px solid var(--color-border);
}

.editor-header h2 {
  margin: 0;
  color: var(--color-text-primary);
}

.editor-actions {
  display: flex;
  gap: 0.5rem;
}

.editor-content {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.editor-sidebar {
  width: 300px;
  background-color: var(--color-bg-card);
  border-right: 1px solid var(--color-border);
  overflow-y: auto;
  padding: 1rem;
}

.sidebar-section {
  margin-bottom: 2rem;
}

.sidebar-section h3 {
  margin: 0 0 1rem 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-text-primary);
}

.pages-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.page-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.page-item:hover {
  background-color: var(--color-bg-tertiary);
}

.page-item.active {
  background-color: var(--color-primary);
  color: white;
  border-color: var(--color-primary);
}

.btn-remove {
  background: none;
  border: none;
  color: inherit;
  font-size: 1.2rem;
  cursor: pointer;
  padding: 0;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.plugins-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.plugin-item {
  display: flex;
  align-items: center;
  padding: 0.75rem;
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.plugin-item:hover {
  background-color: var(--color-bg-tertiary);
  border-color: var(--color-primary);
}

.plugin-icon {
  font-size: 1.5rem;
  margin-right: 0.75rem;
}

.plugin-info {
  flex: 1;
}

.plugin-name {
  font-weight: 500;
  color: var(--color-text-primary);
}

.plugin-description {
  font-size: 0.8rem;
  color: var(--color-text-secondary);
}

.editor-main {
  flex: 1;
  overflow: auto;
  padding: 1rem;
}

.page-editor {
  background-color: var(--color-bg-card);
  border-radius: 8px;
  padding: 1rem;
  height: 100%;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--color-border);
}

.page-header h3 {
  margin: 0;
  color: var(--color-text-primary);
}

.page-actions {
  display: flex;
  gap: 1rem;
  align-items: end;
}

.plugins-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
}

.plugin-instance {
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: 4px;
  overflow: hidden;
}

.plugin-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  background-color: var(--color-bg-tertiary);
  border-bottom: 1px solid var(--color-border);
}

.plugin-title {
  font-weight: 500;
  color: var(--color-text-primary);
}

.plugin-config {
  padding: 1rem;
}

.plugin-config pre {
  background-color: var(--color-bg-input);
  padding: 0.5rem;
  border-radius: 4px;
  font-size: 0.8rem;
  overflow: auto;
  margin: 0;
}

.no-selection {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--color-text-secondary);
  font-style: italic;
}

/* Responsive design */
@media (max-width: 768px) {
  .editor-content {
    flex-direction: column;
  }

  .editor-sidebar {
    width: 100%;
    max-height: 300px;
  }

  .page-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .plugins-grid {
    grid-template-columns: 1fr;
  }
}
</style>
