/**
 * Data Source Schema Definitions
 * 
 * This module defines JSON schemas for data sources to enable
 * proper data structure validation and transformation.
 */

export interface DataSourceFieldSchema {
  /** @deprecated Field name is now optional - the key in properties is used as the name */
  name?: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array';
  description?: string;
  required?: boolean;
  /** For array types: use itemType for simple types, or items for complex types */
  itemType?: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array';
  items?: DataSourceFieldSchema; // For array types (complex items)
  /** For object types: simplified field definitions */
  itemFields?: Record<string, 'string' | 'number' | 'boolean' | 'date' | DataSourceFieldSchema>;
  properties?: Record<string, DataSourceFieldSchema>; // For object types (legacy)
  constraints?: {
    min?: number;
    max?: number;
    pattern?: string;
    enum?: any[];
    minLength?: number;
    maxLength?: number;
  };
}

export interface DataSourceSchema {
  type: 'object' | 'array';
  description?: string;
  /** Simplified field definitions - field name is the key */
  fields?: Record<string, DataSourceFieldSchema>;
  /** Legacy: use fields instead */
  properties?: Record<string, DataSourceFieldSchema>;
  /** For array types: use itemType for simple types, or items for complex types */
  itemType?: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array';
  items?: DataSourceFieldSchema; // For array types (complex items)
  /** For array types: simplified field definitions for object items */
  itemFields?: Record<string, 'string' | 'number' | 'boolean' | 'date' | DataSourceFieldSchema>;
  required?: string[];
  additionalProperties?: boolean;
}

export interface DataSourceConfig {
  id: string;
  type: 'http' | 'static' | 'websocket' | 'database';
  endpoint?: string;
  endpoints?: Record<string, string>;
  dataSchema: DataSourceSchema;
  refreshInterval?: number;
  cache?: {
    enabled: boolean;
    maxAge?: number;
  };
  transformations?: Array<{
    type: 'filter' | 'sort' | 'aggregate' | 'map' | 'pagination';
    config: any;
  }>;
}

/**
 * Predefined schemas for common data source types
 */
export const COMMON_DATA_SCHEMAS = {
  // Time series data
  timeSeries: {
    type: 'object' as const,
    properties: {
      timestamp: {
        name: 'timestamp',
        type: 'date' as const,
        description: 'Timestamp for time series data',
        required: true
      },
      value: {
        name: 'value',
        type: 'number' as const,
        description: 'Numeric value for the timestamp',
        required: true
      }
    },
    required: ['timestamp', 'value']
  },

  // Categorical data (like equipment status)
  categorical: {
    type: 'object' as const,
    properties: {
      category: {
        name: 'category',
        type: 'string' as const,
        description: 'Category name',
        required: true
      },
      count: {
        name: 'count',
        type: 'number' as const,
        description: 'Count or value for the category',
        required: true
      }
    },
    required: ['category', 'count']
  },

  // Chart data (x-axis and y-axis arrays)
  chartData: {
    type: 'object' as const,
    properties: {
      xAxis: {
        name: 'xAxis',
        type: 'array' as const,
        description: 'X-axis data (categories or labels)',
        required: true,
        items: {
          name: 'xValue',
          type: 'string' as const
        }
      },
      yAxis: {
        name: 'yAxis',
        type: 'array' as const,
        description: 'Y-axis data (numeric values)',
        required: true,
        items: {
          name: 'yValue',
          type: 'number' as const
        }
      }
    },
    required: ['xAxis', 'yAxis']
  },

  // Maintenance data
  maintenanceData: {
    type: 'object' as const,
    properties: {
      equipment: {
        name: 'equipment',
        type: 'array' as const,
        description: 'Equipment names',
        required: true,
        items: {
          name: 'equipmentName',
          type: 'string' as const
        }
      },
      daysRemaining: {
        name: 'daysRemaining',
        type: 'array' as const,
        description: 'Days remaining for maintenance',
        required: true,
        items: {
          name: 'days',
          type: 'number' as const
        }
      }
    },
    required: ['equipment', 'daysRemaining']
  },

  // Energy consumption data
  energyConsumption: {
    type: 'object' as const,
    properties: {
      dates: {
        name: 'dates',
        type: 'array' as const,
        description: 'Date labels',
        required: true,
        items: {
          name: 'date',
          type: 'string' as const
        }
      },
      waterConsumption: {
        name: 'waterConsumption',
        type: 'array' as const,
        description: 'Water consumption values',
        required: true,
        items: {
          name: 'consumption',
          type: 'number' as const
        }
      }
    },
    required: ['dates', 'waterConsumption']
  }
};

