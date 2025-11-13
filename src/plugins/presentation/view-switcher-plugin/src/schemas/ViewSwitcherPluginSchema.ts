/**
 * View Switcher Plugin Configuration Schema
 */

import type { ViewSwitcherPluginConfig } from '../types';

export const VIEW_SWITCHER_PLUGIN_SCHEMA = {
  type: 'object',
  properties: {
    views: {
      type: 'array',
      description: 'Array of view configurations',
      minItems: 1,
      items: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: 'Unique view identifier'
          },
          label: {
            type: 'string',
            description: 'View label displayed in button'
          },
          icon: {
            type: 'string',
            description: 'Icon emoji or character for the view'
          },
          disabled: {
            type: 'boolean',
            description: 'Whether the view is disabled',
            default: false
          },
          visible: {
            type: 'boolean',
            description: 'Whether the view button is visible',
            default: true
          },
          plugins: {
            type: 'array',
            description: 'Child plugins for this view',
            items: {
              type: 'object',
              properties: {
                id: {
                  type: 'string',
                  description: 'Child plugin ID'
                },
                pluginId: {
                  type: 'string',
                  description: 'Plugin type identifier'
                },
                config: {
                  type: 'object',
                  description: 'Plugin configuration'
                },
                dataSource: {
                  type: ['object', 'string'],
                  description: 'Data source configuration'
                },
                gridColumn: {
                  type: 'object',
                  properties: {
                    start: { type: 'number' },
                    end: { type: 'number' }
                  }
                },
                gridRow: {
                  type: 'object',
                  properties: {
                    start: { type: 'number' },
                    end: { type: 'number' }
                  }
                },
                absolute: {
                  type: 'object',
                  properties: {
                    top: { type: ['string', 'number'] },
                    left: { type: ['string', 'number'] },
                    right: { type: ['string', 'number'] },
                    bottom: { type: ['string', 'number'] },
                    width: { type: ['string', 'number'] },
                    height: { type: ['string', 'number'] },
                    zIndex: { type: 'number' }
                  }
                },
                flex: {
                  type: 'object',
                  properties: {
                    order: { type: 'number' },
                    flex: { type: 'string' },
                    alignSelf: { type: 'string' }
                  }
                }
              },
              required: ['id', 'pluginId']
            }
          }
        },
        required: ['id', 'label']
      }
    },
    defaultView: {
      type: 'string',
      description: 'ID of the default active view'
    },
    buttonGroup: {
      type: 'object',
      description: 'Button group configuration',
      properties: {
        position: {
          type: 'string',
          enum: ['top', 'bottom', 'left', 'right', 'absolute'],
          description: 'Position of button group',
          default: 'top'
        },
        absolute: {
          type: 'object',
          properties: {
            top: { type: ['string', 'number'] },
            left: { type: ['string', 'number'] },
            right: { type: ['string', 'number'] },
            bottom: { type: ['string', 'number'] },
            zIndex: { type: 'number' }
          }
        },
        orientation: {
          type: 'string',
          enum: ['horizontal', 'vertical'],
          description: 'Button group orientation',
          default: 'horizontal'
        },
        alignment: {
          type: 'object',
          properties: {
            horizontal: {
              type: 'string',
              enum: ['left', 'center', 'right', 'space-between', 'space-around', 'space-evenly']
            },
            vertical: {
              type: 'string',
              enum: ['top', 'center', 'bottom', 'stretch']
            }
          }
        },
        gap: {
          type: ['string', 'number'],
          description: 'Gap between buttons',
          default: '8px'
        },
        spacing: {
          type: ['string', 'number'],
          description: 'Margin between button group and view container',
          default: '16px'
        },
        wrap: {
          type: 'boolean',
          description: 'Allow buttons to wrap',
          default: false
        },
        style: {
          type: 'object',
          properties: {
            backgroundColor: { type: 'string' },
            padding: { type: 'string' },
            margin: { type: 'string' },
            borderRadius: { type: 'string' },
            border: { type: 'string' },
            boxShadow: { type: 'string' }
          }
        },
        buttonStyle: {
          type: 'object',
          properties: {
            size: {
              type: 'string',
              enum: ['tiny', 'small', 'medium', 'large']
            },
            type: {
              type: 'string',
              enum: ['primary', 'default', 'tertiary', 'info', 'success', 'warning', 'error']
            },
            variant: {
              type: 'string',
              enum: ['default', 'dashed', 'text']
            },
            shape: {
              type: 'string',
              enum: ['round', 'square', 'circle']
            },
            color: { type: 'string' },
            activeColor: { type: 'string' },
            textColor: { type: 'string' },
            activeTextColor: { type: 'string' },
            borderColor: { type: 'string' },
            activeBorderColor: { type: 'string' },
            padding: { type: 'string' },
            fontSize: { type: 'string' },
            fontWeight: { type: ['string', 'number'] },
            borderRadius: { type: 'string' },
            boxShadow: { type: 'string' },
            activeBoxShadow: { type: 'string' },
            // Hover state styling
            hoverColor: { type: 'string' },
            hoverTextColor: { type: 'string' },
            hoverBorderColor: { type: 'string' },
            // Icon styling
            iconSize: { type: ['string', 'number'] },
            iconColor: { type: 'string' }
          }
        }
      }
    },
    layout: {
      type: 'object',
      description: 'Layout configuration for view containers',
      properties: {
        type: {
          type: 'string',
          enum: ['grid', 'flex', 'absolute'],
          description: 'Layout type',
          default: 'flex'
        },
        gridColumns: {
          type: 'number',
          description: 'Number of grid columns (for grid layout)',
          default: 12
        },
        gridRows: {
          type: 'number',
          description: 'Number of grid rows (for grid layout)'
        },
        direction: {
          type: 'string',
          enum: ['row', 'column'],
          description: 'Flex direction (for flex layout)',
          default: 'column'
        },
        justifyContent: {
          type: 'string',
          enum: ['start', 'end', 'center', 'space-between', 'space-around', 'space-evenly'],
          description: 'Justify content (for flex layout)'
        },
        alignItems: {
          type: 'string',
          enum: ['start', 'end', 'center', 'stretch', 'baseline'],
          description: 'Align items (for flex layout)'
        },
        gap: {
          type: ['number', 'string'],
          description: 'Gap between items',
          default: 16
        }
      },
      default: {
        type: 'flex',
        direction: 'column',
        gap: 16
      }
    },
    containerStyle: {
      type: 'object',
      description: 'Container styling',
      properties: {
        backgroundColor: { type: 'string' },
        borderRadius: { type: 'string' },
        border: { type: 'string' },
        padding: { type: 'string' },
        margin: { type: 'string' },
        boxShadow: { type: 'string' }
      }
    },
    animation: {
      type: 'object',
      description: 'View transition animation',
      properties: {
        type: {
          type: 'string',
          enum: ['none', 'fade', 'slide', 'zoom'],
          default: 'fade'
        },
        duration: {
          type: 'number',
          description: 'Animation duration in milliseconds',
          default: 300
        },
        easing: {
          type: 'string',
          description: 'Animation easing function',
          default: 'ease-in-out'
        }
      }
    },
    events: {
      type: 'object',
      description: 'Event configuration',
      properties: {
        onViewChange: {
          type: 'string',
          description: 'Event name to emit when view changes'
        }
      }
    }
  },
  required: ['views']
};

