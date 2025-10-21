import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { pluginLoader, pluginRegistry } from '@/core/plugin-system/loader';
import type { PluginMetadata } from '@/types/plugin';

interface PluginState {
  [key: string]: {
    instance: any;
    metadata: PluginMetadata;
    loaded: boolean;
    error: Error | null;
  };
}

export const usePluginStore = defineStore('plugin', () => {
  // Plugin registry state
  const plugins = ref<PluginState>({});
  const loading = ref<Record<string, boolean>>({});
  const error = ref<Record<string, Error | null>>({});

  // Computed properties
  const loadedPlugins = computed(() =>
    Object.entries(plugins.value)
      .filter(([_, { loaded }]) => loaded)
      .map(([id, data]) => ({
        id,
        name: data.metadata.name,
        description: data.metadata.description,
        type: data.metadata.type,
        version: data.metadata.version,
        author: data.metadata.author,
        capabilities: data.metadata.capabilities,
        instance: data.instance
      }))
  );

  const availablePlugins = computed(() => {
    // This would come from a plugin discovery mechanism in a real app
    return [
      {
        id: 'echarts',
        name: 'ECharts',
        description: 'Powerful charting and visualization library',
        type: 'visualization' as const,
        version: '5.4.0',
        author: 'Apache ECharts',
        capabilities: ['chart', 'map']
      },
      {
        id: 'table',
        name: 'Table Plugin',
        description: 'Data table with sorting and filtering',
        type: 'visualization' as const,
        version: '1.0.0',
        author: 'Visualization Platform Team',
        capabilities: ['table', 'data-display']
      },
      {
        id: 'panel',
        name: 'Panel Plugin',
        description: 'Custom content panels',
        type: 'visualization' as const,
        version: '1.0.0',
        author: 'Visualization Platform Team',
        capabilities: ['panel', 'content-display']
      },
      {
        id: 'gis-plugin',
        name: 'GIS Plugin',
        description: 'Advanced GIS and 3D mapping visualization with CesiumJS',
        type: 'visualization' as const,
        version: '1.0.0',
        author: 'Visualization Platform Team',
        capabilities: ['render', 'update', 'resize', '3d', 'geospatial', 'interactive']
      }
    ] as PluginMetadata[];
  });

  // Actions
  async function loadPlugin(pluginId: string) {
    if (plugins.value[pluginId]?.loaded) {
      return true;
    }

    loading.value[pluginId] = true;
    error.value[pluginId] = null;

    try {
      const pluginMeta = availablePlugins.value.find((p: PluginMetadata) => p.id === pluginId);
      if (!pluginMeta) {
        throw new Error(`Plugin ${pluginId} not found`);
      }

      // Create a plugin package that matches what the loader expects
      const pluginPackage = {
        manifest: {
          id: pluginMeta.id,
          name: pluginMeta.name,
          version: pluginMeta.version,
          type: pluginMeta.type,
          description: pluginMeta.description,
          author: pluginMeta.author,
          entry: `${pluginId}.plugin`,
          capabilities: pluginMeta.capabilities,
          platformVersion: '1.0.0'
        },
        assets: {},
        scripts: [],
        styles: []
      };

      const loaded = await pluginLoader.loadPlugin(pluginPackage);
      if (loaded) {
        const instance = pluginRegistry.getPlugin(pluginId);
        if (instance) {
          plugins.value[pluginId] = {
            instance,
            metadata: pluginMeta,
            loaded: true,
            error: null
          };
        }
      }
      return loaded;
    } catch (err) {
      const errorMsg = err instanceof Error ? err : new Error('Failed to load plugin');
      error.value[pluginId] = errorMsg;
      console.error(`Error loading plugin ${pluginId}:`, errorMsg);
      return false;
    } finally {
      loading.value[pluginId] = false;
    }
  }

  async function unloadPlugin(pluginId: string) {
    if (!plugins.value[pluginId]) return false;

    try {
      await pluginLoader.unloadPlugin(pluginId);
      delete plugins.value[pluginId];
      return true;
    } catch (err) {
      console.error(`Error unloading plugin ${pluginId}:`, err);
      return false;
    }
  }

  function getPlugin(pluginId: string) {
    return plugins.value[pluginId]?.instance;
  }

  function getPluginMetadata(pluginId: string) {
    return plugins.value[pluginId]?.metadata;
  }

  // Initialize the store
  async function initialize() {
    // Preload essential plugins
    await Promise.all([
      loadPlugin('echarts'),
      loadPlugin('table'),
      loadPlugin('panel')
    ]);
  }

  // Initialize the store
  initialize();

  return {
    // State
    plugins,
    loading,
    error,

    // Computed
    loadedPlugins,
    availablePlugins,

    // Actions
    loadPlugin,
    unloadPlugin,
    getPlugin,
    getPluginMetadata,
  };
});
