import { defineComponent, h } from 'vue';
import type { PluginMetadata, IVisualizationPlugin, PluginContext } from '@/types/plugin';

// Plugin metadata
export const metadata: PluginMetadata = {
  id: 'datatable',
  name: 'Data Table',
  version: '1.0.0',
  type: 'visualization',
  description: 'Interactive data table with sorting, filtering, and pagination',
  author: 'Visualization Platform',
  capabilities: ['table', 'data-grid', 'data-export']
};

// Simple Vue component for the table
const DataTableComponent = defineComponent({
  name: 'DataTable',
  props: {
    data: {
      type: Array,
      default: () => []
    },
    config: {
      type: Object,
      default: () => ({})
    }
  },
  render() {
    return h('div', { class: 'data-table' }, [
      h('table', [
        h('thead', [
          h('tr', this.config.columns?.map((col: any) =>
            h('th', { key: col.field }, col.header || col.field)
          ))
        ]),
        h('tbody', this.data.map((row: any, index: number) =>
          h('tr', { key: index }, this.config.columns?.map((col: any) =>
            h('td', { key: col.field }, row[col.field])
          ))
        ))
      ])
    ]);
  }
});

// Plugin implementation
class DataTablePlugin implements IVisualizationPlugin {
  id = metadata.id;
  name = metadata.name;
  version = metadata.version;
  type = metadata.type as 'visualization';
  description = metadata.description;

  private container: HTMLElement | null = null;

  async initialize(_context: PluginContext) {
    console.log('DataTable plugin initialized');
  }

  async render(_config: any, container: HTMLElement): Promise<void> {
    this.container = container;
    // For now, just render a simple message
    container.innerHTML = '<div>Data Table Plugin - Coming Soon</div>';
  }

  async update(data: any): Promise<void> {
    if (this.container) {
      this.container.innerHTML = `<div>Updated with ${Array.isArray(data) ? data.length : 1} items</div>`;
    }
  }

  resize(): void {
    // Resize logic would go here
  }

  destroy(): void {
    if (this.container) {
      this.container.innerHTML = '';
    }
  }

  getContainer(): HTMLElement | null {
    return this.container;
  }

  async execute() {
    // Not used in visualization plugin context
  }

  async terminate() {
    this.destroy();
    console.log('DataTable plugin terminated');
  }

  // Default configuration
  get defaultConfig() {
    return {
      pageable: true,
      pageSize: 10,
      sortable: true,
      filterable: true,
      exportable: true,
      selectable: false,
      multiSelect: false,
      rowSelectable: false,
      columns: [
        { field: 'id', header: 'ID', width: 80, sortable: true },
        { field: 'name', header: 'Name', sortable: true, filterable: true },
        { field: 'value', header: 'Value', align: 'right', format: 'number' },
        { field: 'date', header: 'Date', format: 'date' }
      ]
    };
  }
}

// Export plugin factory
export default {
  install(app: any) {
    // Register the component globally
    app.component('DataTableViz', DataTableComponent);

    // Register the plugin with the plugin system
    return new DataTablePlugin();
  },
  metadata
};

// For non-module environments
if (typeof window !== 'undefined' && (window as any).Vue) {
  (window as any).Vue.component('DataTableViz', DataTableComponent);
}
