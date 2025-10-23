// import { ref, type Ref } from 'vue';
import type { IPlugin, ValidationResult } from './interfaces';
import type { PluginManifest, PluginCategory } from '@/types/plugin-manifest';

export class PluginRegistry {
  private plugins: Map<string, IPlugin> = new Map();
  private manifests: Map<string, PluginManifest> = new Map();
  private contexts: Map<string, any> = new Map();
  private dependencies: Map<string, string[]> = new Map();
  
  // Register a new plugin
  async register(manifest: PluginManifest, factory: () => Promise<IPlugin>): Promise<boolean> {
    console.log(`🔍 [PluginRegistry] Starting registration for: ${manifest.id}`);
    console.log(`📋 [PluginRegistry] Manifest:`, manifest);
    
    try {
      // Validate manifest
      console.log(`🔍 [PluginRegistry] Validating manifest for: ${manifest.id}`);
      const validation = this.validateManifest(manifest);
      console.log(`📦 [PluginRegistry] Validation result:`, validation);
      
      if (!validation.isValid) {
        console.error(`❌ [PluginRegistry] Invalid plugin manifest: ${validation.errors?.join(', ')}`);
        throw new Error(`Invalid plugin manifest: ${validation.errors?.join(', ')}`);
      }
      
      // Check dependencies
      if (manifest.dependencies) {
        console.log(`🔍 [PluginRegistry] Checking dependencies for: ${manifest.id}`);
        const missingDeps = await this.checkDependencies(manifest.dependencies);
        if (missingDeps.length > 0) {
          console.error(`❌ [PluginRegistry] Missing dependencies: ${missingDeps.join(', ')}`);
          throw new Error(`Missing dependencies: ${missingDeps.join(', ')}`);
        }
      }
      
      // Create plugin instance
      console.log(`🔍 [PluginRegistry] Creating plugin instance for: ${manifest.id}`);
      const plugin = await factory();
      console.log(`📦 [PluginRegistry] Plugin instance created:`, typeof plugin, plugin);
      
      // Store plugin and manifest
      this.plugins.set(manifest.id, plugin);
      this.manifests.set(manifest.id, manifest);
      
      // Update dependency graph
      this.updateDependencyGraph(manifest.id, manifest.dependencies);
      
      console.log(`✅ [PluginRegistry] Plugin registered: ${manifest.name} v${manifest.version}`);
      return true;
    } catch (error) {
      console.error(`❌ [PluginRegistry] Failed to register plugin ${manifest.id}:`, error);
      console.error(`📋 [PluginRegistry] Error stack:`, error instanceof Error ? error.stack : 'No stack trace');
      return false;
    }
  }
  
  // Unregister a plugin
  async unregister(pluginId: string): Promise<boolean> {
    try {
      const plugin = this.plugins.get(pluginId);
      if (plugin) {
        await plugin.terminate();
        this.plugins.delete(pluginId);
        this.manifests.delete(pluginId);
        this.contexts.delete(pluginId);
        
        // Remove from dependency graph
        this.dependencies.delete(pluginId);
        
        console.log(`Plugin unregistered: ${pluginId}`);
        return true;
      }
      return false;
    } catch (error) {
      console.error(`Failed to unregister plugin ${pluginId}:`, error);
      return false;
    }
  }
  
  // Get plugin by ID
  getPlugin<T extends IPlugin>(pluginId: string): T | undefined {
    return this.plugins.get(pluginId) as T;
  }
  
  // Get plugin manifest
  getManifest(pluginId: string): PluginManifest | undefined {
    return this.manifests.get(pluginId);
  }
  
  // Get all plugins of a specific type
  getPluginsByType(type: string): IPlugin[] {
    return Array.from(this.plugins.values()).filter(plugin => 
      this.manifests.get(plugin.id)?.type === type
    );
  }
  
  // Get all manifests
  getAllManifests(): PluginManifest[] {
    return Array.from(this.manifests.values());
  }
  
  // Initialize a plugin with context
  async initializePlugin(pluginId: string, context: any): Promise<boolean> {
    try {
      const plugin = this.plugins.get(pluginId);
      if (plugin) {
        await plugin.initialize(context);
        this.contexts.set(pluginId, context);
        return true;
      }
      return false;
    } catch (error) {
      console.error(`Failed to initialize plugin ${pluginId}:`, error);
      return false;
    }
  }
  
  // Validate plugin manifest
  private validateManifest(manifest: PluginManifest): ValidationResult {
    const errors: string[] = [];
    
    // Required fields
    if (!manifest.id) errors.push('id is required');
    if (!manifest.name) errors.push('name is required');
    if (!manifest.version) errors.push('version is required');
    if (!manifest.type) errors.push('type is required');
    if (!manifest.entry) errors.push('entry is required');
    if (!manifest.description) errors.push('description is required');
    if (!manifest.author) errors.push('author is required');
    if (!manifest.capabilities) errors.push('capabilities is required');
    if (!manifest.platformVersion) errors.push('platformVersion is required');
    
    // Version format
    if (manifest.version && !/^\d+\.\d+\.\d+$/.test(manifest.version)) {
      errors.push('version must be in semver format (e.g., 1.0.0)');
    }
    
    // ID format
    if (manifest.id && !/^[a-z0-9-]+$/.test(manifest.id)) {
      errors.push('id must contain only lowercase letters, numbers, and hyphens');
    }
    
    return {
      isValid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined
    };
  }

  
  // Check if dependencies are satisfied
  private async checkDependencies(dependencies: Record<string, string>): Promise<string[]> {
    const missing: string[] = [];
    
    for (const [depId, versionRange] of Object.entries(dependencies)) {
      const manifest = this.manifests.get(depId);
      if (!manifest) {
        missing.push(depId);
        continue;
      }
      
      // Simple version check (in real implementation, use semver comparison)
      if (manifest.version !== versionRange && versionRange !== '*') {
        missing.push(`${depId}@${versionRange} (found ${manifest.version})`);
      }
    }
    
    return missing;
  }
  
  // Update dependency graph
  private updateDependencyGraph(pluginId: string, dependencies?: Record<string, string>): void {
    if (dependencies) {
      this.dependencies.set(pluginId, Object.keys(dependencies));
    }
  }
  
  // Get plugins that depend on a specific plugin
  getDependents(pluginId: string): string[] {
    const dependents: string[] = [];
    
    for (const [dependent, deps] of this.dependencies.entries()) {
      if (deps.includes(pluginId)) {
        dependents.push(dependent);
      }
    }
    
    return dependents;
  }

  // NEW: Get plugins by category
  getPluginsByCategory(category: PluginCategory): IPlugin[] {
    const result: IPlugin[] = [];
    for (const [id, plugin] of this.plugins.entries()) {
      const manifest = this.manifests.get(id);
      if (manifest?.category === category) {
        result.push(plugin);
      }
    }
    return result;
  }
  
  // NEW: Get plugins by category and type
  getPluginsByCategoryAndType(category: PluginCategory, type: string): IPlugin[] {
    return this.getPluginsByCategory(category).filter(plugin => {
      const manifest = this.getManifest(plugin.id);
      return manifest?.type === type;
    });
  }
  
  // NEW: Get available categories
  getAvailableCategories(): PluginCategory[] {
    const categories = new Set<PluginCategory>();
    for (const manifest of this.manifests.values()) {
      categories.add(manifest.category);
    }
    return Array.from(categories);
  }
}

export const pluginRegistry = new PluginRegistry();