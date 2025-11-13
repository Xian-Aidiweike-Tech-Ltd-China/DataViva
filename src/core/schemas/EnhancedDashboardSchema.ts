/**
 * Enhanced Dashboard Schema with Data Source Structure
 * 
 * This module extends the dashboard schema to include detailed
 * data source schemas for better data transformation and validation.
 */

import { DataSourceSchema, DataSourceConfig } from './DataSourceSchema';

export interface EnhancedDataSourceConfig extends DataSourceConfig {
  dataSchema: DataSourceSchema;
  dataMapping?: {
    xField?: string;
    yField?: string;
    nameField?: string;
    valueField?: string;
    timestampField?: string;
  };
  validation?: {
    minDataPoints?: number;
    maxDataPoints?: number;
    requiredFields?: string[];
  };
}

export interface VisualizationConfig {
  pluginId: string;
  chartType?: string;
  dataFormat?: {
    type: 'unified' | 'raw' | 'custom';
    xField?: string;
    yField?: string;
    nameField?: string;
    valueField?: string;
  };
  dataMapping?: {
    sourceField: string;
    targetField: string;
    transformation?: {
      type: 'scale' | 'format' | 'filter' | 'aggregate';
      config: any;
    };
  }[];
  validation?: {
    expectedSchema?: DataSourceSchema;
    dataQualityThreshold?: number;
  };
}

export interface EnhancedDashboardConfig {
  version: string;
  metadata: {
    title: string;
    description?: string;
    createdAt: string;
    updatedAt?: string;
    author?: string;
    tags?: string[];
  };
  dataSources: Record<string, EnhancedDataSourceConfig>;
  pages: Array<{
    id: string;
    title: string;
    layout: any;
    components: Array<{
      id: string;
      pluginId: string;
      dataSource?: string;
      config: VisualizationConfig;
      position: {
        x: number;
        y: number;
        width: number;
        height: number;
      };
    }>;
  }>;
}

/**
 * Schema validation for enhanced dashboard configuration
 */
export class EnhancedDashboardValidator {
  /**
   * Validate data source configuration
   */
  static validateDataSource(config: EnhancedDataSourceConfig): {
    isValid: boolean;
    errors: string[];
    warnings: string[];
  } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate required fields
    if (!config.id) {
      errors.push('Data source ID is required');
    }

    if (!config.type) {
      errors.push('Data source type is required');
    }

    if (!config.dataSchema) {
      errors.push('Data schema is required');
    }

    // Validate data mapping
    if (config.dataMapping) {
      this.validateDataMapping(config.dataMapping, errors, warnings);
    }

