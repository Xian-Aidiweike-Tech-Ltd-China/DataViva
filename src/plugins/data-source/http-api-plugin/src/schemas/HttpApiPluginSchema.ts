/**
 * HTTP API Plugin Configuration Schema
 */

import { extractSchemaDefaults } from '@/utils/schema-defaults';

export const HTTP_API_PLUGIN_SCHEMA = {
  type: 'object',
  properties: {
    endpoint: {
      type: 'string',
      description: 'Legacy single endpoint URL (automatically mapped to endpoints.default)'
    },
    endpoints: {
      type: 'object',
      description: 'API endpoints configuration',
      additionalProperties: { type: 'string' },
      default: {}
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
      additionalProperties: { type: 'string' },
      default: {}
    }
  },
  required: []
};

export function validateHttpApiConfig(config: any): { isValid: boolean; errors?: string[] } {
  const errors: string[] = [];
  
  if (!config) {
    errors.push('Configuration is required');
    return { isValid: false, errors };
  }
  
  const hasEndpointsObject =
    config.endpoints && typeof config.endpoints === 'object' && Object.keys(config.endpoints).length > 0;
  const hasLegacyEndpoint = typeof config.endpoint === 'string' && config.endpoint.trim().length > 0;

  if (!hasEndpointsObject && !hasLegacyEndpoint) {
    errors.push('At least one endpoint (endpoint string or endpoints map) is required');
  }
  
  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined
  };
}

export const DEFAULT_HTTP_API_CONFIG = {
  ...(extractSchemaDefaults(HTTP_API_PLUGIN_SCHEMA) ?? {})
};

