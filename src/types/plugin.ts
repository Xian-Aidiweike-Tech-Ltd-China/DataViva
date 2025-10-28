import type { PluginType } from './dashboard';
import type { PluginCategory } from './plugin-manifest';
import type { EventBus } from './event-bus';

/**
 * @deprecated Use interfaces from '@/core/plugin-system/interfaces' instead
 * This file contains old plugin interface definitions that are maintained for backward compatibility.
 * New plugins should use IPlugin, IDataSourcePlugin, IVisualizationPlugin from '@/core/plugin-system/interfaces'
 */
export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  type: PluginType;
  description: string;
  author: string;
  entry: string;
  dependencies?: string[];
  configSchema?: Record<string, any>;
  capabilities: string[];
}

export interface PluginContext {
  eventBus: EventBus;
  store: any;
  config: any;
  api: PluginAPI;
}

export interface PluginAPI {
  getData(sourceId: string, query?: any): Promise<any>;
  setGlobalState(key: string, value: any): void;
  getGlobalState(key: string): any;
  navigateToPage(pageId: string, params?: any): void;
  showNotification(message: string, type?: 'info' | 'success' | 'warning' | 'error'): void;
}

/**
 * @deprecated Use IPlugin from '@/core/plugin-system/interfaces' instead
 * This is the old plugin interface maintained for backward compatibility.
 */
export interface IPlugin {
  id: string;
  name: string;
  version: string;
  type: PluginType;
  description?: string;
  
  initialize(context: PluginContext, config?: any): Promise<void>;
  execute(data?: any): Promise<any>;
  terminate(): Promise<void>;
  transform?(data: any, transformations?: any[]): any;
}

/**
 * @deprecated Use IDataSourcePlugin from '@/core/plugin-system/interfaces' instead
 * This is the old data source interface maintained for backward compatibility.
 */
export interface IDataSourcePlugin extends IPlugin {
  fetchData(query?: any): Promise<any>;
  transformData(data: any, transformations?: any[]): any;
  testConnection(): Promise<boolean>;
}

/**
 * @deprecated Use IVisualizationPlugin from '@/core/plugin-system/interfaces' instead
 * This is the old visualization interface maintained for backward compatibility.
 */
export interface IVisualizationPlugin extends IPlugin {
  render(container: HTMLElement, data: any, config?: any): Promise<void>;
  update(data: any, config?: any): Promise<void>;
  resize(): void;
  destroy(): void;
  getContainer(): HTMLElement | null;
}

// PluginMetadata is still actively used in the current architecture
export interface PluginMetadata {
  id: string;
  name: string;
  version: string;
  type: PluginType;
  description: string;
  author: string;
  dependencies?: string[];
  configSchema?: any;
  capabilities: string[];
  category?: PluginCategory;
}

/**
 * @deprecated This is part of the old plugin architecture. Use PluginRegistry from '@/core/plugin-system/registry' instead.
 */
export interface PluginRegistration {
  plugin: IPlugin;
  metadata: PluginMetadata;
  context?: PluginContext;
}
