import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
// import { createApp } from 'vue';

// Import plugin modules
import { TABLE_PLUGIN_SCHEMA, validateTableConfig, DEFAULT_TABLE_CONFIG } from './schemas';
import {
  sortData,
  filterData,
  paginateData,
  exportToCSV,
  exportToJSON,
  generateRowKeys,
  getTableStats,
  mergeColumnConfigs
} from './utils';
import type { TablePluginConfig, TablePluginState } from './types';
// import { DataTable } from './components';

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
    configSchema: TABLE_PLUGIN_SCHEMA
  };

  // Plugin state
  protected container: HTMLElement | undefined = undefined;
  private config: TablePluginConfig = {
    ...DEFAULT_TABLE_CONFIG,
    selection: {
      enabled: false,
      multiple: true,
      type: 'checkbox' as const
        },
        styles: {
      ...DEFAULT_TABLE_CONFIG.styles,
      size: 'medium' as const
    },
    export: {
      ...DEFAULT_TABLE_CONFIG.export,
      formats: ['csv', 'excel'] as const
    }
  };
  private state: TablePluginState = {
    data: [],
    columns: [],
    filteredData: [],
    sortedData: [],
    paginatedData: [],
    currentPage: 1,
    pageSize: 10,
    sortOrder: [],
    filters: {},
    selectedRows: [],
    isInitialized: false,
    isRendered: false
  };
  private vueApp: any = null;

  constructor() {
    super();
    console.log(`🔧 [TablePlugin] Constructor called for table plugin`);
  }

  async initialize(config?: any): Promise<void> {
    console.log(`🔧 [TablePlugin] Starting initialization with config:`, config);
    this.config = { ...DEFAULT_TABLE_CONFIG, ...config };
    console.log(`📋 [TablePlugin] Merged config:`, this.config);
    
    // Validate configuration
    console.log(`🔍 [TablePlugin] Validating configuration...`);
    const validation = validateTableConfig(this.config);
    console.log(`📦 [TablePlugin] Validation result:`, validation);
    
    if (!validation.isValid) {
      console.error(`❌ [TablePlugin] Invalid table configuration: ${validation.errors?.join(', ')}`);
      throw new Error(`Invalid table configuration: ${validation.errors?.join(', ')}`);
    }
    
    // Process columns
    console.log(`🔍 [TablePlugin] Processing columns...`);
    this.state.columns = mergeColumnConfigs(this.config.columns);
    console.log(`📦 [TablePlugin] Processed columns:`, this.state.columns);
    
    this.state.isInitialized = true;
    console.log(`✅ [TablePlugin] TablePlugin initialized successfully`);
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    console.log(`🔧 [TablePlugin] Starting render with container:`, container);
    console.log(`📋 [TablePlugin] Render data:`, data);
    console.log(`📋 [TablePlugin] Render config:`, config);
    console.log(`📋 [TablePlugin] Data type:`, typeof data);
    console.log(`📋 [TablePlugin] Data is array?:`, Array.isArray(data));
    if (data && typeof data === 'object') {
      console.log(`📋 [TablePlugin] Data keys:`, Object.keys(data));
      if ('data' in data && 'columns' in data) {
        console.log(`📋 [TablePlugin] ✅ Data has expected {data, columns} structure`);
        console.log(`📋 [TablePlugin] data.data:`, data.data);
        console.log(`📋 [TablePlugin] data.columns:`, data.columns);
      } else if ('data' in data && 'schema' in data) {
        console.log(`📋 [TablePlugin] ⚠️ Data looks like UnifiedDataSet (has data and schema)`);
      }
    }
    
    if (!(container instanceof HTMLElement)) {
      console.error(`❌ [TablePlugin] Container must be an HTMLElement, got: ${typeof container}`);
      throw new Error(`Container must be an HTMLElement, got: ${typeof container}`);
    }
    
    this.container = container;
    this.setConfig({ ...this.getConfig(), ...config });
    console.log(`📦 [TablePlugin] Updated config:`, this.getConfig());
    
    if (data) {
      console.log(`🔍 [TablePlugin] Setting data:`, data);
      this.setData(data);
    }

    try {
      // Set container dimensions
      console.log(`🔍 [TablePlugin] Setting container dimensions...`);
      container.style.width = '100%';
      container.style.height = '100%';
      container.style.minHeight = '200px';
      container.style.minWidth = '200px';

      // Process data
      console.log(`🔍 [TablePlugin] Processing data...`);
      this.processData();
      console.log(`📦 [TablePlugin] Processed data:`, this.state.data);

      // Create a simple HTML table for testing
      console.log(`🔍 [TablePlugin] Generating table HTML...`);
      const tableHTML = this.generateTableHTML();
      console.log(`📦 [TablePlugin] Generated HTML length:`, tableHTML.length);
      
      container.innerHTML = tableHTML;
      console.log(`📦 [TablePlugin] HTML inserted into container`);
      
      // Add event listeners
      console.log(`🔍 [TablePlugin] Attaching event listeners...`);
      this.attachTableEventListeners(container);
      
      this.state.isRendered = true;
      console.log(`✅ [TablePlugin] Table rendered successfully`);
    } catch (error) {
      console.error(`❌ [TablePlugin] Failed to render table:`, error);
      console.error(`📋 [TablePlugin] Error stack:`, error instanceof Error ? error.stack : 'No stack trace');
      throw error;
    }
  }

  async update(data: any, config?: any): Promise<void> {
    console.log(`[TablePlugin] Update called with data:`, data);
    console.log(`[TablePlugin] Update called with config:`, config);
    console.log(`[TablePlugin] Data type:`, typeof data);
    console.log(`[TablePlugin] Data is array:`, Array.isArray(data));
    if (data && typeof data === 'object') {
      console.log(`[TablePlugin] Data keys:`, Object.keys(data));
      if (data.data) {
        console.log(`[TablePlugin] Data.data type:`, typeof data.data);
        console.log(`[TablePlugin] Data.data is array:`, Array.isArray(data.data));
      }
    }
    
    this.setConfig({ ...this.getConfig(), ...config });
    
    if (data) {
      console.log(`[TablePlugin] Setting data:`, data);
      this.setData(data);
    }

    try {
      // Process updated data
      this.processData();
      
      // Re-render the table if container exists
      if (this.container) {
        console.log(`[TablePlugin] Re-rendering table after update...`);
        const tableHTML = this.generateTableHTML();
        this.container.innerHTML = tableHTML;
        this.attachTableEventListeners(this.container);
        console.log(`[TablePlugin] Table re-rendered successfully`);
      }
      
      // Update Vue component if mounted
      if (this.vueApp && this.vueApp._instance) {
        this.vueApp._instance.data.tableData = this.state.data;
        this.vueApp._instance.data.tableConfig = this.config;
      }
      
      console.log('Table updated successfully');
    } catch (error) {
      console.error('Failed to update table:', error);
      throw error;
    }
  }

  resize(): void {
    // Table component handles its own resizing
    console.log('Table resize requested');
  }

  async destroy(): Promise<void> {
    if (this.vueApp) {
      this.vueApp.unmount();
      this.vueApp = null;
    }

    this.container = undefined;
    this.state.isRendered = false;
    this.state.isInitialized = false;
    
    console.log('TablePlugin destroyed');
  }

  setTheme(_theme: string | object): void {
    // Table plugin doesn't support themes, but we need to implement the abstract method
    console.log(`[${this.metadata.id}] Theme setting not supported for table plugin`);
  }

  getContainer(): HTMLElement | null {
    return this.container || null;
  }

  async refresh(): Promise<void> {
    if (this.state.isRendered) {
      this.processData();
    }
  }

  validateConfig(config: any): boolean {
    const result = validateTableConfig(config);
    return result.isValid;
  }

  // Table-specific methods
  exportData(format: 'csv' | 'json' = 'csv', filename?: string): void {
    const data = this.state.filteredData.length > 0 ? this.state.filteredData : this.state.data;
    const exportFilename = filename || this.config.export?.filename || 'table-export';
    
    switch (format) {
      case 'csv':
        exportToCSV(data, this.state.columns, exportFilename);
        break;
      case 'json':
        exportToJSON(data, exportFilename);
        break;
      default:
        console.warn(`Unsupported export format: ${format}`);
    }
  }

  getTableStats() {
    return getTableStats(this.state.data);
  }

  getSelectedRows(): any[] {
    return this.state.selectedRows;
  }

  clearSelection(): void {
    this.state.selectedRows = [];
  }

  sort(columnKey: string, order: 'ascend' | 'descend'): void {
    this.state.sortOrder = [{ columnKey, order }];
    this.processData();
  }

  filter(columnKey: string, value: any): void {
    this.state.filters[columnKey] = value;
    this.processData();
  }

  clearFilters(): void {
    this.state.filters = {};
    this.processData();
  }

  setPage(page: number): void {
    this.state.currentPage = page;
    this.processData();
  }

  setPageSize(size: number): void {
    this.state.pageSize = size;
    this.state.currentPage = 1;
    this.processData();
  }

  // Private methods
  private processData(): void {
    console.log(`🔍 [TablePlugin] processData called`);
    let rawData = this.getData() || this.config.data;
    console.log(`📋 [TablePlugin] Input data from getData():`, this.getData());
    console.log(`📋 [TablePlugin] Input data from config:`, this.config.data);
    console.log(`📋 [TablePlugin] Using rawData:`, rawData);
    
    let data;
    
    // Check if this is the format from panel plugin's extractDataFromUnifiedDataSet: {data: [...], columns: [...]}
    if (rawData && typeof rawData === 'object' && 'data' in rawData && 'columns' in rawData) {
      console.log(`[TablePlugin] ✅ Detected panel plugin extracted format`);
      console.log(`[TablePlugin] rawData.data:`, rawData.data);
      console.log(`[TablePlugin] rawData.columns:`, rawData.columns);
      data = rawData.data;
      // Update columns if provided
      if (Array.isArray(rawData.columns) && rawData.columns.length > 0) {
        this.state.columns = rawData.columns;
        console.log(`[TablePlugin] ✅ Updated columns from extracted data:`, this.state.columns);
      }
    }
    // Extract data from unified format if needed
    else if (rawData && typeof rawData === 'object' && 'data' in rawData && Array.isArray(rawData.data) && rawData.data.length > 0) {
      // This is unified data format, extract the actual data
      data = rawData.data[0].value as any[];
      console.log(`[TablePlugin] Extracted data from unified format:`, data);
    }
    else {
      data = rawData;
    }
    
    // Ensure data is an array
    if (!Array.isArray(data)) {
      console.warn(`[TablePlugin] Data is not an array, converting:`, data);
      data = [];
    }
    
    // Generate row keys
    console.log(`🔍 [TablePlugin] Generating row keys...`);
    data = generateRowKeys(data);
    console.log(`📦 [TablePlugin] Data with row keys:`, data);
    
    // Apply filters
    console.log(`🔍 [TablePlugin] Applying filters...`);
    if (Object.keys(this.state.filters).length > 0) {
      console.log(`📋 [TablePlugin] Filters to apply:`, this.state.filters);
      this.state.filteredData = filterData(data, this.state.filters);
      console.log(`📦 [TablePlugin] Filtered data:`, this.state.filteredData);
    } else {
      this.state.filteredData = data;
      console.log(`📦 [TablePlugin] No filters, using original data`);
    }
    
    // Apply sorting
    console.log(`🔍 [TablePlugin] Applying sorting...`);
    if (this.state.sortOrder.length > 0) {
      console.log(`📋 [TablePlugin] Sort order:`, this.state.sortOrder);
      this.state.sortedData = sortData(
        this.state.filteredData, 
        this.state.sortOrder[0].columnKey, 
        this.state.sortOrder[0].order
      );
      console.log(`📦 [TablePlugin] Sorted data:`, this.state.sortedData);
    } else {
      this.state.sortedData = this.state.filteredData;
      console.log(`📦 [TablePlugin] No sorting, using filtered data`);
    }
    
    // Apply pagination
    console.log(`🔍 [TablePlugin] Applying pagination...`);
    if (this.config.pagination?.enabled) {
      console.log(`📋 [TablePlugin] Pagination config:`, this.config.pagination);
      const result = paginateData(
        this.state.sortedData, 
        this.state.currentPage, 
        this.state.pageSize
      );
      this.state.paginatedData = result.data;
      console.log(`📦 [TablePlugin] Paginated data:`, this.state.paginatedData);
    } else {
      this.state.paginatedData = this.state.sortedData;
      console.log(`📦 [TablePlugin] No pagination, using sorted data`);
    }
    
    this.state.data = this.state.paginatedData;
    console.log(`✅ [TablePlugin] Data processing completed, final data:`, this.state.data);
  }


  // Getters
  get isTableInitialized(): boolean {
    return this.state.isInitialized;
  }

  get isTableRendered(): boolean {
    return this.state.isRendered;
  }

  get tableData(): any[] {
    return this.state.data;
  }

  get currentColumns(): any[] {
    return this.state.columns;
  }

  get currentPage(): number {
    return this.state.currentPage;
  }

  get currentPageSize(): number {
    return this.state.pageSize;
  }

  get totalRows(): number {
    return this.state.filteredData.length;
  }

  // Generate HTML table
  private generateTableHTML(): string {
    console.log(`🔍 [TablePlugin] generateTableHTML called`);
    const { columns, data } = this.state;
    const styles = this.config.styles || {};
    const headerStyle = (this.config as any).headerStyle || {};
    const rowStyle = (this.config as any).rowStyle || {};
    
    console.log(`📋 [TablePlugin] Columns:`, columns);
    console.log(`📋 [TablePlugin] Data:`, data);
    console.log(`📋 [TablePlugin] Styles:`, styles);
    console.log(`📋 [TablePlugin] Header Style:`, headerStyle);
    console.log(`📋 [TablePlugin] Row Style:`, rowStyle);
    
    // Build container styles
    const containerStyles = [
      'width: 100%',
      'overflow-x: auto',
      (this.config as any).backgroundColor ? `background-color: ${(this.config as any).backgroundColor}` : '',
      styles.height ? `height: ${styles.height}px` : ''
    ].filter(Boolean).join('; ');
    
    // Build table styles
    const tableStyles = [
      'width: 100%',
      'border-collapse: collapse',
      styles.bordered ? 'border: 1px solid #ddd' : '',
      (this.config as any).backgroundColor ? `background-color: ${(this.config as any).backgroundColor}` : ''
    ].filter(Boolean).join('; ');
    
    // Build header row styles
    const headerRowStyles = [
      headerStyle.backgroundColor ? `background-color: ${headerStyle.backgroundColor}` : '#f5f5f5',
      headerStyle.color ? `color: ${headerStyle.color}` : '',
      headerStyle.padding ? `padding: ${headerStyle.padding}` : 'padding: 8px',
      headerStyle.fontSize ? `font-size: ${headerStyle.fontSize}` : '',
      headerStyle.fontWeight ? `font-weight: ${headerStyle.fontWeight}` : '',
      headerStyle.textAlign ? `text-align: ${headerStyle.textAlign}` : 'text-align: left'
    ].filter(Boolean).join('; ');
    
    // Build header cell styles
    const headerCellStyles = [
      'padding: 8px',
      'text-align: left',
      'border-bottom: 1px solid #ddd',
      headerStyle.color ? `color: ${headerStyle.color}` : '',
      headerStyle.fontSize ? `font-size: ${headerStyle.fontSize}` : '',
      headerStyle.fontWeight ? `font-weight: ${headerStyle.fontWeight}` : ''
    ].filter(Boolean).join('; ');
    
    // Build row styles
    const baseRowStyles = [
      rowStyle.color ? `color: ${rowStyle.color}` : '',
      rowStyle.backgroundColor ? `background-color: ${rowStyle.backgroundColor}` : '',
      rowStyle.fontSize ? `font-size: ${rowStyle.fontSize}` : ''
    ].filter(Boolean).join('; ');
    
    // Build cell styles
    const cellStyles = [
      'padding: 8px',
      'border-bottom: 1px solid #ddd',
      rowStyle.color ? `color: ${rowStyle.color}` : '',
      rowStyle.fontSize ? `font-size: ${rowStyle.fontSize}` : ''
    ].filter(Boolean).join('; ');
    
    let html = `
      <div class="table-container" style="${containerStyles}">
        <table class="table" style="${tableStyles}">
          <thead>
            <tr style="${headerRowStyles}">
    `;
    
    // Add column headers
    console.log(`🔍 [TablePlugin] Adding column headers...`);
    columns.forEach(column => {
      const columnWidth = column.width ? 
        (typeof column.width === 'string' ? column.width : `${column.width}px`) : 
        'auto';
      
      html += `<th style="${headerCellStyles}; width: ${columnWidth};">${column.title}</th>`;
    });
    
    html += `
            </tr>
          </thead>
          <tbody>
    `;
    
    // Add data rows
    console.log(`🔍 [TablePlugin] Adding data rows...`);
    data.forEach((row, index) => {
      // Apply striped styling
      let rowStyles = baseRowStyles;
      if (styles.striped && index % 2 === 1) {
        const stripedColor = (this.config as any).stripedBackgroundColor || '#f9f9f9';
        rowStyles += `; background-color: ${stripedColor}`;
      }
      
      // Add hover effect
      const hoverColor = (this.config as any).hoverBackgroundColor || 'rgba(0, 0, 0, 0.05)';
      
      html += `<tr style="${rowStyles}" onmouseover="this.style.backgroundColor='${hoverColor}'" onmouseout="this.style.backgroundColor='${rowStyles.includes('background-color') ? rowStyles.split('background-color:')[1].split(';')[0] : 'transparent'}'">`;
      
      columns.forEach(column => {
        const value = row[column.key] || '';
        const columnWidth = column.width ? 
          (typeof column.width === 'string' ? column.width : `${column.width}px`) : 
          'auto';
        
        html += `<td style="${cellStyles}; width: ${columnWidth};">${value}</td>`;
      });
      
      html += '</tr>';
    });
    
    html += `
          </tbody>
        </table>
      </div>
    `;
    
    // Add custom scrollbar styles if specified
    if ((this.config as any).scrollbarTrackColor || (this.config as any).scrollbarThumbColor) {
      const scrollbarStyles = `
        <style>
          .table-container::-webkit-scrollbar {
            width: 8px;
            height: 8px;
          }
          .table-container::-webkit-scrollbar-track {
            background: ${(this.config as any).scrollbarTrackColor || 'rgba(0, 0, 0, 0.1)'};
            border-radius: 4px;
          }
          .table-container::-webkit-scrollbar-thumb {
            background: ${(this.config as any).scrollbarThumbColor || 'rgba(0, 0, 0, 0.3)'};
            border-radius: 4px;
          }
          .table-container::-webkit-scrollbar-thumb:hover {
            background: ${(this.config as any).scrollbarThumbHoverColor || 'rgba(0, 0, 0, 0.5)'};
          }
        </style>
      `;
      html = scrollbarStyles + html;
    }
    
    console.log(`📦 [TablePlugin] Generated HTML with ${columns.length} columns and ${data.length} rows`);
    return html;
  }

  // Attach event listeners
  private attachTableEventListeners(_container: HTMLElement): void {
    // Add basic event handling if needed
    console.log(`✅ [TablePlugin] Table event listeners attached`);
  }
}