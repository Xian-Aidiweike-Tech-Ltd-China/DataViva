import { eventBus } from '@/core/event-bus';
import { pluginLoader } from '@/core/plugin-system';
import { usePluginStore } from '@/stores/plugin';
import { hotReloader } from '@/core/hot-reload/HotReloader';

export interface CorePlatformConfig {
  enableHotReload?: boolean;
  enableMonitoring?: boolean;
  logLevel?: 'debug' | 'info' | 'warn' | 'error';
}

export class CorePlatform {
  private config: CorePlatformConfig;
  private initialized = false;
  private monitoringInterval?: number;

  constructor(config: CorePlatformConfig = {}) {
    this.config = {
      enableHotReload: false,
      enableMonitoring: true,
      logLevel: 'info',
      ...config
    };
  }

  /**
   * Initialize the core platform and all its services
   */
  async initialize(): Promise<boolean> {
    if (this.initialized) {
      console.warn('CorePlatform is already initialized');
      return true;
    }

    try {
      console.log('🚀 Initializing Core Platform...');

      // Initialize plugin system
      await this.initializePluginSystem();

      // Initialize state management
      await this.initializeStateManagement();

      // Setup global event handlers
      this.setupGlobalEventHandlers();

      // Initialize monitoring if enabled
      if (this.config.enableMonitoring) {
        this.initializeMonitoring();
      }

      // Initialize hot reload if enabled
      if (this.config.enableHotReload) {
        await hotReloader.initialize();
      }

      this.initialized = true;
      console.log('✅ Core Platform initialized successfully');

      // Emit platform ready event
      eventBus.emit('platform:ready', { timestamp: Date.now() });

      return true;
    } catch (error) {
      console.error('❌ Failed to initialize Core Platform:', error);
      return false;
    }
  }

  /**
   * Initialize the plugin system
   */
  private async initializePluginSystem(): Promise<void> {
    console.log('🔧 Initializing plugin system...');

    try {
      // Import and register built-in plugins
      await this.registerBuiltInPlugins();
    } catch (error) {
      console.error('❌ Critical error in registerBuiltInPlugins:', error);
      throw error;
    }

    // Scan for available plugins
    try {
      const manifests = await pluginLoader.scanForPlugins();
      console.log(`📦 Found ${manifests.length} plugin manifests`);
    } catch (error) {
      console.error('❌ Error scanning for plugins:', error);
    }

    console.log('✅ Plugin system initialized');
  }

  /**
   * Register built-in plugins
   */
  private async registerBuiltInPlugins(): Promise<void> {
    const { pluginRegistry } = await import('@/core/plugin-system/registry');
    
    try {
      console.log('📦 Registering built-in plugins...');
      
      // Register ECharts plugin
      try {
        const EchartsPlugin = (await import('@/plugins/visualization/echarts-plugin/src/index')).default;
        const echartsInstance = new EchartsPlugin();
        const registered = await pluginRegistry.register(echartsInstance.manifest, async () => echartsInstance);
        if (registered) {
          console.log('✅ ECharts plugin registered with ID:', echartsInstance.id);
        } else {
          console.error('❌ Failed to register ECharts plugin');
        }
      } catch (err) {
        console.error('❌ Error loading ECharts plugin:', err);
      }
      
      // Register Table plugin
      try {
        const TablePlugin = (await import('@/plugins/visualization/table-plugin/src/index')).default;
        const tableInstance = new TablePlugin();
        const registered = await pluginRegistry.register(tableInstance.manifest, async () => tableInstance);
        if (registered) {
          console.log('✅ Table plugin registered with ID:', tableInstance.id);
        } else {
          console.error('❌ Failed to register Table plugin');
        }
      } catch (err) {
        console.error('❌ Error loading Table plugin:', err);
      }
      
      // Register Panel plugin
      try {
        const PanelPlugin = (await import('@/plugins/visualization/panel-plugin/src/index')).default;
        const panelInstance = new PanelPlugin();
        const registered = await pluginRegistry.register(panelInstance.manifest, async () => panelInstance);
        if (registered) {
          console.log('✅ Panel plugin registered with ID:', panelInstance.id);
        } else {
          console.error('❌ Failed to register Panel plugin');
        }
      } catch (err) {
        console.error('❌ Error loading Panel plugin:', err);
      }
      
      console.log('✅ Built-in plugins registration complete');
      
      // Log all registered plugins
      const allManifests = pluginRegistry.getAllManifests();
      console.log('📋 Registered plugins:', allManifests.map(m => m.id));
    } catch (error) {
      console.error('❌ Failed to register built-in plugins:', error);
    }
  }

