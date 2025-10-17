import type { PluginMetadata } from '@/types/plugin';

export abstract class BasePlugin {
  abstract readonly metadata: PluginMetadata;
  
  // Lifecycle methods
  abstract initialize(config?: any): Promise<void>;
  abstract render(container: HTMLElement, data: any, config?: any): Promise<void>;
  abstract update(data: any, config?: any): Promise<void>;
  abstract destroy(): Promise<void>;
  
  // Helper methods
  protected emit(event: string, payload?: any) {
    // Implementation for event emission
    console.log(`[${this.metadata.id}] ${event}`, payload);
  }
  
  // Default configuration
  getDefaultConfig(): any {
    return {};
  }
  
  // Validation
  validateConfig(config: any): boolean {
    // Basic validation - should be overridden by plugins
    return typeof config === 'object' && config !== null;
  }
}
