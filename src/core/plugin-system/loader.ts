import { pluginRegistry } from './registry';
import type { PluginManifest } from '@/types/plugin-manifest';

export { pluginRegistry };

export class PluginLoader {
  private loadedPlugins: Set<string> = new Set();
  private pluginDirectories: string[] = [];
  
  constructor() {
    // Default plugin directories
    this.pluginDirectories = [
      '/plugins',
      '/src/plugins',
      '/node_modules'
    ];
  }
  
  // Add a plugin directory
  addPluginDirectory(path: string): void {
    this.pluginDirectories.push(path);
  }
  
  // Load a plugin from a URL
  async loadPluginFromUrl(url: string): Promise<boolean> {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch plugin: ${response.statusText}`);
      }
      
      const pluginPackage = await response.json();
      return this.loadPlugin(pluginPackage);
    } catch (error) {
      console.error('Failed to load plugin from URL:', error);
      return false;
    }
  }
  
  // Load a plugin from a package
  async loadPlugin(pluginPackage: any): Promise<boolean> {
    try {
      const { manifest, assets, scripts, styles } = pluginPackage;
      
      // Validate package structure
      if (!manifest) {
        throw new Error('Plugin package must contain a manifest');
      }
      
      // Load assets
      if (assets) {
        await this.loadAssets(assets);
      }
      
      // Load scripts
      if (scripts) {
        await this.loadScripts(scripts);
      }
      
      // Load styles
      if (styles) {
        await this.loadStyles(styles);
      }
      
      // Load the main plugin module
      const pluginModule = await this.loadModule(manifest.entry);
      if (!pluginModule || !pluginModule.default) {
        throw new Error(`Plugin entry point ${manifest.entry} not found or invalid`);
      }
      
      // Register the plugin
      const success = await pluginRegistry.register(manifest, () => 
        Promise.resolve(new pluginModule.default())
      );
      
      if (success) {
        this.loadedPlugins.add(manifest.id);
      }
      
      return success;
    } catch (error) {
      console.error('Failed to load plugin:', error);
      return false;
    }
  }
  
  // Load multiple plugins
  async loadPlugins(pluginPackages: any[]): Promise<number> {
    let successCount = 0;
    
    for (const pkg of pluginPackages) {
      const success = await this.loadPlugin(pkg);
      if (success) successCount++;
    }
    
    return successCount;
  }
  
  // Unload a plugin
  async unloadPlugin(pluginId: string): Promise<boolean> {
    try {
      // Check if any plugins depend on this one
      const dependents = pluginRegistry.getDependents(pluginId);
      if (dependents.length > 0) {
        console.warn(`Plugin ${pluginId} has dependents: ${dependents.join(', ')}`);
      }
      
      const success = await pluginRegistry.unregister(pluginId);
      if (success) {
        this.loadedPlugins.delete(pluginId);
      }
      
      return success;
    } catch (error) {
      console.error(`Failed to unload plugin ${pluginId}:`, error);
      return false;
    }
  }
  
  // Scan directories for plugins
  async scanForPlugins(): Promise<PluginManifest[]> {
    const manifests: PluginManifest[] = [];
    
    for (const directory of this.pluginDirectories) {
      try {
        // In a real implementation, this would scan the filesystem
        // For now, we'll just return an empty array
        console.log(`Scanning directory: ${directory}`);
      } catch (error) {
        console.error(`Failed to scan directory ${directory}:`, error);
      }
    }
    
    return manifests;
  }
  
  // Load assets
  private async loadAssets(assets: Record<string, string>): Promise<void> {
    for (const [key, url] of Object.entries(assets)) {
      try {
        // In a real implementation, this would load and cache assets
        console.log(`Loading asset ${key} from ${url}`);
      } catch (error) {
        console.error(`Failed to load asset ${key}:`, error);
      }
    }
  }
  
  // Load scripts
  private async loadScripts(scripts: string[]): Promise<void> {
    for (const scriptUrl of scripts) {
      try {
        // In a real implementation, this would load scripts dynamically
        console.log(`Loading script from ${scriptUrl}`);
      } catch (error) {
        console.error(`Failed to load script ${scriptUrl}:`, error);
      }
    }
  }
  
  // Load styles
  private async loadStyles(styles: string[]): Promise<void> {
    for (const styleUrl of styles) {
      try {
        // In a real implementation, this would load styles dynamically
        console.log(`Loading style from ${styleUrl}`);
      } catch (error) {
        console.error(`Failed to load style ${styleUrl}:`, error);
      }
    }
  }
  
  // Load a module
  private async loadModule(entry: string): Promise<any> {
    try {
      // In a real implementation, this would use dynamic import()
      // For now, we'll just return a mock object
      return {
        default: class MockPlugin {
          id = 'mock-plugin';
          name = 'Mock Plugin';
          version = '1.0.0';
          type = 'utility';
          
          async initialize() {}
          async execute() {}
          async terminate() {}
        }
      };
    } catch (error) {
      console.error(`Failed to load module ${entry}:`, error);
      return null;
    }
  }
}

export const pluginLoader = new PluginLoader();