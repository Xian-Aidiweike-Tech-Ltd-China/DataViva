/**
 * HTTP API Plugin Configuration Schema
 */

export const HTTP_API_PLUGIN_SCHEMA = {
  type: 'object',
  properties: {
    endpoints: {
      type: 'object',
      description: 'API endpoints configuration',
      additionalProperties: { type: 'string' }
    },
    cacheTTL: {
      type: 'number',
      description: 'Cache time-to-live in milliseconds',
      default: 300000
    },
    pollingInterval: {
      type: 'number',
      description: 'Polling interval in milliseconds',
      default: 0
    },
    timeout: {
      type: 'number',
      description: 'Request timeout in milliseconds',
      default: 10000
    },
    retries: {
      type: 'number',
      description: 'Number of retry attempts',
      default: 3
    },
    headers: {
      type: 'object',
      description: 'Default request headers',
      additionalProperties: { type: 'string' }
    }
  },
  required: ['endpoints']
};

export function validateHttpApiConfig(config: any): { isValid: boolean; errors?: string[] } {
  const errors: string[] = [];
  
  if (!config) {
    errors.push('Configuration is required');
    return { isValid: false, errors };
  }
  
  if (!config.endpoints) {
    errors.push('Endpoints configuration is required');
  }
  
  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined
  };
}

export const DEFAULT_HTTP_API_CONFIG = {
  endpoints: {},
  cacheTTL: 300000,
  pollingInterval: 0,
  timeout: 10000,
  retries: 3,
  headers: {}
};

