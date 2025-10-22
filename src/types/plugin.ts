import type { PluginType } from './dashboard';
import type { PluginCategory } from './plugin-manifest';
import type { EventBus } from './event-bus';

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

export interface IDataSourcePlugin extends IPlugin {
  fetchData(query?: any): Promise<any>;
  transformData(data: any, transformations?: any[]): any;
  testConnection(): Promise<boolean>;
}

export interface IVisualizationPlugin extends IPlugin {
  render(container: HTMLElement, data: any, config?: any): Promise<void>;
  update(data: any, config?: any): Promise<void>;
  resize(): void;
  destroy(): void;
  getContainer(): HTMLElement | null;
}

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

export interface PluginRegistration {
  plugin: IPlugin;
  metadata: PluginMetadata;
  context?: PluginContext;
}
