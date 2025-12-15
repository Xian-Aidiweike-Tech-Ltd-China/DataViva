import type { PluginManifest, PluginCategory } from '@/types/plugin-manifest';
import type { PluginContext } from '@/types/plugin-context';
import type { UnifiedDataResponse, PluginType } from '@/types/dashboard';

export type { PluginManifest, PluginCategory };

export interface FieldSchema {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array' | 'any';
  nullable?: boolean;
  description?: string;
}

export interface DataSchemaField {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array' | 'any';
  required?: boolean;
  description?: string;
  format?: string; // e.g., 'date-time', 'email', 'uri', etc.
  items?: DataSchemaField; // For array types
  properties?: Record<string, DataSchemaField>; // For object types
  enum?: string[]; // For enum values
}

export interface DataSchema {
  fields: FieldSchema[];
  metadata?: Record<string, any>;
  type?: 'object' | 'array';
  description?: string;
  required?: string[];
}

export interface ValidationResult {
  isValid: boolean;
  errors?: string[];
  warnings?: string[];
}

export interface Plugin {
  // Core properties
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly type: PluginType;
  readonly category: PluginCategory;
  readonly manifest: PluginManifest;
  
  // Lifecycle methods
  initialize(context: PluginContext, config?: any): Promise<void>;
  execute(data?: any): Promise<any>;
  terminate(): Promise<void>;
  
  // Configuration
  getConfig(): any;
  setConfig(config: any): void;
  validateConfig(config: any): ValidationResult;
}

// Data Source plugins specifically handle data retrieval
export interface DataSourcePlugin extends Plugin {
  readonly category: 'data-source'; // Fixed category
  
  fetchData(query?: any): Promise<UnifiedDataResponse>;
  testConnection(): Promise<boolean>;
  getSchema(): Promise<DataSchema>;
  transformData(data: any, transformations: any[]): any;
  
  onDataUpdate(callback: (data: any) => void): void;
  offDataUpdate(callback: (data: any) => void): void;
}

// Presentation plugins handle data presentation (visual, audial, haptic, etc.)
export interface VisualizationPlugin extends Plugin {
  readonly category: 'presentation'; // Fixed category - supports visual, audial, haptic, and other modalities
  
  render(container: HTMLElement, data: any, config?: any): Promise<void>;
  update(data: any, config?: any): Promise<void>;
  resize(): void;
  destroy(): void;
  getContainer(): HTMLElement | null;
  
  onEvent(event: string, callback: (data: any) => void): void;
  offEvent(event: string, callback: (data: any) => void): void;
}

// Utility plugins provide additional functionality
export interface UtilityPlugin extends Plugin {
  readonly category: 'utility'; // Fixed category
}

// Legacy type aliases for backward compatibility (deprecated)
/** @deprecated Use Plugin instead */
export type IPlugin = Plugin;
/** @deprecated Use DataSourcePlugin instead */
export type IDataSourcePlugin = DataSourcePlugin;
/** @deprecated Use VisualizationPlugin instead */
export type IVisualizationPlugin = VisualizationPlugin;
/** @deprecated Use UtilityPlugin instead */
export type IUtilityPlugin = UtilityPlugin;