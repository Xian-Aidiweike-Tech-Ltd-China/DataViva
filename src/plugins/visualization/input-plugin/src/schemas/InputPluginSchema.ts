/**
 * Input Plugin Configuration Schema
 */

export const INPUT_PLUGIN_SCHEMA = {
  type: 'object',
  properties: {
    type: {
      type: 'string',
      enum: ['text', 'number', 'email', 'password', 'textarea', 'select', 'checkbox', 'radio', 'date', 'range'],
      description: 'Input type',
      default: 'text'
    },
    placeholder: {
      type: 'string',
      description: 'Input placeholder text'
    },
    value: {
      description: 'Input value'
    },
    options: {
      type: 'array',
      description: 'Options for select, radio, checkbox inputs',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          value: { type: 'string' }
        }
      }
    },
    validation: {
      type: 'object',
      description: 'Input validation rules',
      properties: {
        required: { type: 'boolean', default: false },
        minLength: { type: 'number' },
        maxLength: { type: 'number' },
        pattern: { type: 'string' },
        min: { type: 'number' },
        max: { type: 'number' }
      }
    },
    styles: {
      type: 'object',
      description: 'Input styling',
      properties: {
        size: { type: 'string', enum: ['small', 'medium', 'large'], default: 'medium' },
        width: { type: 'string', default: '100%' },
        height: { type: 'string' }
      }
    }
  },
  required: ['type']
};

export function validateInputConfig(config: any): { isValid: boolean; errors?: string[] } {
  const errors: string[] = [];
  
  if (!config) {
    errors.push('Configuration is required');
    return { isValid: false, errors };
  }
  
  if (!config.type) {
    errors.push('Input type is required');
  }
  
  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined
  };
}

export const DEFAULT_INPUT_CONFIG = {
  type: 'text',
  placeholder: '',
  value: '',
  validation: {
    required: false
  },
  styles: {
    size: 'medium',
    width: '100%'
  }
};

