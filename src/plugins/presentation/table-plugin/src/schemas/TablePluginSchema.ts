/**
 * Table Plugin Configuration Schema
 * 
 * This schema defines the configuration structure for the table visualization plugin.
 * It provides comprehensive validation and type safety for plugin configuration.
 */

export const TABLE_PLUGIN_SCHEMA = {
  type: 'object',
  properties: {
    data: {
      type: 'array',
      description: 'Table data array of objects',
      items: {
        type: 'object',
        additionalProperties: true
      }
    },
    paginationStyles: {
      type: 'object',
      description: 'Optional styles for pagination area',
      properties: {
        marginTop: {
          type: 'string',
          description: 'CSS margin-top for pagination area'
        },
        padding: {
          type: 'string',
          description: 'CSS padding for pagination area'
        },
        backgroundColor: {
          type: 'string',
          description: 'CSS background-color for pagination area'
        },
        borderRadius: {
          type: 'string',
          description: 'CSS border-radius for pagination area'
        }
      },
      additionalProperties: true
    },
    fieldMapping: {
      type: 'object',
      description: 'Field pointers for table plugin (preferred name). Configured at plugin-node level (outside config) for consistency across plugins.',
      properties: {
        rowsField: {
          type: 'string',
          description: 'Field path in extracted value to use as table rows (e.g. "rows", "result.items", "data[0].rows")'
        },
        valueField: {
          type: 'string',
          description: 'Alias of rowsField for compatibility'
        }
      },
      additionalProperties: true
    },
    dataFormat: {
      type: 'object',
      description: 'Legacy name: field pointers for table plugin (e.g. rowsField). Configured at plugin-node level (outside config).',
      properties: {
        rowsField: {
          type: 'string',
          description: 'Field path in extracted value to use as table rows (e.g. "rows", "result.items", "data[0].rows")'
        },
        valueField: {
          type: 'string',
          description: 'Alias of rowsField for compatibility'
        }
      },
      additionalProperties: true
    },
    transforms: {
      type: 'array',
      description: 'Dataset transforms pipeline (preferred name). Each item maps sourceField -> targetField with optional transformation.',
      items: { type: 'object', additionalProperties: true }
    },
    dataMapping: {
      description: 'Legacy name: dataset transforms (array) OR legacy table row extraction config (object with valueField)',
      oneOf: [
        {
          type: 'array',
          items: { type: 'object', additionalProperties: true }
        },
        {
          type: 'object',
          properties: {
            valueField: {
              type: 'string',
              description: 'Legacy: Field path in extracted value to use as table rows'
            }
          },
          additionalProperties: true
        }
      ]
    },
    columns: {
      type: 'array',
      description: 'Column definitions',
      items: {
        type: 'object',
        properties: {
          key: { 
            type: 'string',
            description: 'Column key (data property name)'
          },
          title: { 
            type: 'string',
            description: 'Column display title'
          },
          type: { 
            type: 'string', 
            enum: ['text', 'number', 'date', 'boolean', 'custom'],
            description: 'Column data type',
            default: 'text'
          },
          sortable: { 
            type: 'boolean', 
            description: 'Whether column is sortable',
            default: true 
          },
          filterable: {
            type: 'boolean',
            description: 'Whether column is filterable',
            default: false
          },
          width: { 
            oneOf: [
              { type: 'number', minimum: 50 },
              { type: 'string', pattern: '^\\d+(\\.\\d+)?%$' }
            ],
            description: 'Column width in pixels or percentage'
          },
          minWidth: {
            oneOf: [
              { type: 'number', minimum: 50 },
              { type: 'string', pattern: '^\\d+(\\.\\d+)?%$' }
            ],
            description: 'Minimum column width in pixels or percentage'
          },
          maxWidth: {
            oneOf: [
              { type: 'number', minimum: 50 },
              { type: 'string', pattern: '^\\d+(\\.\\d+)?%$' }
            ],
            description: 'Maximum column width in pixels or percentage'
          },
          align: { 
            type: 'string', 
            enum: ['left', 'center', 'right'],
            description: 'Text alignment',
            default: 'left'
          },
          ellipsis: { 
            type: 'boolean', 
            description: 'Enable text ellipsis for overflow',
            default: false 
          },
          resizable: {
            type: 'boolean',
            description: 'Whether column is resizable',
            default: true
          },
          fixed: {
            type: 'string',
            enum: ['left', 'right'],
            description: 'Fixed column position'
          },
          render: {
            type: 'string',
            description: 'Custom render function name'
          },
          formatter: {
            type: 'string',
            description: 'Data formatter function name'
          },
          sorter: {
            type: 'string',
            description: 'Custom sort function name'
          },
          filterOptions: {
            type: 'array',
            description: 'Filter options for select filters',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                value: { type: 'string' }
              }
            }
          }
        },
        required: ['key', 'title']
      }
    },
    pagination: {
      type: 'object',
      description: 'Pagination configuration',
      properties: {
        enabled: { 
          type: 'boolean', 
          description: 'Enable pagination',
          default: true 
        },
        pageSize: { 
          type: 'number', 
          description: 'Items per page',
          default: 10,
          minimum: 1,
          maximum: 1000
        },
        pageSizes: { 
          type: 'array', 
          items: { type: 'number' }, 
          description: 'Available page sizes',
          default: [10, 25, 50, 100] 
        },
        showSizePicker: {
          type: 'boolean',
          description: 'Show page size picker',
          default: true
        },
        showQuickJumper: {
          type: 'boolean',
          description: 'Show quick page jumper',
          default: false
        },
        showTotal: {
          type: 'boolean',
          description: 'Show total items count',
          default: true
        }
      }
    },
    sorting: {
      type: 'object',
      description: 'Sorting configuration',
      properties: {
        enabled: {
          type: 'boolean',
          description: 'Enable sorting',
          default: true
        },
        multiple: {
          type: 'boolean',
          description: 'Allow multiple column sorting',
          default: false
        },
        defaultSortOrder: {
          type: 'array',
          description: 'Default sort order',
          items: {
            type: 'object',
            properties: {
              columnKey: { type: 'string' },
              order: { type: 'string', enum: ['ascend', 'descend'] }
            }
          }
        }
      }
    },
    filtering: {
      type: 'object',
      description: 'Filtering configuration',
      properties: {
        enabled: {
          type: 'boolean',
          description: 'Enable filtering',
          default: false
        },
        multiple: {
          type: 'boolean',
          description: 'Allow multiple filters',
          default: true
        },
        clearable: {
          type: 'boolean',
          description: 'Allow clearing filters',
          default: true
        }
      }
    },
    selection: {
      type: 'object',
      description: 'Row selection configuration',
      properties: {
        enabled: {
          type: 'boolean',
          description: 'Enable row selection',
          default: false
        },
        multiple: {
          type: 'boolean',
          description: 'Allow multiple row selection',
          default: true
        },
        type: {
          type: 'string',
          enum: ['checkbox', 'radio'],
          default: 'checkbox'
        }
      }
    },
    styles: {
      type: 'object',
      description: 'Table styling configuration',
      properties: {
        size: {
          type: 'string',
          enum: ['small', 'medium', 'large'],
          description: 'Table size',
          default: 'medium'
        },
        bordered: {
          type: 'boolean',
          description: 'Show table borders',
          default: false
        },
        striped: {
          type: 'boolean',
          description: 'Alternating row colors',
          default: false
        },
        stripedBackgroundColor: {
          type: 'string',
          description: 'Striped row background color (unified alias of stripedBackgroundColor)'
        },
        hoverable: {
          type: 'boolean',
          description: 'Row hover effects',
          default: true
        },
        hoverBackgroundColor: {
          type: 'string',
          description: 'Hover row background color (unified alias of hoverBackgroundColor)'
        },
        scrollbarStyles: {
          type: 'object',
          description: 'Unified scrollbar styles (alias of scrollbarTrackColor/scrollbarThumbColor/scrollbarThumbHoverColor)',
          properties: {
            trackColor: {
              type: 'string',
              description: 'Scrollbar track color'
            },
            thumbColor: {
              type: 'string',
              description: 'Scrollbar thumb color'
            },
            thumbHoverColor: {
              type: 'string',
              description: 'Scrollbar thumb hover color'
            }
          },
          additionalProperties: true
        },
        compact: {
          type: 'boolean',
          description: 'Compact table layout',
          default: false
        },
        height: {
          type: 'number',
          description: 'Fixed table height in pixels',
          minimum: 100
        },
        maxHeight: {
          type: 'number',
          description: 'Maximum table height in pixels',
          minimum: 100
        },
        loading: {
          type: 'boolean',
          description: 'Show loading state',
          default: false
        }
      },
      additionalProperties: true
    },
    containerStyles: {
      type: 'object',
      description: 'Unified container CSS styles for the table plugin (applied to outer container). Overrides cardStyle when both are provided.',
      additionalProperties: true
    },
    cardStyle: {
      type: 'object',
      description: 'Card container styling configuration',
      properties: {
        backgroundColor: { type: 'string', description: 'Background color' },
        border: { type: 'string', description: 'Border' },
        borderRadius: { type: 'string', description: 'Border radius' },
        padding: { type: 'string', description: 'Padding' },
        boxShadow: { type: 'string', description: 'Box shadow' },
        overflow: { type: 'string', description: 'Overflow' }
      },
      additionalProperties: true
    },
    contentStyle: {
      type: 'object',
      description: 'Content area styling configuration',
      properties: {
        backgroundColor: { type: 'string', description: 'Background color' },
        color: { type: 'string', description: 'Text color' },
        fontSize: { type: 'string', description: 'Font size' },
        padding: { type: 'string', description: 'Padding' }
      },
      additionalProperties: true
    },
    cellStyle: {
      type: 'object',
      description: 'Cell styling configuration',
      properties: {
        padding: { type: 'string', description: 'Padding' },
        fontSize: { type: 'string', description: 'Font size' },
        color: { type: 'string', description: 'Text color' }
      },
      additionalProperties: true
    },
    hoverRowStyle: {
      type: 'object',
      description: 'Hover row styling configuration',
      properties: {
        backgroundColor: { type: 'string', description: 'Background color on hover' }
      },
      additionalProperties: true
    },
    backgroundColor: {
      type: 'string',
      description: 'Table background color'
    },
    stripedBackgroundColor: {
      type: 'string',
      description: 'Striped row background color'
    },
    hoverBackgroundColor: {
      type: 'string',
      description: 'Hover row background color'
    },
    scrollbarTrackColor: {
      type: 'string',
      description: 'Scrollbar track color'
    },
    scrollbarThumbColor: {
      type: 'string',
      description: 'Scrollbar thumb color'
    },
    scrollbarThumbHoverColor: {
      type: 'string',
      description: 'Scrollbar thumb hover color'
    },
    dataChangeAnimation: {
      type: 'object',
      description: 'Data change animation configuration',
      properties: {
        enabled: { type: 'boolean', default: false, description: 'Enable animation' },
        type: { type: 'string', enum: ['fade', 'slide', 'pulse', 'highlight', 'none'], description: 'Animation type' },
        duration: { type: 'number', description: 'Animation duration in milliseconds' },
        easing: { type: 'string', enum: ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'], description: 'Animation easing' },
        target: { type: 'string', enum: ['row', 'cell', 'all'], description: 'Animation target' },
        highlightColor: { type: 'string', description: 'Highlight color for highlight animation' }
      },
      additionalProperties: true
    },
    export: {
      type: 'object',
      description: 'Export configuration',
      properties: {
        enabled: {
          type: 'boolean',
          description: 'Enable export functionality',
          default: false
        },
        formats: {
          type: 'array',
          description: 'Available export formats',
          items: {
            type: 'string',
            enum: ['csv', 'excel', 'pdf', 'json']
          },
          default: ['csv', 'excel']
        },
        filename: {
          type: 'string',
          description: 'Default export filename',
          default: 'table-export'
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
  required: ['data', 'columns'],
  additionalProperties: true
};

/**
 * Validate table plugin configuration
 */
export function validateTableConfig(config: any): { isValid: boolean; errors?: string[]; warnings?: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!config) {
    errors.push('Configuration is required');
    return { isValid: false, errors };
  }

  if (!config.data) {
    errors.push('Table data is required');
  } else if (!Array.isArray(config.data)) {
    errors.push('Table data must be an array');
  }

  if (!config.columns) {
    errors.push('Column definitions are required');
  } else if (!Array.isArray(config.columns)) {
    errors.push('Column definitions must be an array');
  } else {
    config.columns.forEach((column: any, index: number) => {
      if (!column.key) {
        errors.push(`Column ${index}: key is required`);
      }
      if (!column.title) {
        errors.push(`Column ${index}: title is required`);
      }
      if (column.type && !['text', 'number', 'date', 'boolean', 'custom'].includes(column.type)) {
        errors.push(`Column ${index}: type must be one of: text, number, date, boolean, custom`);
      }
      if (column.width) {
        if (typeof column.width === 'string' && column.width.endsWith('%')) {
          // Percentage width is valid
          const percentage = parseFloat(column.width);
          if (isNaN(percentage) || percentage <= 0 || percentage > 100) {
            errors.push(`Column ${index}: width percentage must be between 0 and 100`);
          }
        } else if (typeof column.width === 'number') {
          if (column.width < 50) {
            errors.push(`Column ${index}: width must be a number >= 50`);
          }
        } else {
          errors.push(`Column ${index}: width must be a number >= 50 or a percentage string`);
        }
      }
    });
  }

  if (config.pagination?.pageSize && (typeof config.pagination.pageSize !== 'number' || config.pagination.pageSize < 1)) {
    errors.push('Pagination page size must be a number >= 1');
  }

  if (config.styles?.height && (typeof config.styles.height !== 'number' || config.styles.height < 100)) {
    errors.push('Table height must be a number >= 100');
  }

  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined,
    warnings: warnings.length > 0 ? warnings : undefined
  };
}

/**
 * Default table plugin configuration
 */
export const DEFAULT_TABLE_CONFIG = {
  data: [],
  columns: [],
  dataMapping: {},
  pagination: {
    enabled: true,
    pageSize: 10,
    pageSizes: [10, 25, 50, 100],
    showSizePicker: true,
    showQuickJumper: false,
    showTotal: true
  },
  sorting: {
    enabled: true,
    multiple: false
  },
  filtering: {
    enabled: false,
    multiple: true,
    clearable: true
  },
  selection: {
    enabled: false,
    multiple: true,
    type: 'checkbox'
  },
  styles: {
    size: 'medium',
    bordered: false,
    striped: false,
    hoverable: true,
    loading: false
  },
  export: {
    enabled: false,
    formats: ['csv', 'excel'],
    filename: 'table-export'
  },
  events: {}
};

