/**
 * Static Data Plugin Configuration Schema
 */

export const STATIC_DATA_PLUGIN_SCHEMA = {
  type: 'object',
  properties: {
    data: {
      type: 'array',
      description: 'Static data array',
      items: { type: 'object' }
    },
    schema: {
      type: 'object',
      description: 'Data schema definition',
      properties: {
        fields: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              type: { type: 'string' },
              description: { type: 'string' }
            }
          }
        }
      }
    },
    refreshInterval: {
      type: 'number',
      description: 'Data refresh interval in milliseconds',
      default: 0
    }
  },
  required: ['data']
};

export function validateStaticDataConfig(config: any): { isValid: boolean; errors?: string[] } {
  const errors: string[] = [];
  
  if (!config) {
    errors.push('Configuration is required');
    return { isValid: false, errors };
  }
  
  if (!config.data) {
    errors.push('Data is required');
  } else if (!Array.isArray(config.data)) {
    errors.push('Data must be an array');
  }
  
  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined
  };
}

export const DEFAULT_STATIC_DATA_CONFIG = {
  data: [],
  refreshInterval: 0
};

