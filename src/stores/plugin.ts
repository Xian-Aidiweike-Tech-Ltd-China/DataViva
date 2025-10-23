import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { pluginLoader } from '@/core/plugin-system/plugin-loader';
import { pluginRegistry } from '@/core/plugin-system/registry';
import type { PluginMetadata } from '@/types/plugin';
// import type { PluginCategory } from '@/types/plugin-manifest';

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
        category: 'visualization' as const,
        // entry: 'echarts.plugin',
        capabilities: ['chart', 'map'],
        // platformVersion: '1.0.0'
      },
      {
        id: 'table',
        name: 'Table Plugin',
        description: 'Data table with sorting and filtering',
        type: 'visualization' as const,
        version: '1.0.0',
        author: 'Visualization Platform Team',
        category: 'visualization' as const,
        // entry: 'table.plugin',
        capabilities: ['table', 'data-display'],
        // platformVersion: '1.0.0'
      },
      {
        id: 'panel',
        name: 'Panel Plugin',
        description: 'Custom content panels',
        type: 'visualization' as const,
        version: '1.0.0',
        author: 'Visualization Platform Team',
        category: 'visualization' as const,
        // entry: 'panel.plugin',
        capabilities: ['panel', 'content-display'],
        // platformVersion: '1.0.0'
      },
      {
        id: 'gis-plugin',
        name: 'GIS Plugin',
        description: 'Advanced GIS and 3D mapping visualization with CesiumJS',
        type: 'visualization' as const,
        version: '1.0.0',
        author: 'Visualization Platform Team',
        category: 'visualization' as const,
        // entry: 'gis-plugin.plugin',
        capabilities: ['render', 'update', 'resize', '3d', 'geospatial', 'interactive'],
        // platformVersion: '1.0.0'
      }
    ] as PluginMetadata[];
  });

  // Actions
  async function loadPlugin(pluginId: string) {
    console.log(`🔍 [PluginStore] Starting loadPlugin for: ${pluginId}`);
    
    if (plugins.value[pluginId]?.loaded) {
      console.log(`✅ [PluginStore] Plugin ${pluginId} already loaded`);
      return true;
    }

    loading.value[pluginId] = true;
    error.value[pluginId] = null;

    try {
      console.log(`🔍 [PluginStore] Looking for plugin metadata: ${pluginId}`);
      const pluginMeta = availablePlugins.value.find((p: PluginMetadata) => p.id === pluginId);
      if (!pluginMeta) {
        console.error(`❌ [PluginStore] Plugin ${pluginId} not found in availablePlugins`);
        console.log(`📋 [PluginStore] Available plugins:`, availablePlugins.value.map(p => p.id));
        throw new Error(`Plugin ${pluginId} not found`);
      }
      console.log(`✅ [PluginStore] Found plugin metadata:`, pluginMeta);

      // Load the plugin class directly
      console.log(`🔍 [PluginStore] Loading plugin class for: ${pluginId}`);
      const PluginClass = await pluginLoader.loadPlugin(pluginId);
      console.log(`📦 [PluginStore] Plugin class result:`, typeof PluginClass, PluginClass);
      
      if (PluginClass) {
        console.log(`🔍 [PluginStore] Creating plugin instance for: ${pluginId}`);
        const instance = new PluginClass();
        console.log(`📦 [PluginStore] Plugin instance created:`, typeof instance, instance);
        
        // Register the plugin in the registry
        console.log(`🔍 [PluginStore] Registering plugin in registry: ${pluginId}`);
        console.log(`📋 [PluginStore] Plugin metadata for registration:`, pluginMeta);
        // Convert PluginMetadata to PluginManifest
        const manifest = {
          ...pluginMeta,
          entry: `${pluginId}.plugin`, // Add required entry field
          platformVersion: '1.0.0', // Add required platformVersion field
          category: pluginMeta.category || 'visualization' as const, // Ensure category is defined
          dependencies: pluginMeta.dependencies ? 
            Object.fromEntries(pluginMeta.dependencies.map(dep => [dep, 'latest'])) : 
            undefined
        };
        const registered = await pluginRegistry.register(manifest, () => Promise.resolve(instance));
        console.log(`📦 [PluginStore] Plugin registration result:`, registered);
        
        if (registered) {
          plugins.value[pluginId] = {
            instance,
            metadata: pluginMeta,
            loaded: true,
            error: null
          };
          console.log(`✅ [PluginStore] Plugin ${pluginId} loaded and registered successfully`);
          return true;
        } else {
          console.error(`❌ [PluginStore] Plugin ${pluginId} registration failed`);
        }
      } else {
        console.error(`❌ [PluginStore] Failed to load plugin class for: ${pluginId}`);
      }
      return false;
    } catch (err) {
      const errorMsg = err instanceof Error ? err : new Error('Failed to load plugin');
      error.value[pluginId] = errorMsg;
      console.error(`❌ [PluginStore] Error loading plugin ${pluginId}:`, errorMsg);
      console.error(`📋 [PluginStore] Error stack:`, errorMsg.stack);
      return false;
    } finally {
      loading.value[pluginId] = false;
    }
  }

  async function unloadPlugin(pluginId: string) {
    if (!plugins.value[pluginId]) return false;

    try {
      await pluginRegistry.unregister(pluginId);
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