  /**
   * Initialize state management
   */
  private async initializeStateManagement(): Promise<void> {
    console.log('🏪 Initializing state management...');

    // State management is handled by Pinia stores
    // This is mainly for future extensibility

    console.log('✅ State management initialized');
  }

  /**
   * Setup global event handlers for platform-wide events
   */
  private setupGlobalEventHandlers(): void {
    console.log('📡 Setting up global event handlers...');

    // Plugin lifecycle events
    eventBus.on('plugin:loaded', (data) => {
      if (this.config.logLevel === 'debug' || this.config.logLevel === 'info') {
        console.log(`🔌 Plugin loaded: ${data.pluginId}`);
      }
    });

    eventBus.on('plugin:error', (data) => {
      console.error(`❌ Plugin error in ${data.pluginId}:`, data.error);
    });

    eventBus.on('plugin:unloaded', (data) => {
      if (this.config.logLevel === 'debug' || this.config.logLevel === 'info') {
        console.log(`🔌 Plugin unloaded: ${data.pluginId}`);
      }
    });

    // Data events
    eventBus.on('data:received', (data) => {
      if (this.config.logLevel === 'debug') {
        console.log(`📊 Data received from ${data.source}:`, data.metadata);
      }
    });

    eventBus.on('data:error', (data) => {
      console.error(`❌ Data error from ${data.source}:`, data.error);
    });

    console.log('✅ Global event handlers setup complete');
  }

  /**
   * Initialize plugin monitoring and health checks
   */
  private initializeMonitoring(): void {
    console.log('📊 Initializing monitoring...');

    // Monitor plugin health every 30 seconds
    this.monitoringInterval = setInterval(() => {
      this.performHealthCheck();
    }, 30000);

    console.log('✅ Monitoring initialized');
  }


  /**
   * Perform health check on all loaded plugins
   */
  private performHealthCheck(): void {
    if (this.config.logLevel === 'debug') {
      console.log('🔍 Health check: monitoring plugins');
    }

    // Check for unresponsive plugins, memory usage, etc.
    // This is a placeholder for actual health monitoring logic

    eventBus.emit('platform:health-check', {
      timestamp: Date.now(),
      status: 'healthy'
    });
  }

  /**
   * Shutdown the core platform
   */
  async shutdown(): Promise<void> {
    console.log('🛑 Shutting down Core Platform...');

    // Clear monitoring interval
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }

    // Unload all plugins
    const pluginStore = usePluginStore();
    const loadedPlugins = pluginStore.loadedPlugins;

    for (const plugin of loadedPlugins) {
      await pluginStore.unloadPlugin(plugin.id);
    }

    // Clear all event listeners
    eventBus.removeAllListeners();

    this.initialized = false;
    console.log('✅ Core Platform shutdown complete');
  }

  /**
   * Get platform status
   */
  getStatus(): {
    initialized: boolean;
    monitoring: boolean;
    hotReload: boolean;
    pluginCount: number;
  } {
    const pluginStore = usePluginStore();
    return {
      initialized: this.initialized,
      monitoring: !!this.monitoringInterval,
      hotReload: this.config.enableHotReload || false,
      pluginCount: pluginStore.loadedPlugins.length
    };
  }
}

// Create and export the global core platform instance
export const corePlatform = new CorePlatform();
