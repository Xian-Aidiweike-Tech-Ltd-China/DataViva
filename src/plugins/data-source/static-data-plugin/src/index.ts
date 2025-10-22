import { BasePlugin } from '../../../base/BasePlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export default class StaticDataPlugin extends BasePlugin {
  readonly metadata: PluginMetadata = {
    id: 'static-data-plugin',
    name: 'Static Data Plugin',
    version: '1.0.0',
    type: 'control' as PluginType,
    description: 'Provides static data for visualization components',
    author: 'Visualization Platform Team',
    capabilities: ['fetch-data', 'transform-data'],
    configSchema: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          description: 'Static data to be served by this plugin'
        }
      },
      required: ['data']
    }
  };
  
  // Plugin state
  private data: any = {};

  constructor() {
    super();
  }
  
  // Plugin manifest
  manifest: PluginManifest = {
    id: this.id,
    name: this.name,
    version: this.version,
    type: this.type,
    category: this.category,
    entry: './index.js',
    description: 'Provides static data for visualization components',
    author: 'Visualization Platform Team',
    capabilities: ['fetch-data', 'transform-data'],
    configSchema: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          description: 'Static data to be served by this plugin'
        }
      },
      required: ['data']
    },
    defaultConfig: {
      data: {}
    }
  };

  async initialize(config?: any): Promise<void> {
    console.log(`[${this.metadata.id}] Initializing with config:`, config);
    this.setConfig(config || {});
    this.data = this.getConfig().data || {};
    
    console.log(`[${this.metadata.id}] StaticDataPlugin initialized with ${Object.keys(this.data).length} data keys`);
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // Data source plugins don't render UI
    console.log(`[${this.metadata.id}] Data source plugin - no UI rendering needed`);
  }

  async fetchData(query?: any): Promise<UnifiedDataResponse> {
    try {
      let result = this.data;
      
      // Apply query filtering if provided
      if (query && query.key && this.data[query.key]) {
        result = this.data[query.key];
      }
      
      return {
        data: result,
        metadata: {
          source: 'static',
          timestamp: Date.now(),
          query: query
        }
      };
    } catch (error) {
      return {
        data: [],
        metadata: {
          source: 'static',
          timestamp: Date.now()
        },
        errors: [error instanceof Error ? error.message : 'Unknown error occurred']
      };
    }
  }

  async testConnection(): Promise<boolean> {
    // Static data is always available
    return true;
  }

  async getSchema(): Promise<DataSchema> {
    const fields: FieldSchema[] = [];
    
    // Generate schema from data
    if (typeof this.data === 'object' && this.data !== null) {
      for (const [key, value] of Object.entries(this.data)) {
        fields.push({
          name: key,
          type: this.inferType(value),
          nullable: true,
          description: `Static data field: ${key}`
        });
      }
    }
    
    return {
      fields,
      metadata: {
        source: 'static',
        generatedAt: Date.now()
      }
    };
  }

  transformData(data: any, transformations: any[]): any {
    let transformed = data;
    
    if (transformations) {
      for (const transformation of transformations) {
        transformed = this.applyTransformation(transformed, transformation);
      }
    }
    
    return transformed;
  }

  onDataUpdate(callback: (data: any) => void): void {
    // Static data doesn't update, so this is a no-op
  }

  offDataUpdate(callback: (data: any) => void): void {
    // Static data doesn't update, so this is a no-op
  }

  async execute(data?: any): Promise<any> {
    return this.fetchData(data);
  }

  async terminate(): Promise<void> {
    this.data = {};
    this.context = null;
    this.context?.logger.info('StaticDataPlugin terminated');
  }

  getConfig(): any {
    return this.config;
  }

  setConfig(config: any): void {
    this.config = { ...this.config, ...config };
    if (config.data) {
      this.data = config.data;
    }
  }

  validateConfig(config: any): ValidationResult {
    const errors: string[] = [];
    
    if (config.data === undefined) {
      errors.push('Data property is required');
    } else if (typeof config.data !== 'object' || config.data === null) {
      errors.push('Data must be an object');
    }
    
    return {
      isValid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined
    };
  }

  private inferType(value: any): FieldSchema['type'] {
    if (Array.isArray(value)) return 'array';
    if (value === null) return 'string';
    switch (typeof value) {
      case 'string': 
        // Check if it's a date string
        if (/^\d{4}-\d{2}-\d{2}/.test(value) && !isNaN(Date.parse(value))) {
          return 'date';
        }
        return 'string';
      case 'number': return 'number';
      case 'boolean': return 'boolean';
      case 'object': return 'object';
      default: return 'string';
    }
  }

  private applyTransformation(data: any, transformation: any): any {
    switch (transformation.type) {
      case 'filter':
        return this.filterData(data, transformation.config);
      case 'sort':
        return this.sortData(data, transformation.config);
      case 'aggregate':
        return this.aggregateData(data, transformation.config);
      case 'map':
        return this.mapData(data, transformation.config);
      default:
        return data;
    }
  }

  private filterData(data: any, config: any): any {
    if (!Array.isArray(data)) return data;
    
    return data.filter(item => {
      for (const condition of config.conditions || []) {
        const value = this.getNestedValue(item, condition.field);
        
        switch (condition.operator) {
          case 'equals': return value === condition.value;
          case 'notEquals': return value !== condition.value;
          case 'contains': return String(value).includes(condition.value);
          case 'greaterThan': return value > condition.value;
          case 'lessThan': return value < condition.value;
          default: return true;
        }
      }
      return true;
    });
  }

  private sortData(data: any, config: any): any {
    if (!Array.isArray(data)) return data;
    
    return data.sort((a, b) => {
      const aValue = this.getNestedValue(a, config.field);
      const bValue = this.getNestedValue(b, config.field);
      
      if (config.direction === 'desc') {
        return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
      } else {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      }
    });
  }

  private aggregateData(data: any, config: any): any {
    if (!Array.isArray(data)) return data;
    
    const groups = new Map();
    
    for (const item of data) {
      const groupKey = this.getNestedValue(item, config.groupBy);
      
      if (!groups.has(groupKey)) {
        groups.set(groupKey, []);
      }
      
      groups.get(groupKey).push(item);
    }
    
    const result = [];
    
    for (const [groupKey, groupItems] of groups.entries()) {
      const aggregated: any = { group: groupKey };
      
      for (const aggregation of config.aggregations || []) {
        const values = groupItems.map(item => this.getNestedValue(item, aggregation.field));
        
        switch (aggregation.type) {
          case 'sum':
            aggregated[aggregation.as || `${aggregation.field}_sum`] = 
              values.reduce((sum, val) => sum + (val || 0), 0);
            break;
          case 'average':
            const sum = values.reduce((total, val) => total + (val || 0), 0);
            aggregated[aggregation.as || `${aggregation.field}_avg`] = sum / values.length;
            break;
          case 'count':
            aggregated[aggregation.as || 'count'] = values.length;
            break;
          case 'min':
            aggregated[aggregation.as || `${aggregation.field}_min`] = Math.min(...values);
            break;
          case 'max':
            aggregated[aggregation.as || `${aggregation.field}_max`] = Math.max(...values);
            break;
        }
      }
      
      result.push(aggregated);
    }
    
    return result;
  }

  private mapData(data: any, config: any): any {
    if (!Array.isArray(data)) return data;
    
    return data.map(item => {
      const newItem: any = {};
      
      for (const mapping of config.mappings || []) {
        if (mapping.from && mapping.to) {
          newItem[mapping.to] = this.getNestedValue(item, mapping.from);
        }
      }
      
      return newItem;
    });
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  async update(data: any, config?: any): Promise<void> {
    this.setConfig({ ...this.getConfig(), ...config });
    if (data) {
      this.data = data;
    }
    console.log(`[${this.metadata.id}] StaticDataPlugin updated`);
  }

  async destroy(): Promise<void> {
    this.data = {};
    console.log(`[${this.metadata.id}] StaticDataPlugin destroyed`);
  }
}