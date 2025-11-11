/**
 * Button Group Plugin Configuration Schema
 */

export const BUTTON_GROUP_PLUGIN_SCHEMA = {
  type: 'object',
  properties: {
    buttons: {
      type: 'array',
      description: 'Array of button configurations',
      minItems: 1,
      items: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: 'Unique button identifier'
          },
          label: {
            type: 'string',
            description: 'Button label text'
          },
          icon: {
            type: 'string',
            description: 'Button icon (emoji or icon class)'
          },
          action: {
            type: 'string',
            enum: ['event', 'navigate', 'custom', 'callback'],
            description: 'Button action type'
          },
          eventName: {
            type: 'string',
            description: 'Event name to emit (for action: event)'
          },
          eventData: {
            type: 'object',
            description: 'Custom data to include in event payload (for action: event)'
          },
          target: {
            type: 'string',
            description: 'Target page ID or URL (for action: navigate)'
          },
          customHandler: {
            type: 'string',
            description: 'Custom handler function name (for action: custom)'
          },
          disabled: {
            type: 'boolean',
            description: 'Whether the button is disabled'
          },
          tooltip: {
            type: 'string',
            description: 'Button tooltip text'
          },
          visible: {
            type: 'boolean',
            description: 'Whether the button is visible'
          },
          buttonStyle: {
            type: 'object',
            description: 'Custom button styling',
            properties: {
              size: {
                type: 'string',
                enum: ['tiny', 'small', 'medium', 'large']
              },
              type: {
                type: 'string',
                enum: ['default', 'tertiary', 'primary', 'success', 'info', 'warning', 'error']
              },
              variant: {
                type: 'string',
                enum: ['default', 'dashed', 'text']
              },
              shape: {
                type: 'string',
                enum: ['square', 'round', 'circle']
              },
              color: { type: 'string' },
              textColor: { type: 'string' },
              borderColor: { type: 'string' },
              padding: { type: 'string' },
              fontSize: { type: 'string' },
              fontWeight: { type: ['string', 'number'] },
              borderRadius: { type: 'string' },
              boxShadow: { type: 'string' },
              backgroundColor: { type: 'string' },
              activeColor: { type: 'string' },
              activeTextColor: { type: 'string' },
              activeBorderColor: { type: 'string' },
              activeBoxShadow: { type: 'string' },
              hoverColor: { type: 'string' },
              hoverTextColor: { type: 'string' },
              hoverBorderColor: { type: 'string' }
            }
          }
        },
        required: ['id', 'label', 'action']
      }
    },
    layout: {
      type: 'object',
      description: 'Button layout configuration',
      properties: {
        type: {
          type: 'string',
          enum: ['horizontal', 'vertical'],
          default: 'horizontal'
        },
        direction: {
          type: 'string',
          enum: ['row', 'column', 'row-reverse', 'column-reverse']
        },
        wrap: {
          type: 'boolean',
          default: false
        },
        gap: {
          type: ['string', 'number'],
          default: '8px'
        }
      }
    },
    alignment: {
      type: 'object',
      description: 'Button alignment configuration',
      properties: {
        horizontal: {
          type: 'string',
          enum: ['left', 'center', 'right', 'space-between', 'space-around', 'space-evenly']
        },
        vertical: {
          type: 'string',
          enum: ['top', 'middle', 'bottom', 'stretch']
        }
      }
    },
    containerStyle: {
      type: 'object',
      description: 'Container styling',
      properties: {
        padding: { type: 'string' },
        margin: { type: 'string' },
        backgroundColor: { type: 'string' },
        border: { type: 'string' },
        borderRadius: { type: 'string' },
        boxShadow: { type: 'string' },
        width: { type: 'string' },
        height: { type: 'string' },
        display: { type: 'string' },
        justifyContent: { type: 'string' },
        alignItems: { type: 'string' }
      }
    },
    enableActiveState: {
      type: 'boolean',
      description: 'Enable active state tracking',
      default: false
    },
    activeButtonId: {
      type: 'string',
      description: 'Initially active button ID'
    }
  },
  required: ['buttons']
};

export const DEFAULT_BUTTON_GROUP_CONFIG = {
  buttons: [],
  layout: {
    type: 'horizontal' as const,
    direction: 'row' as const,
    wrap: false,
    gap: '8px'
  },
  alignment: {
    horizontal: 'left' as const,
    vertical: 'top' as const
  },
  containerStyle: {
    padding: '0',
    margin: '0',
    backgroundColor: 'transparent'
  },
  enableActiveState: false,
  activeButtonId: ''
};

export function validateButtonGroupConfig(config: any): { isValid: boolean; errors?: string[] } {
  if (!config) {
    return { isValid: false, errors: ['Configuration is required'] };
  }

  const errors: string[] = [];

  if (!config.buttons || !Array.isArray(config.buttons) || config.buttons.length === 0) {
    errors.push('At least one button is required');
  }

  if (config.buttons) {
    config.buttons.forEach((button: any, index: number) => {
      if (!button.id) {
        errors.push(`Button at index ${index} is missing required field: id`);
      }
      if (!button.label) {
        errors.push(`Button at index ${index} is missing required field: label`);
      }
      if (!button.action) {
        errors.push(`Button at index ${index} is missing required field: action`);
      }
      if (button.action === 'event' && !button.eventName) {
        errors.push(`Button at index ${index} with action 'event' requires eventName`);
      }
    });
  }

  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined
  };
}