/**
 * Schema validation utilities
 */
export class DataSourceSchemaValidator {
  /**
   * Validate data against a data source schema
   */
  static validate(data: any, schema: DataSourceSchema): {
    isValid: boolean;
    errors: string[];
    warnings: string[];
  } {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      this.validateDataStructure(data, schema, '', errors, warnings);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      errors.push(`Validation error: ${errorMessage}`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  private static validateDataStructure(
    data: any,
    schema: DataSourceSchema,
    path: string,
    errors: string[],
    warnings: string[]
  ): void {
    if (schema.type === 'object') {
      this.validateObject(data, schema, path, errors, warnings);
    } else if (schema.type === 'array') {
      this.validateArray(data, schema, path, errors, warnings);
    }
  }

  private static validateObject(
    data: any,
    schema: DataSourceSchema,
    path: string,
    errors: string[],
    warnings: string[]
  ): void {
    if (typeof data !== 'object' || data === null || Array.isArray(data)) {
      errors.push(`Expected object at ${path}, got ${typeof data}`);
      return;
    }

    // Check required properties
    if (schema.required) {
      for (const requiredProp of schema.required) {
        if (!(requiredProp in data)) {
          errors.push(`Missing required property '${requiredProp}' at ${path}`);
        }
      }
    }

    // Validate properties (support both fields and properties for backward compatibility)
    const properties = schema.fields || schema.properties;
    if (properties) {
      for (const [propName, propSchema] of Object.entries(properties)) {
        const propPath = path ? `${path}.${propName}` : propName;
        
        // Normalize schema: add name if missing (for backward compatibility)
        const normalizedSchema = { ...propSchema };
        if (!normalizedSchema.name) {
          normalizedSchema.name = propName;
        }
        
        if (propName in data) {
          this.validateField(data[propName], normalizedSchema, propPath, errors, warnings);
        }
      }
    }
  }

  private static validateArray(
    data: any,
    schema: DataSourceSchema,
    path: string,
    errors: string[],
    warnings: string[]
  ): void {
    if (!Array.isArray(data)) {
      errors.push(`Expected array at ${path}, got ${typeof data}`);
      return;
    }

    // Support simplified itemType for simple types
    if (schema.itemType && !schema.items) {
      const itemSchema: DataSourceFieldSchema = {
        name: 'item',
        type: schema.itemType
      };
      
      // Support itemFields for object arrays
      if (schema.itemType === 'object' && schema.itemFields) {
        itemSchema.properties = {};
        for (const [fieldName, fieldDef] of Object.entries(schema.itemFields)) {
          if (typeof fieldDef === 'string') {
            itemSchema.properties![fieldName] = {
              name: fieldName,
              type: fieldDef as any
            };
          } else {
            itemSchema.properties![fieldName] = fieldDef;
          }
        }
      }
      
      data.forEach((item, index) => {
        this.validateField(item, itemSchema, `${path}[${index}]`, errors, warnings);
      });
    } else if (schema.items) {
      data.forEach((item, index) => {
        this.validateField(item, schema.items!, `${path}[${index}]`, errors, warnings);
      });
    }
  }

  private static validateField(
    value: any,
    fieldSchema: DataSourceFieldSchema,
    path: string,
    errors: string[],
    warnings: string[]
  ): void {
    // Type validation
    const expectedType = fieldSchema.type;
    const actualType = this.getActualType(value);

    if (expectedType === 'array' && !Array.isArray(value)) {
      errors.push(`Expected array at ${path}, got ${actualType}`);
      return;
    }

    if (expectedType !== 'array' && actualType !== expectedType) {
      errors.push(`Expected ${expectedType} at ${path}, got ${actualType}`);
      return;
    }

    // Array item validation (support both itemType and items)
    if (expectedType === 'array') {
      if (fieldSchema.itemType && !fieldSchema.items) {
        // Simplified: use itemType for simple types
        const itemSchema: DataSourceFieldSchema = {
          name: 'item',
          type: fieldSchema.itemType
        };
        
        // Support itemFields for object arrays
        if (fieldSchema.itemType === 'object' && fieldSchema.itemFields) {
          itemSchema.properties = {};
          for (const [fieldName, fieldDef] of Object.entries(fieldSchema.itemFields)) {
            if (typeof fieldDef === 'string') {
              itemSchema.properties![fieldName] = {
                name: fieldName,
                type: fieldDef as any
              };
            } else {
              itemSchema.properties![fieldName] = fieldDef;
            }
          }
        }
        
        value.forEach((item: any, index: number) => {
          this.validateField(item, itemSchema, `${path}[${index}]`, errors, warnings);
        });
      } else if (fieldSchema.items) {
        // Legacy: use items for complex types
        value.forEach((item: any, index: number) => {
          this.validateField(item, fieldSchema.items!, `${path}[${index}]`, errors, warnings);
        });
      }
    }

    // Object property validation
    if (expectedType === 'object' && fieldSchema.properties) {
      this.validateObject(value, { type: 'object', properties: fieldSchema.properties }, path, errors, warnings);
    }

    // Constraint validation
    if (fieldSchema.constraints) {
      this.validateConstraints(value, fieldSchema.constraints, path, errors, warnings);
    }
  }

  private static validateConstraints(
    value: any,
    constraints: DataSourceFieldSchema['constraints'],
    path: string,
    errors: string[],
    _warnings: string[]
  ): void {
    if (!constraints) return;

    if (typeof value === 'number') {
      if (constraints.min !== undefined && value < constraints.min) {
        errors.push(`Value ${value} at ${path} is less than minimum ${constraints.min}`);
      }
      if (constraints.max !== undefined && value > constraints.max) {
        errors.push(`Value ${value} at ${path} is greater than maximum ${constraints.max}`);
      }
    }

    if (typeof value === 'string') {
      if (constraints.minLength !== undefined && value.length < constraints.minLength) {
        errors.push(`String at ${path} is shorter than minimum length ${constraints.minLength}`);
      }
      if (constraints.maxLength !== undefined && value.length > constraints.maxLength) {
        errors.push(`String at ${path} is longer than maximum length ${constraints.maxLength}`);
      }
      if (constraints.pattern && !new RegExp(constraints.pattern).test(value)) {
        errors.push(`String at ${path} does not match pattern ${constraints.pattern}`);
      }
    }

    if (constraints.enum && !constraints.enum.includes(value)) {
      errors.push(`Value ${value} at ${path} is not in allowed values: ${constraints.enum.join(', ')}`);
    }
  }

  private static getActualType(value: any): string {
    if (value === null) return 'null';
    if (Array.isArray(value)) return 'array';
    if (value instanceof Date) return 'date';
    return typeof value;
  }
}

/**
 * Schema inference utilities
 */
export class SchemaInference {
  /**
   * Infer schema from sample data
   */
  static inferFromData(data: any, _name: string = 'root'): DataSourceSchema {
    if (Array.isArray(data)) {
      if (data.length === 0) {
        return { type: 'array', items: { name: 'item', type: 'string' } };
      }
      
      const itemSchema = this.inferFieldSchema(data[0], 'item');
      return { type: 'array', items: itemSchema };
    }

    if (typeof data === 'object' && data !== null) {
      const properties: Record<string, DataSourceFieldSchema> = {};
      
      for (const [key, value] of Object.entries(data)) {
        properties[key] = this.inferFieldSchema(value, key);
      }

      return {
        type: 'object',
        properties,
        required: Object.keys(properties)
      };
    }

    return {
      type: 'object',
      properties: {
        value: this.inferFieldSchema(data, 'value')
      },
      required: ['value']
    };
  }

  private static inferFieldSchema(value: any, _name: string): DataSourceFieldSchema {
    if (Array.isArray(value)) {
      if (value.length === 0) {
        return { type: 'array', itemType: 'string' };
      }
      
      const firstItem = value[0];
      
      // Use simplified format for simple types (non-objects)
      if (typeof firstItem !== 'object' || firstItem === null) {
        const itemType = this.getBasicType(firstItem);
        return {
          type: 'array',
          itemType
        };
      }
      
      // For object arrays, check if all items have same structure
      const itemFields: Record<string, 'string' | 'number' | 'boolean' | 'date' | DataSourceFieldSchema> = {};
      if (typeof firstItem === 'object' && firstItem !== null) {
        for (const [key, val] of Object.entries(firstItem)) {
          const fieldType = this.getBasicType(val);
          itemFields[key] = fieldType;
        }
      }
      
      return {
        type: 'array',
        itemType: 'object',
        itemFields
      };
    }

    if (typeof value === 'object' && value !== null) {
      const properties: Record<string, DataSourceFieldSchema> = {};
      
      for (const [key, val] of Object.entries(value)) {
        properties[key] = this.inferFieldSchema(val, key);
      }

      return {
        type: 'object',
        properties
      };
    }

    return {
      type: this.getBasicType(value)
    };
  }

  private static getBasicType(value: any): 'string' | 'number' | 'boolean' | 'date' {
    if (typeof value === 'number') return 'number';
    if (typeof value === 'boolean') return 'boolean';
    if (value instanceof Date) return 'date';
    return 'string';
  }
}
