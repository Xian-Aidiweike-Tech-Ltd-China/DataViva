/**
 * Panel Plugin Configuration Schema
 * 
 * This schema defines the configuration structure for the panel visualization plugin.
 * It provides comprehensive validation and type safety for plugin configuration.
 */

export const PANEL_PLUGIN_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Panel title'
    },
    subtitle: {
      type: 'string',
      description: 'Panel subtitle'
    },
    position: {
      type: 'object',
      description: 'Panel position and size',
      properties: {
        x: { type: 'number', description: 'X position in pixels' },
        y: { type: 'number', description: 'Y position in pixels' },
        w: { type: 'number', description: 'Width in pixels', minimum: 100 },
        h: { type: 'number', description: 'Height in pixels', minimum: 100 }
      }
    },
    background: {
      type: 'object',
      description: 'Panel background configuration',
      properties: {
        type: {
          type: 'string',
          enum: ['solid', 'gradient', 'image', 'pattern'],
          description: 'Background type',
          default: 'solid'
        },
        color: {
          type: 'string',
          description: 'Background color (for solid type)',
          pattern: '^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$'
        },
        gradient: {
          type: 'object',
          description: 'Gradient configuration',
          properties: {
            type: {
              type: 'string',
              enum: ['linear', 'radial'],
              description: 'Gradient type',
              default: 'linear'
            },
            colors: {
              type: 'array',
              description: 'Gradient colors',
              items: { type: 'string' },
              minItems: 2
            },
            angle: {
              type: 'number',
              description: 'Gradient angle (for linear)',
              minimum: 0,
              maximum: 360
            },
            position: {
              type: 'string',
              description: 'Gradient position (for radial)'
            }
          }
        },
        image: {
          type: 'object',
          description: 'Background image configuration',
          properties: {
            url: { type: 'string', description: 'Image URL' },
            position: { type: 'string', description: 'Image position' },
            size: {
              type: 'string',
              enum: ['cover', 'contain', 'auto'],
              description: 'Image size',
              default: 'cover'
            },
            repeat: {
              type: 'string',
              enum: ['no-repeat', 'repeat', 'repeat-x', 'repeat-y'],
              description: 'Image repeat',
              default: 'no-repeat'
            },
            opacity: {
              type: 'number',
              description: 'Image opacity',
              minimum: 0,
              maximum: 1
            }
          }
        },
        pattern: {
          type: 'object',
          description: 'Background pattern configuration',
          properties: {
            type: {
              type: 'string',
              enum: ['dots', 'lines', 'grid', 'diagonal'],
              description: 'Pattern type'
            },
            color: { type: 'string', description: 'Pattern color' },
            size: { type: 'number', description: 'Pattern size', minimum: 1 },
            opacity: {
              type: 'number',
              description: 'Pattern opacity',
              minimum: 0,
              maximum: 1
            }
          }
        },
        opacity: {
          type: 'number',
          description: 'Overall background opacity',
          minimum: 0,
          maximum: 1
        }
      }
    },
    layout: {
      type: 'object',
      description: 'Panel layout configuration',
      properties: {
        type: {
          type: 'string',
          enum: ['flex', 'grid', 'absolute'],
          description: 'Layout type',
          default: 'flex'
        },
        direction: {
          type: 'string',
          enum: ['row', 'column'],
          description: 'Flex direction',
          default: 'column'
        },
        gap: {
          type: 'number',
          description: 'Gap between items in pixels',
          minimum: 0
        },
        justifyContent: {
          type: 'string',
          enum: ['start', 'end', 'center', 'space-between', 'space-around', 'space-evenly'],
          description: 'Justify content',
          default: 'start'
        },
        alignItems: {
          type: 'string',
          enum: ['start', 'end', 'center', 'stretch', 'baseline'],
          description: 'Align items',
          default: 'start'
        },
        gridColumns: {
          type: 'number',
          description: 'Number of grid columns',
          minimum: 1
        }
      }
    },
    children: {
      type: 'array',
      description: 'Child plugins configuration',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Child plugin ID' },
          type: { type: 'string', description: 'Child plugin type' },
          config: { type: 'object', description: 'Child plugin configuration' },
          position: {
            type: 'object',
            description: 'Child plugin position',
            properties: {
              x: { type: 'number' },
              y: { type: 'number' },
              w: { type: 'number' },
              h: { type: 'number' }
            }
          },
          visible: { type: 'boolean', description: 'Child plugin visibility', default: true },
          locked: { type: 'boolean', description: 'Child plugin locked state', default: false },
          showEvent: { type: 'string', description: 'Event name that shows this child plugin' },
          hideEvent: { type: 'string', description: 'Event name that hides this child plugin' }
        },
        required: ['id', 'type']
      }
    },
    styles: {
      type: 'object',
      description: 'Panel styling configuration',
      properties: {
        padding: {
          type: 'string',
          description: 'Panel padding (CSS value)',
          default: '16px'
        },
        margin: {
          type: 'string',
          description: 'Panel margin (CSS value)',
          default: '0'
        },
        borderRadius: {
          type: 'string',
          description: 'Panel border radius (CSS value)',
          default: '8px'
        },
        border: {
          type: 'string',
          description: 'Panel border (CSS value)',
          default: '1px solid #e0e0e0'
        },
        boxShadow: {
          type: 'string',
          description: 'Panel box shadow (CSS value)',
          default: '0 2px 8px rgba(0, 0, 0, 0.1)'
        },
        zIndex: {
          type: 'number',
          description: 'Panel z-index',
          default: 1
        },
        cardStyles: {
          type: 'object',
          description: 'Unified card styles (alias of cardStyle)',
          additionalProperties: true
        },
        headerStyles: {
          type: 'object',
          description: 'Unified header styles (alias of headerStyle)',
          additionalProperties: true
        },
        contentStyles: {
          type: 'object',
          description: 'Unified content styles (alias of contentStyle)',
          additionalProperties: true
        }
      },
      additionalProperties: true
    },

    // Additional styling properties
    cardStyle: {
      type: 'object',
      description: 'Card container styling configuration',
      properties: {
        background: { type: 'string', description: 'Background color or gradient' },
        backgroundColor: { type: 'string', description: 'Background color' },
        borderRadius: { type: 'string', description: 'Border radius' },
        border: { type: 'string', description: 'Border' },
        boxShadow: { type: 'string', description: 'Box shadow' },
        padding: { type: 'string', description: 'Padding' },
        margin: { type: 'string', description: 'Margin' },
        width: { type: 'string', description: 'Width' },
        height: { type: 'string', description: 'Height' },
        overflow: { type: 'string', description: 'Overflow' }
      },
      additionalProperties: true
    },
    headerStyle: {
      type: 'object',
      description: 'Header styling configuration',
      properties: {
        padding: { type: 'string', description: 'Padding' },
        paddingBottom: { type: 'string', description: 'Bottom padding' },
        background: { type: 'string', description: 'Background color or gradient' },
        backgroundColor: { type: 'string', description: 'Background color' },
        borderBottom: { type: 'string', description: 'Bottom border' },
        fontWeight: { type: 'string', description: 'Font weight' },
        fontSize: { type: 'string', description: 'Font size' },
        color: { type: 'string', description: 'Text color' },
        textAlign: { type: 'string', enum: ['left', 'center', 'right'], description: 'Text alignment' },
        borderRadius: { type: 'string', description: 'Border radius' }
      },
      additionalProperties: true
    },
    contentStyle: {
      type: 'object',
      description: 'Content area styling configuration',
      properties: {
        padding: { type: 'string', description: 'Padding' },
        background: { type: 'string', description: 'Background color or gradient' },
        backgroundColor: { type: 'string', description: 'Background color' },
        color: { type: 'string', description: 'Text color' },
        borderRadius: { type: 'string', description: 'Border radius' },
        overflow: { type: 'string', description: 'Overflow' },
        flex: { type: 'string', description: 'Flex value' }
      },
      additionalProperties: true
    },
    interactions: {
      type: 'object',
      description: 'Panel interaction configuration',
      properties: {
        draggable: {
          type: 'boolean',
          description: 'Enable dragging',
          default: false
        },
        resizable: {
          type: 'boolean',
          description: 'Enable resizing',
          default: false
        },
        selectable: {
          type: 'boolean',
          description: 'Enable selection',
          default: true
        },
        collapsible: {
          type: 'boolean',
          description: 'Enable collapsing',
          default: false
        },
        collapsed: {
          type: 'boolean',
          description: 'Initial collapsed state',
          default: false
        }
      }
    },
    events: {
      type: 'object',
      description: 'Event handlers configuration',
      additionalProperties: {
        type: 'string',
        description: 'Event handler function name'
      }
    }
  },
  required: ['title'],
  additionalProperties: true
};

