import { EventBus } from '@/core/event-bus';
import type { UnifiedDataResponse } from '@/types/dashboard';
import type { ValidationResult, IPlugin, PluginManifest } from '@/core/plugin-system/interfaces';

// Missing type definitions - these would be defined in your application
interface DataManager {
  get(sourceId: string, query?: any): Promise<UnifiedDataResponse>;
  set(sourceId: string, data: any): Promise<void>;
  subscribe(sourceId: string, callback: (data: UnifiedDataResponse) => void): void;
  unsubscribe(sourceId: string, callback: (data: UnifiedDataResponse) => void): void;
}

interface ConfigManager {
  get(key: string): any;
  set(key: string, value: any): void;
  getAll(): Record<string, any>;
  reset(): void;
}

export interface PluginContext {
  // Core APIs
  eventBus: EventBus;
  dataManager: DataManager;
  configManager: ConfigManager;

  // Theme information
  theme?: any;

  // Utility functions
  logger: {
    info: (message: string, ...args: any[]) => void;
    warn: (message: string, ...args: any[]) => void;
    error: (message: string, ...args: any[]) => void;
    debug: (message: string, ...args: any[]) => void;
  };

  // Storage
  storage: {
    get: (key: string) => Promise<any>;
    set: (key: string, value: any) => Promise<void>;
    delete: (key: string) => Promise<void>;
    clear: () => Promise<void>;
  };

  // HTTP client
  http: {
    get: (url: string, options?: any) => Promise<any>;
    post: (url: string, data: any, options?: any) => Promise<any>;
    put: (url: string, data: any, options?: any) => Promise<any>;
    delete: (url: string, options?: any) => Promise<any>;
  };

  // UI utilities
  ui: {
    showNotification: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
    openModal: (component: any, props?: any) => Promise<any>;
    closeModal: (id: string) => void;
  };

  // Data utilities
  data: {
    transform: (data: any, transformations: any[]) => any;
    validate: (data: any, schema: any) => ValidationResult;
    normalize: (data: any, schema: any) => any;
  };

  // Plugin registry
  plugins: {
    get: (pluginId: string) => Promise<IPlugin | null>;
    list: (type?: string) => Promise<PluginManifest[]>;
  };
}