export const DEFAULT_VIEW_SWITCHER_CONFIG: ViewSwitcherPluginConfig = {
  views: [],
  defaultView: undefined,
  buttonGroup: {
    position: 'top',
    orientation: 'horizontal',
    alignment: {
      horizontal: 'center',
      vertical: 'center'
    },
    gap: '8px',
    spacing: '16px',
    wrap: false
  },
  layout: {
    type: 'flex',
    direction: 'column',
    gap: 16
  },
  animation: {
    type: 'fade',
    duration: 300,
    easing: 'ease-in-out'
  }
};

/**
 * Validate view switcher configuration
 */
export function validateViewSwitcherConfig(config: any): { isValid: boolean; errors?: string[] } {
  const errors: string[] = [];

  if (!config || typeof config !== 'object') {
    return { isValid: false, errors: ['Configuration must be an object'] };
  }

  if (!config.views || !Array.isArray(config.views) || config.views.length === 0) {
    errors.push('At least one view is required');
  }

  if (config.views && Array.isArray(config.views)) {
    config.views.forEach((view: any, index: number) => {
      if (!view.id || typeof view.id !== 'string') {
        errors.push(`View at index ${index} must have a valid id`);
      }
      if (!view.label || typeof view.label !== 'string') {
        errors.push(`View at index ${index} must have a valid label`);
      }
    });
  }

  if (config.defaultView && !config.views?.some((v: any) => v.id === config.defaultView)) {
    errors.push('defaultView must match one of the view IDs');
  }

  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined
  };
}

