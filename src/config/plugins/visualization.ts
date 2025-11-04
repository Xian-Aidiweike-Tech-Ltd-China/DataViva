/**
 * Visualization Plugins Configuration
 * 
 * This file contains all visualization plugin definitions.
 * To add a new visualization plugin, add an entry to the plugins array.
 */

import type { PluginConfig } from '../types';

export const visualizationPlugins: PluginConfig[] = [
  {
    id: 'echarts',
    name: 'ECharts Plugin',
    category: 'visualization',
    importPath: '@/plugins/visualization/echarts-plugin/src/index',
    type: 'chart',
    description: 'ECharts-based chart visualization plugin',
    capabilities: ['render', 'update', 'resize', 'interactive', 'export'],
    configSchema: {
      type: 'object',
      properties: {
        options: {
          type: 'object',
          description: 'ECharts configuration options'
        },
        theme: {
          type: 'string',
          description: 'Chart theme name',
          default: 'default'
        },
        renderer: {
          type: 'string',
          enum: ['canvas', 'svg'],
          default: 'canvas'
        },
        responsive: {
          type: 'boolean',
          description: 'Enable responsive chart',
          default: true
        }
      },
      required: ['options']
    }
  },
  {
    id: 'modal',
    name: 'Modal Plugin',
    category: 'visualization',
    importPath: '@/plugins/visualization/modal-plugin/src/index',
    type: 'control',
    description: 'Highly customizable modal with fixed and draggable modes',
    capabilities: ['render', 'update', 'resize', 'interactive'],
    configSchema: {
      type: 'object',
      properties: {
        modalId: { type: 'string' },
        open: { type: 'boolean' },
        title: { type: 'string' },
        showHeader: { type: 'boolean' },
        showCloseButton: { type: 'boolean' },
        size: { type: 'object' },
        mode: { type: 'string', enum: ['fixed', 'draggable'] },
        position: { type: 'object' },
        backdrop: { type: 'object' },
        closeOnEsc: { type: 'boolean' },
        closable: { type: 'boolean' },
        zIndex: { type: 'number' },
        className: { type: 'string' },
        style: { type: 'object' },
        overlayClassName: { type: 'string' },
        overlayStyle: { type: 'object' },
        aria: { type: 'object' },
        footer: { type: 'object' },
        openEventName: { type: 'string' },
        closeEventName: { type: 'string' }
      },
      required: ['modalId']
    }
  },
  {
    id: 'table',
    name: 'Table Plugin',
    category: 'visualization',
    importPath: '@/plugins/visualization/table-plugin/src/index',
    type: 'table',
    description: 'Data table visualization plugin',
    capabilities: ['render', 'update', 'resize', 'sort', 'filter', 'pagination', 'export'],
    configSchema: {
      type: 'object',
      properties: {
        columns: {
          type: 'array',
          description: 'Table column definitions'
        },
        data: {
          type: 'array',
          description: 'Table data'
        },
        pagination: {
          type: 'boolean',
          default: true
        },
        sorting: {
          type: 'boolean',
          default: true
        },
        filtering: {
          type: 'boolean',
          default: true
        },
        // Styling properties
        headerStyle: {
          type: 'object',
          description: 'Header styling configuration',
          properties: {
            backgroundColor: { type: 'string' },
            color: { type: 'string' },
            fontSize: { type: 'string' },
            fontWeight: { type: 'string' },
            padding: { type: 'string' }
          }
        },
        cardStyle: {
          type: 'object',
          description: 'Card styling configuration',
          properties: {
            backgroundColor: { type: 'string' },
            border: { type: 'string' },
            borderRadius: { type: 'string' },
            padding: { type: 'string' },
            boxShadow: { type: 'string' }
          }
        },
        contentStyle: {
          type: 'object',
          description: 'Content styling configuration',
          properties: {
            backgroundColor: { type: 'string' },
            color: { type: 'string' },
            fontSize: { type: 'string' },
            padding: { type: 'string' }
          }
        }
      }
    }
  },
  {
    id: 'panel',
    name: 'Panel Plugin',
    category: 'visualization',
    importPath: '@/plugins/visualization/panel-plugin/src/index',
    type: 'container',
    description: 'Container panel for grouping other plugins',
    capabilities: ['render', 'update', 'resize', 'layout'],
    configSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Panel title'
        },
        layout: {
          type: 'string',
          enum: ['flex', 'grid', 'absolute'],
          default: 'flex'
        },
        background: {
          type: 'string',
          description: 'Panel background color'
        },
        padding: {
          type: 'string',
          default: '16px'
        },
        // Styling properties
        headerStyle: {
          type: 'object',
          description: 'Header styling configuration',
          properties: {
            backgroundColor: { type: 'string' },
            color: { type: 'string' },
            fontSize: { type: 'string' },
            fontWeight: { type: 'string' },
            padding: { type: 'string' },
            borderBottom: { type: 'string' }
          }
        },
        cardStyle: {
          type: 'object',
          description: 'Card styling configuration',
          properties: {
            backgroundColor: { type: 'string' },
            border: { type: 'string' },
            borderRadius: { type: 'string' },
            padding: { type: 'string' },
            boxShadow: { type: 'string' }
          }
        },
        contentStyle: {
          type: 'object',
          description: 'Content styling configuration',
          properties: {
            backgroundColor: { type: 'string' },
            color: { type: 'string' },
            fontSize: { type: 'string' },
            padding: { type: 'string' }
          }
        }
      }
    }
  },
  {
    id: 'gis-plugin',
    name: 'GIS Plugin',
    category: 'visualization',
    importPath: '@/plugins/visualization/gis-plugin/src/index',
    type: 'map',
    description: 'CesiumJS-based 3D map visualization plugin',
    capabilities: ['render', 'update', 'resize', 'interactive', '3d'],
    configSchema: {
      type: 'object',
      properties: {
        accessToken: {
          type: 'string',
          description: 'Cesium Ion access token'
        },
        initialView: {
          type: 'object',
          properties: {
            longitude: { type: 'number' },
            latitude: { type: 'number' },
            height: { type: 'number' }
          }
        },
        terrain: {
          type: 'object',
          properties: {
            provider: { type: 'string', default: 'cesium-world-terrain' }
          }
        },
        entities: {
          type: 'array',
          description: '3D entities to display on the map'
        },
        controls: {
          type: 'object',
          description: 'Map control configuration'
        }
      }
    }
  },
  {
    id: 'button-group',
    name: 'Button Group Plugin',
    category: 'visualization',
    importPath: '@/plugins/visualization/button-group-plugin/src/index',
    type: 'control',
    description: 'Customizable button group plugin with event handling and full style customization',
    capabilities: ['render', 'update', 'resize', 'interactive', 'event-emission'],
    configSchema: {
      type: 'object',
      properties: {
        buttons: {
          type: 'array',
          description: 'Array of button configurations',
          minItems: 1,
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              label: { type: 'string' },
              icon: { type: 'string' },
              action: {
                type: 'string',
                enum: ['event', 'navigate', 'custom', 'callback']
              },
              eventName: { type: 'string' },
              target: { type: 'string' },
              customHandler: { type: 'string' },
              disabled: { type: 'boolean' },
              tooltip: { type: 'string' },
              visible: { type: 'boolean' },
              buttonStyle: { type: 'object' }
            },
            required: ['id', 'label', 'action']
          }
        },
        layout: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['horizontal', 'vertical'] },
            direction: { type: 'string' },
            wrap: { type: 'boolean' },
            gap: { type: ['string', 'number'] }
          }
        },
        alignment: {
          type: 'object',
          properties: {
            horizontal: { type: 'string' },
            vertical: { type: 'string' }
          }
        },
        containerStyle: { type: 'object' },
        enableActiveState: { type: 'boolean' },
        activeButtonId: { type: 'string' }
      },
      required: ['buttons']
    }
  },
  {
    id: 'view-switcher',
    name: 'View Switcher Plugin',
    category: 'visualization',
    importPath: '@/plugins/visualization/view-switcher-plugin/src/index',
    type: 'control',
    description: 'Container plugin for switching between multiple views with configurable button group and layout',
    capabilities: ['render', 'update', 'resize', 'layout', 'child-management', 'interactive'],
    configSchema: {
      type: 'object',
      properties: {
        views: {
          type: 'array',
          description: 'Array of view configurations',
          minItems: 1,
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              label: { type: 'string' },
              icon: { type: 'string' },
              disabled: { type: 'boolean' },
              visible: { type: 'boolean' },
              plugins: {
                type: 'array',
                description: 'Child plugins for this view'
              }
            },
            required: ['id', 'label']
          }
        },
        defaultView: { type: 'string' },
        buttonGroup: {
          type: 'object',
          properties: {
            position: { type: 'string', enum: ['top', 'bottom', 'left', 'right', 'absolute'] },
            orientation: { type: 'string', enum: ['horizontal', 'vertical'] },
            alignment: { type: 'object' },
            gap: { type: ['string', 'number'] },
            wrap: { type: 'boolean' },
            style: { type: 'object' },
            buttonStyle: { type: 'object' },
            absolute: { type: 'object' }
          }
        },
        layout: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['grid', 'flex', 'absolute'] },
            gridColumns: { type: 'number' },
            gridRows: { type: 'number' },
            direction: { type: 'string', enum: ['row', 'column'] },
            justifyContent: { type: 'string' },
            alignItems: { type: 'string' },
            gap: { type: ['number', 'string'] }
          }
        },
        containerStyle: { type: 'object' },
        animation: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['none', 'fade', 'slide', 'zoom'] },
            duration: { type: 'number' },
            easing: { type: 'string' }
          }
        },
        events: {
          type: 'object',
          properties: {
            onViewChange: { type: 'string' }
          }
        }
      },
      required: ['views']
    }
  }
];
