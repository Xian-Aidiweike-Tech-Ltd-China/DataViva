import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { h, createApp } from 'vue';
import { NDataTable } from 'naive-ui';

export default class TablePlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'table',
    name: 'Table Plugin',
    version: '1.0.0',
    type: 'table' as PluginType,
    description: 'Data table visualization plugin with sorting, filtering, and pagination using Naive UI',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'sort', 'filter', 'pagination', 'export'],
    category: 'visualization',
    configSchema: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          description: 'Table data array of objects'
        },
        columns: {
          type: 'array',
          description: 'Column definitions',
          items: {
            type: 'object',
            properties: {
              key: { type: 'string' },
              title: { type: 'string' },
              type: { type: 'string', enum: ['text', 'number', 'date', 'boolean'] },
              sortable: { type: 'boolean', default: true },
              width: { type: 'number' },
              align: { type: 'string', enum: ['left', 'center', 'right'] },
              ellipsis: { type: 'boolean', default: false }
            },
            required: ['key', 'title']
          }
        },
        pagination: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean', default: true },
            pageSize: { type: 'number', default: 10 },
            pageSizes: { type: 'array', items: { type: 'number' }, default: [10, 25, 50, 100] }
          }
        },
        styles: {
          type: 'object',
          properties: {
            striped: { type: 'boolean', default: true },
            bordered: { type: 'boolean', default: false },
            hover: { type: 'boolean', default: true },
            compact: { type: 'boolean', default: false },
            maxHeight: { type: 'number' }
          }
        },
        scrolling: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean', default: true },
            maxHeight: { type: 'number' },
            maxWidth: { type: 'number' },
            stickyHeader: { type: 'boolean', default: true },
            showScrollbars: { type: 'boolean', default: true }
          }
        },
        headerStyle: {
          type: 'object',
          properties: {
            color: { type: 'string' },
            backgroundColor: { type: 'string' }
          }
        },
        rowStyle: {
          type: 'object',
          properties: {
            color: { type: 'string' }
          }
        },
               borderColor: { type: 'string' },
               backgroundColor: { type: 'string' },
               hoverBackgroundColor: { type: 'string' },
               stripedBackgroundColor: { type: 'string' },
               scrollbarTrackColor: { type: 'string' },
               scrollbarThumbColor: { type: 'string' },
               scrollbarThumbHoverColor: { type: 'string' }
      },
      required: ['data']
    }
  };
  
  // Plugin state
  private app: any = null;

  constructor() {
    super();
  }
  
  async initialize(context?: any, config?: any): Promise<void> {
    console.log(`[${this.metadata.id}] Initializing with context:`, context, 'config:', config);
    this.setConfig(config || {});
    console.log(`[${this.metadata.id}] TablePlugin initialized`);
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    if (!container) {
      throw new Error('Container element is required');
    }
    
    this.container = container;
    this.setConfig({ ...this.getConfig(), ...config });
    
    // Use data parameter to avoid unused variable warning
    if (data) {
      this.setData(data);
    }
    
    // Clear container
    container.innerHTML = '';
    
    try {
      // Extract columns from data if not provided
      if (this.getConfig().data && Array.isArray(this.getConfig().data) && this.getConfig().data.length > 0 && 
          (!this.getConfig().columns || this.getConfig().columns.length === 0)) {
        this.setConfig({ ...this.getConfig(), columns: this.inferColumnsFromData(this.getConfig().data) });
      }

      // Create Vue app with Naive UI DataTable
      const pluginInstance = this; // Store reference to plugin instance
      
      this.app = createApp({
        computed: {
          tableColumns() {
            const columns = pluginInstance.getConfig().columns || [];
            return columns.map((col: any) => ({
              key: col.key,
              title: col.title,
              sortable: col.sortable !== false,
              width: col.width,
              align: col.align || 'left',
              ellipsis: col.ellipsis ? { tooltip: true } : false,
              render: (row: any) => {
                const value = row[col.key];
                if (col.type === 'boolean') {
                  return value ? '✓' : '✗';
                }
                if (col.type === 'date' && value) {
                  return new Date(value).toLocaleDateString();
                }
                return value;
              }
            }));
          },
          paginationConfig() {
            if (!pluginInstance.getConfig().pagination?.enabled) return false;
            
            return {
              pageSize: pluginInstance.getConfig().pagination.pageSize || 10,
              pageSizes: pluginInstance.getConfig().pagination.pageSizes || [10, 25, 50, 100],
              onUpdatePage: (page: number) => {
                pluginInstance.handleInteraction('click', 'table', { type: 'page-change', page });
              },
              onUpdatePageSize: (pageSize: number) => {
                pluginInstance.handleInteraction('click', 'table', { type: 'page-size-change', pageSize });
              }
            };
          }
        },
        methods: {
          handleRowClick: (row: any, index: number) => {
            pluginInstance.handleInteraction('click', 'table-row', { row, index });
          },
          handleSort: (sortInfo: any) => {
            pluginInstance.handleInteraction('click', 'table', { type: 'sort-change', ...sortInfo });
          },
        },
        render() {
          const currentConfig = pluginInstance.getConfig();
          
          // Apply custom CSS variables for styling from JSON configuration
          const customStyle = {
            width: '100%',
            height: '100%',
            '--table-header-color': currentConfig.headerStyle?.color || 'inherit',
            '--table-header-bg': currentConfig.headerStyle?.backgroundColor || 'inherit',
            '--table-row-color': currentConfig.rowStyle?.color || 'inherit',
            '--table-border-color': currentConfig.borderColor || 'inherit',
            '--table-body-bg': currentConfig.backgroundColor || 'transparent',
            '--table-hover-bg': currentConfig.hoverBackgroundColor || 'inherit',
            '--table-striped-bg': currentConfig.stripedBackgroundColor || 'inherit',
            '--scrollbar-track-bg': currentConfig.scrollbarTrackColor || 'inherit',
            '--scrollbar-thumb-bg': currentConfig.scrollbarThumbColor || 'inherit',
            '--scrollbar-thumb-hover-bg': currentConfig.scrollbarThumbHoverColor || 'inherit'
          };
          
          // Apply scrolling configuration
          const scrollingConfig = currentConfig.scrolling || {};
          const containerStyle = {
            ...customStyle,
            overflow: scrollingConfig.enabled !== false ? 'auto' : 'visible',
            maxHeight: scrollingConfig.maxHeight || scrollingConfig.enabled !== false ? '100%' : 'none',
            maxWidth: scrollingConfig.maxWidth || scrollingConfig.enabled !== false ? '100%' : 'none',
            position: 'relative'
          };
          
          return h('div', {
            class: 'custom-table-container',
            style: containerStyle
          }, [
            h(NDataTable, {
              columns: this.tableColumns,
              data: currentConfig.data || [],
              pagination: this.paginationConfig,
              striped: currentConfig.styles?.striped !== false,
              bordered: currentConfig.styles?.bordered === true,
              hover: currentConfig.styles?.hover !== false,
              compact: currentConfig.styles?.compact === true,
              maxHeight: currentConfig.styles?.maxHeight,
              rowKey: (row: any) => row.id || row.key || JSON.stringify(row),
              onRowClick: (row: any, index: number) => this.handleRowClick(row, index),
              onUpdateSorter: (sortInfo: any) => this.handleSort(sortInfo),
              style: { width: '100%', height: '100%' }
            })
          ]);
        }
      });

      // Use Naive UI
      const naive = await import('naive-ui');
      this.app.use(naive.default);

      // Add custom CSS for table styling - only add base styles, not hardcoded colors
      const styleElement = document.createElement('style');
      styleElement.textContent = `
        .custom-table-container {
          /* Enable scrolling */
          overflow: auto;
          max-height: 100%;
          max-width: 100%;
        }
        
        .custom-table-container .n-data-table {
          min-width: 100%;
        }
        
        /* Custom scrollbar styling - configurable via CSS variables */
        .custom-table-container::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        
        .custom-table-container::-webkit-scrollbar-track {
          background: var(--scrollbar-track-bg);
          border-radius: 4px;
        }
        
        .custom-table-container::-webkit-scrollbar-thumb {
          background: var(--scrollbar-thumb-bg);
          border-radius: 4px;
        }
        
        .custom-table-container::-webkit-scrollbar-thumb:hover {
          background: var(--scrollbar-thumb-hover-bg);
        }
        
        /* Ensure table doesn't break out of container */
        .custom-table-container .n-data-table {
          overflow: visible;
        }
        
        /* Sticky header when scrolling */
        .custom-table-container .n-data-table-thead {
          position: sticky;
          top: 0;
          z-index: 10;
        }
        
        /* Dynamic styling using CSS variables from JSON config */
        .custom-table-container .n-data-table {
          background: var(--table-body-bg) !important;
        }
        
        .custom-table-container .n-data-table-th {
          color: var(--table-header-color) !important;
          background-color: var(--table-header-bg) !important;
          border-color: var(--table-border-color) !important;
        }
        
        .custom-table-container .n-data-table-td {
          color: var(--table-row-color) !important;
          border-color: var(--table-border-color) !important;
          background-color: var(--table-body-bg) !important;
        }
        
        .custom-table-container .n-data-table-tr {
          color: var(--table-row-color) !important;
          background-color: var(--table-body-bg) !important;
        }
        
        .custom-table-container .n-data-table-thead {
          background-color: var(--table-header-bg) !important;
        }
        
        .custom-table-container .n-data-table-thead .n-data-table-tr {
          background-color: var(--table-header-bg) !important;
        }
        
        .custom-table-container .n-data-table-tbody {
          background-color: var(--table-body-bg) !important;
        }
        
        .custom-table-container .n-data-table-tbody .n-data-table-tr {
          background-color: var(--table-body-bg) !important;
        }
        
        .custom-table-container .n-data-table-tbody .n-data-table-tr:nth-child(even) {
          background-color: var(--table-striped-bg) !important;
        }
        
        .custom-table-container .n-data-table-tbody .n-data-table-tr:hover {
          background-color: var(--table-hover-bg) !important;
        }
        
        /* Override any Naive UI default backgrounds */
        .custom-table-container .n-data-table .n-data-table-tbody .n-data-table-tr .n-data-table-td {
          background-color: inherit !important;
        }
        
        /* Ensure table container itself has proper background */
        .custom-table-container {
          background-color: var(--table-body-bg) !important;
        }
        
        /* Additional overrides for Naive UI default styling */
        .custom-table-container * {
          background-color: inherit !important;
        }
        
        .custom-table-container .n-data-table-tbody .n-data-table-tr .n-data-table-td {
          background-color: transparent !important;
        }
        
        .custom-table-container .n-data-table-tbody .n-data-table-tr:nth-child(odd) {
          background-color: transparent !important;
        }
        
        /* Force override any grey backgrounds */
        .custom-table-container .n-data-table-tbody,
        .custom-table-container .n-data-table-tbody .n-data-table-tr,
        .custom-table-container .n-data-table-tbody .n-data-table-tr .n-data-table-td {
          background-color: transparent !important;
          background: transparent !important;
        }
      `;
      
      // Add the style to the document head if not already present
      if (!document.querySelector('#custom-table-styles')) {
        styleElement.id = 'custom-table-styles';
        document.head.appendChild(styleElement);
      }

      // Mount the app
      this.app.mount(container);
      
      console.log(`[${this.metadata.id}] Table rendered successfully with Naive UI`);
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to render table:`, error);
      throw error;
    }
  }

  async update(data: any, config?: any): Promise<void> {
    if (!this.container) return;
    
    this.setConfig({ ...this.getConfig(), ...config });
    
    try {
      if (data?.data) {
        this.setData(data.data);
        
        // Update columns if data structure changed
        if (data.data.length > 0 && this.getConfig().columns.length === 0) {
          const newConfig = { ...this.getConfig(), columns: this.inferColumnsFromData(data.data) };
          this.setConfig(newConfig);
        }
      }
      
      if (data?.columns) {
        const newConfig = { ...this.getConfig(), columns: data.columns };
        this.setConfig(newConfig);
      }
      
      // Re-render the table with updated data
      await this.render(this.container, data, config);
      
      console.log('Table updated successfully');
    } catch (error) {
      console.error('Failed to update table:', error);
      throw error;
    }
  }

  resize(): void {
    // Naive UI DataTable handles resize automatically
    if (this.container) {
      this.handleResize({ 
        width: this.container.clientWidth, 
        height: this.container.clientHeight, 
        x: this.container.offsetLeft, 
        y: this.container.offsetTop 
      });
    }
  }

  setTheme(theme: string | object): void {
    // Theme handling can be implemented here
    console.log(`[${this.metadata.id}] Setting theme:`, theme);
  }

  async destroy(): Promise<void> {
    if (this.app) {
      this.app.unmount();
      this.app = null;
    }
    
    if (this.container) {
      this.container.innerHTML = '';
    }
    
    console.log(`[${this.metadata.id}] Table plugin destroyed`);
  }

  getContainer(): HTMLElement | null {
    return this.container || null;
  }

  async execute(data?: any): Promise<any> {
    if (data) {
      await this.update(data);
    }
    return this.container;
  }


  private inferColumnsFromData(data: any[]): any[] {
    if (!data || data.length === 0) return [];
    
    // Get all unique keys from the data objects
    const allKeys = new Set<string>();
    data.forEach(item => {
      if (typeof item === 'object' && item !== null) {
        Object.keys(item).forEach(key => allKeys.add(key));
      }
    });
    
    // Convert keys to column definitions
    return Array.from(allKeys).map(key => ({
      key,
      title: this.formatColumnTitle(key),
      type: this.inferColumnType(data, key),
      sortable: true,
      filterable: true,
      align: 'left'
    }));
  }
  
  private inferColumnType(data: any[], key: string): string {
    const sampleValues = data
      .map(item => item[key])
      .filter(value => value !== null && value !== undefined)
      .slice(0, 10); // Sample first 10 values
    
    if (sampleValues.length === 0) return 'text';
    
    const hasNumbers = sampleValues.every(value => 
      typeof value === 'number' || !isNaN(Number(value))
    );
    
    if (hasNumbers) return 'number';
    
    const hasBooleans = sampleValues.every(value => 
      typeof value === 'boolean' || value === 'true' || value === 'false'
    );
    
    if (hasBooleans) return 'boolean';
    
    const hasDates = sampleValues.every(value => 
      value instanceof Date || !isNaN(Date.parse(String(value)))
    );
    
    if (hasDates) return 'date';
    
    return 'text';
  }
  
  private formatColumnTitle(key: string): string {
    // Convert camelCase to Title Case
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  }
  
  validateConfig(config: any): boolean {
    if (!config.data) return false;
    if (!Array.isArray(config.data)) return false;
    if (config.columns && !Array.isArray(config.columns)) return false;
    if (config.pagination?.enabled && config.pagination?.pageSize <= 0) return false;
    
    if (config.columns) {
      for (const column of config.columns) {
        if (!column.key || !column.title) return false;
        if (column.align && !['left', 'center', 'right'].includes(column.align)) return false;
      }
    }
    
    return true;
  }
}