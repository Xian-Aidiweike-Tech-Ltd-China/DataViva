import { BasePlugin } from '../base/BasePlugin';
import type { PluginMetadata } from '@/types/plugin';

export abstract class BaseVisualizationPlugin extends BasePlugin {
  // Common visualization-specific methods
  abstract setTheme(theme: string | object): void;
  abstract resize(): void;
  
  // Data transformation hooks
  transformData(data: any): any {
    // Default implementation - can be overridden by specific plugins
    return data;
  }
  
  // Common error handling
  protected handleError(error: Error) {
    console.error(`[${this.metadata.id}] Error:`, error);
    this.emit('error', { error });
  }

}