/**
 * Validate panel plugin configuration
 */
export function validatePanelConfig(config: any): { isValid: boolean; errors?: string[]; warnings?: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!config) {
    errors.push('Configuration is required');
    return { isValid: false, errors };
  }

  if (!config.title) {
    errors.push('Panel title is required');
  }

  if (config.position) {
    if (config.position.w && config.position.w < 100) {
      errors.push('Panel width must be at least 100 pixels');
    }
    if (config.position.h && config.position.h < 100) {
      errors.push('Panel height must be at least 100 pixels');
    }
  }

  if (config.background?.gradient) {
    if (!config.background.gradient.colors || config.background.gradient.colors.length < 2) {
      errors.push('Gradient must have at least 2 colors');
    }
  }

  if (config.background?.image && !config.background.image.url) {
    errors.push('Background image URL is required when using image background');
  }

  if (config.layout?.gridColumns && config.layout.gridColumns < 1) {
    errors.push('Grid columns must be at least 1');
  }

  if (config.children && Array.isArray(config.children)) {
    config.children.forEach((child: any, index: number) => {
      if (!child.id) {
        errors.push(`Child ${index}: id is required`);
      }
      if (!child.type) {
        errors.push(`Child ${index}: type is required`);
      }
    });
  }

  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined,
    warnings: warnings.length > 0 ? warnings : undefined
  };
}

/**
 * Default panel plugin configuration
 */
export const DEFAULT_PANEL_CONFIG = {
  title: 'Panel',
  position: {
    x: 0,
    y: 0,
    w: 400,
    h: 300
  },
  background: {
    type: 'solid',
    color: '#ffffff',
    opacity: 1
  },
  layout: {
    type: 'flex',
    direction: 'column',
    gap: 16,
    justifyContent: 'start',
    alignItems: 'start'
  },
  children: [],
  styles: {
    padding: '16px',
    margin: '0',
    borderRadius: '8px',
    border: '1px solid #e0e0e0',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    zIndex: 1
  },
  interactions: {
    draggable: false,
    resizable: false,
    selectable: true,
    collapsible: false,
    collapsed: false
  },
  events: {}
};