    // Validate schema structure
    if (config.dataSchema) {
      this.validateSchemaStructure(config.dataSchema, errors, warnings);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Validate visualization configuration
   */
  static validateVisualization(config: VisualizationConfig): {
    isValid: boolean;
    errors: string[];
    warnings: string[];
  } {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!config.pluginId) {
      errors.push('Plugin ID is required');
    }

    // Validate data format configuration
    if (config.dataFormat) {
      this.validateDataFormat(config.dataFormat, errors, warnings);
    }

    // Validate data mapping
    if (config.dataMapping) {
      this.validateDataMappingConfig(config.dataMapping, errors, warnings);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Validate complete dashboard configuration
   */
  static validateDashboard(config: EnhancedDashboardConfig): {
    isValid: boolean;
    errors: string[];
    warnings: string[];
  } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate data sources
    if (config.dataSources) {
      for (const [sourceId, sourceConfig] of Object.entries(config.dataSources)) {
        const validation = this.validateDataSource(sourceConfig);
        if (!validation.isValid) {
          errors.push(`Data source '${sourceId}': ${validation.errors.join(', ')}`);
        }
        warnings.push(...validation.warnings.map(w => `Data source '${sourceId}': ${w}`));
      }
    }

    // Validate pages and components
    if (config.pages) {
      for (const page of config.pages) {
        if (page.components) {
          for (const component of page.components) {
            if (component.config) {
              const validation = this.validateVisualization(component.config);
              if (!validation.isValid) {
                errors.push(`Component '${component.id}': ${validation.errors.join(', ')}`);
              }
              warnings.push(...validation.warnings.map(w => `Component '${component.id}': ${w}`));
            }
          }
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  private static validateDataMapping(
    _mapping: NonNullable<EnhancedDataSourceConfig['dataMapping']>,
    _errors: string[],
    _warnings: string[]
  ): void {
    // Validate that mapped fields exist in schema
    // This would need access to the actual schema to validate
  }

  private static validateSchemaStructure(
    schema: DataSourceSchema,
    errors: string[],
    _warnings: string[]
  ): void {
    if (schema.type === 'object' && !schema.properties) {
      errors.push('Object schema must have properties defined');
    }

    if (schema.type === 'array' && !schema.items) {
      errors.push('Array schema must have items defined');
    }
  }

  private static validateDataFormat(
    format: NonNullable<VisualizationConfig['dataFormat']>,
    _errors: string[],
    warnings: string[]
  ): void {
    if (format.type === 'unified') {
      if (!format.xField && !format.yField) {
        warnings.push('Unified data format should specify xField and yField');
      }
    }
  }

  private static validateDataMappingConfig(
    mapping: NonNullable<VisualizationConfig['dataMapping']>,
    errors: string[],
    _warnings: string[]
  ): void {
    for (const map of mapping) {
      if (!map.sourceField || !map.targetField) {
        errors.push('Data mapping must specify both sourceField and targetField');
      }
    }
  }
}

/**
 * Schema migration utilities
 */
export class SchemaMigration {
  /**
   * Migrate legacy dashboard config to enhanced format
   */
  static migrateLegacyConfig(legacyConfig: any): EnhancedDashboardConfig {
    const enhanced: EnhancedDashboardConfig = {
      version: legacyConfig.version || '1.0.0',
      metadata: legacyConfig.metadata || {
        title: 'Migrated Dashboard',
        createdAt: new Date().toISOString()
      },
      dataSources: {},
      pages: []
    };

    // Extract data sources from components
    if (legacyConfig.pages) {
      for (const page of legacyConfig.pages) {
        if (page.children) {
          for (const component of page.children) {
            if (component.dataSource) {
              const sourceId = component.dataSource.id;
              if (!enhanced.dataSources[sourceId]) {
                enhanced.dataSources[sourceId] = {
                  id: sourceId,
                  type: component.dataSource.type || 'http',
                  endpoint: component.dataSource.endpoint,
                  dataSchema: this.inferSchemaFromEndpoint(component.dataSource.endpoint),
                  refreshInterval: component.dataSource.refreshInterval,
                  cache: component.dataSource.cache
                };
              }
            }
          }
        }
      }
    }

    return enhanced;
  }

  private static inferSchemaFromEndpoint(endpoint: string): DataSourceSchema {
    // Simple inference based on endpoint patterns
    if (endpoint.includes('energy-consumption')) {
      return {
        type: 'object',
        properties: {
          dates: {
            name: 'dates',
            type: 'array',
            items: { name: 'date', type: 'string' }
          },
          waterConsumption: {
            name: 'waterConsumption',
            type: 'array',
            items: { name: 'consumption', type: 'number' }
          }
        },
        required: ['dates', 'waterConsumption']
      };
    }

    if (endpoint.includes('maintenance-data')) {
      return {
        type: 'object',
        properties: {
          equipment: {
            name: 'equipment',
            type: 'array',
            items: { name: 'equipmentName', type: 'string' }
          },
          daysRemaining: {
            name: 'daysRemaining',
            type: 'array',
            items: { name: 'days', type: 'number' }
          }
        },
        required: ['equipment', 'daysRemaining']
      };
    }

    // Default schema
    return {
      type: 'object',
      properties: {
        data: {
          name: 'data',
          type: 'array',
          items: { name: 'item', type: 'object' }
        }
      },
      required: ['data']
    };
  }
}
