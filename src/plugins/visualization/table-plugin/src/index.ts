import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import type { ValidationResult } from '@/types/data-protocol';
import { h, createApp } from 'vue';
import { NDataTable, NButton, NInput, NSpace } from 'naive-ui';

export default class TablePlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'table',
    name: 'Table Plugin',
    version: '1.0.0',
    type: 'table' as PluginType,
    description: 'Data table visualization plugin with sorting, filtering, and pagination',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'sort', 'filter', 'pagination', 'export'],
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
              filterable: { type: 'boolean', default: true },
              width: { type: 'number' },
              align: { type: 'string', enum: ['left', 'center', 'right'] }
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
            compact: { type: 'boolean', default: false }
          }
        }
      },
      required: ['data']
    }
  };
  
  // Plugin state
  private tableElement: HTMLTableElement | null = null;
  private data: any[] = [];
  private columns: string[] = [];
  private config: any = {};

  constructor() {
    super();
  }
  

  async initialize(config?: any): Promise<void> {
    console.log(`[${this.metadata.id}] Initializing with config:`, config);
    this.setConfig(config || {});
    
    // Extract columns from data if not provided
    if (this.getConfig().data && Array.isArray(this.getConfig().data) && this.getConfig().data.length > 0 && 
        (!this.getConfig().columns || this.getConfig().columns.length === 0)) {
      this.setConfig({ ...this.getConfig(), columns: this.inferColumnsFromData(this.getConfig().data) });
    }
    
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
    
    // Set container styles
    container.style.width = '100%';
    container.style.height = '100%';
    container.style.overflow = 'auto';
    
    try {
      // Create table structure
      this.createTableStructure();
      
      // Populate table with data
      this.populateTable();
      
      // Apply styles
      this.applyStyles();
      
      // Set up event handlers
      this.setupEventHandlers();
      
      console.log(`[${this.metadata.id}] Table rendered successfully`);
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
        this.data = data.data;
        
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
      
      // Re-render the table
      await this.render(this.container, data, config);
      
      console.log('Table updated successfully');
    } catch (error) {
      console.error('Failed to update table:', error);
      throw error;
    }
  }

  resize(): void {
    if (this.tableElement) {
      this.tableElement.style.width = '100%';
    }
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
    if (this.tableElement) {
      this.tableElement.remove();
      this.tableElement = null;
    }
    
    if (this.container) {
      this.container.innerHTML = '';
    }
    
    this.data = [];
    this.columns = [];
    console.log(`[${this.metadata.id}] Table plugin destroyed`);
  }

  getContainer(): HTMLElement | null {
    return this.container;
  }

  async execute(data?: any): Promise<any> {
    if (data) {
      await this.update(data);
    }
    return this.tableElement;
  }


  private inferColumnsFromData(data: any[]): any[] {
    if (!data || data.length === 0) return [];
    
    // Get all unique keys from the data objects
    const allKeys = new Set<string>();
    data.forEach(item => {
      if (item && typeof item === 'object') {
        Object.keys(item).forEach(key => allKeys.add(key));
      }
    });
    
    // Create column definitions
    return Array.from(allKeys).map(key => ({
      key,
      title: this.formatColumnTitle(key),
      sortable: true,
      filterable: true,
      align: 'left'
    }));
  }
  
  private formatColumnTitle(key: string): string {
    // Convert camelCase to Title Case
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  }
  
  private createTableStructure(): void {
    if (!this.container) return;
    
    // Create table element
    this.tableElement = document.createElement('table');
    this.tableElement.style.width = '100%';
    this.tableElement.style.borderCollapse = 'collapse';
    
    // Create table header
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    
    this.getConfig().columns.forEach((column: any) => {
      const th = document.createElement('th');
      th.textContent = column.title || column.key;
      th.style.padding = '8px 12px';
      th.style.textAlign = column.align || 'left';
      th.style.borderBottom = '1px solid #ddd';
      headerRow.appendChild(th);
    });
    
    thead.appendChild(headerRow);
    this.tableElement.appendChild(thead);
    
    // Create table body
    const tbody = document.createElement('tbody');
    this.tableElement.appendChild(tbody);
    
    // Append table to container
    this.container.appendChild(this.tableElement);
  }
  
  private populateTable(): void {
    if (!this.tableElement) return;
    
    const tbody = this.tableElement.querySelector('tbody');
    if (!tbody) return;
    
    // Clear existing rows
    tbody.innerHTML = '';
    
    // Add data rows
    this.getConfig().data.forEach((rowData: any) => {
      const row = document.createElement('tr');
      
      this.getConfig().columns.forEach((column: any) => {
        const cell = document.createElement('td');
        cell.style.padding = '8px 12px';
        cell.style.borderBottom = '1px solid #eee';
        cell.style.textAlign = column.align || 'left';
        
        // Handle nested properties with dot notation (e.g., 'user.name')
        const value = column.key.split('.').reduce((obj: any, key: string) => 
          obj && obj[key] !== undefined ? obj[key] : '', rowData);
          
        cell.textContent = value !== undefined && value !== null ? String(value) : '';
        row.appendChild(cell);
      });
      
      tbody.appendChild(row);
    });
  }
  
  private applyStyles(): void {
    if (!this.tableElement) return;
    
    const { styles } = this.config;
    
    // Apply striped rows
    if (styles?.striped) {
      const rows = this.tableElement.querySelectorAll('tbody tr:nth-child(even)');
      rows.forEach(row => {
        (row as HTMLElement).style.backgroundColor = 'rgba(0, 0, 0, 0.02)';
      });
    }
    
    // Apply hover effect
    if (styles?.hover) {
      this.tableElement.style.setProperty('--hover-bg', 'rgba(0, 0, 0, 0.04)');
      const style = document.createElement('style');
      style.textContent = `
        table tr:hover {
          background-color: var(--hover-bg);
          transition: background-color 0.2s;
        }
      `;
      this.tableElement.appendChild(style);
    }
    
    // Apply compact mode
    if (styles?.compact) {
      const cells = this.tableElement.querySelectorAll('th, td');
      cells.forEach(cell => {
        (cell as HTMLElement).style.padding = '4px 8px';
      });
    }
    
    // Apply bordered style
    if (styles?.bordered) {
      this.tableElement.style.border = '1px solid #ddd';
      const cells = this.tableElement.querySelectorAll('th, td');
      cells.forEach(cell => {
        (cell as HTMLElement).style.border = '1px solid #ddd';
      });
    }
  }
  
  private setupEventHandlers(): void {
    if (!this.tableElement) return;
    
    // Add sort handler to header cells
    const headers = this.tableElement.querySelectorAll('th');
    headers.forEach((header, index) => {
      const column = this.getConfig().columns[index];
      if (column?.sortable) {
        header.style.cursor = 'pointer';
        header.addEventListener('click', () => this.handleSort(column.key));
      }
    });
  }
  
  private handleSort(columnKey: string): void {
    if (!this.getConfig().data || this.getConfig().data.length === 0) return;
    
    // Toggle sort order if clicking the same column
    const isSameColumn = this.getConfig().sortField === columnKey;
    const sortOrder = isSameColumn && this.getConfig().sortOrder === 'asc' ? 'desc' : 'asc';
    
    // Update sort configuration
    this.getConfig().sortField = columnKey;
    this.getConfig().sortOrder = sortOrder;
    
    // Sort the data
    this.getConfig().data.sort((a: any, b: any) => {
      const aValue = a[columnKey];
      const bValue = b[columnKey];
      
      if (aValue === bValue) return 0;
      if (aValue == null) return sortOrder === 'asc' ? -1 : 1;
      if (bValue == null) return sortOrder === 'asc' ? 1 : -1;
      
      return sortOrder === 'asc' 
        ? aValue < bValue ? -1 : 1 
        : aValue > bValue ? -1 : 1;
    });
    
    // Re-render the table
    this.populateTable();
    
    // Update sort indicators
    this.updateSortIndicators();
  }
  
  private updateSortIndicators(): void {
    if (!this.tableElement) return;
    
    const headers = this.tableElement.querySelectorAll('th');
    headers.forEach((header, index) => {
      const column = this.getConfig().columns[index];
      if (!column) return;
      
      // Clear previous indicators
      header.textContent = header.textContent?.replace(/ [▼▲]$/, '') || '';
      
      // Add new indicator if this is the sorted column
      if (column.key === this.getConfig().sortField) {
        const indicator = document.createElement('span');
        indicator.textContent = this.getConfig().sortOrder === 'asc' ? ' ▲' : ' ▼';
        header.appendChild(indicator);
      }
    });
  }

  getConfig(): any {
    return this.config;
  }

  setConfig(config: any): void {
    this.config = { ...this.config, ...config };
  }

  validateConfig(config: any): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    if (!config.data) {
      errors.push('Data property is required');
    } else if (!Array.isArray(config.data)) {
      errors.push('Data must be an array');
    }
    
    if (config.columns && !Array.isArray(config.columns)) {
      errors.push('Columns must be an array');
    }
    
    if (config.pagination) {
      if (config.pagination.enabled && (!config.pagination.pageSize || config.pagination.pageSize <= 0)) {
        errors.push('Page size must be a positive number when pagination is enabled');
      }
    }
    
    if (config.columns && Array.isArray(config.columns)) {
      config.columns.forEach((column: any, index: number) => {
        if (!column.key) {
          errors.push(`Column at index ${index} must have a key`);
        }
        if (!column.title) {
          errors.push(`Column at index ${index} must have a title`);
        }
        if (column.align && !['left', 'center', 'right'].includes(column.align)) {
          errors.push(`Column ${column.key} align must be left, center, or right`);
        }
      });
    }
    
    return {
      isValid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
      warnings: warnings.length > 0 ? warnings : undefined
    };
  }





  private addGlobalSearch(): void {
    if (!this.container) return;
    
    // Create search container
    const searchContainer = document.createElement('div');
    searchContainer.style.marginBottom = '10px';
    searchContainer.style.display = 'flex';
    searchContainer.style.alignItems = 'center';
    
    // Create search input
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = 'Search...';
    searchInput.style.flex = '1';
    searchInput.style.padding = '8px';
    searchInput.style.border = '1px solid #ccc';
    searchInput.style.borderRadius = '4px';
    
    // Create search button
    const searchButton = document.createElement('button');
    searchButton.textContent = 'Search';
    searchButton.style.marginLeft = '8px';
    searchButton.style.padding = '8px 16px';
    searchButton.style.border = '1px solid #007acc';
    searchButton.style.backgroundColor = '#007acc';
    searchButton.style.color = 'white';
    searchButton.style.borderRadius = '4px';
    searchButton.style.cursor = 'pointer';
    
    searchButton.addEventListener('click', () => {
      this.handleSearch(searchInput.value);
    });
    
    searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.handleSearch(searchInput.value);
      }
    });
    
    searchContainer.appendChild(searchInput);
    searchContainer.appendChild(searchButton);
    
    // Insert search before table
    this.container.insertBefore(searchContainer, this.tableElement);
  }


  private handleSearch(searchTerm: string): void {
    if (!searchTerm.trim()) {
      // Reset to original data if search is empty
      this.populateTable();
      return;
    }
    
    const filteredData = this.getConfig().data.filter((row: any) => {
      return Object.values(row).some(value => {
        if (value === null || value === undefined) return false;
        return String(value).toLowerCase().includes(searchTerm.toLowerCase());
      });
    });
    
    // Create a temporary config with filtered data
    const tempConfig = { ...this.config, data: filteredData };
    this.populateTableWithConfig(tempConfig);
    
    this.emit('table-searched', {
      searchTerm,
      results: filteredData.length
    });
  }

  private handleRowSelect(row: any, rowIndex: number): void {
    if (!this.getConfig().selection.enabled) return;
    
    // Clear previous selections
    const rows = this.tableElement?.querySelectorAll('tbody tr');
    rows?.forEach(r => r.classList.remove('selected'));
    
    // Select current row
    const selectedRow = rows?.[rowIndex];
    if (selectedRow) {
      selectedRow.classList.add('selected');
    }
    
    this.emit('row-selected', {
      row,
      rowIndex
    });
  }

  private formatValue(value: any, format: string): string {
    switch (format) {
      case 'number':
        return new Intl.NumberFormat().format(Number(value));
      case 'currency':
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD'
        }).format(Number(value));
      case 'percent':
        return new Intl.NumberFormat('en-US', {
          style: 'percent',
          minimumFractionDigits: 2
        }).format(Number(value) / 100);
      case 'date':
        return new Intl.DateTimeFormat('en-US').format(new Date(value));
      default:
        return String(value);
    }
  }

  private populateTableWithConfig(config: any): void {
    if (!this.tableElement) return;
    
    const tbody = this.tableElement.querySelector('tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    config.data.forEach((row: any, rowIndex: number) => {
      const tr = document.createElement('tr');
      
      config.columns.forEach((column: any) => {
        const td = document.createElement('td');
        let value = row[column.key] ?? '';
        
        if (column.format) {
          value = this.formatValue(value, column.format);
        }
        
        td.textContent = value;
        
        if (column.align) {
          td.style.textAlign = column.align;
        }
        
        tr.appendChild(td);
      });
      
      if (config.selection.enabled) {
        tr.style.cursor = 'pointer';
        tr.addEventListener('click', () => this.handleRowSelect(row, rowIndex));
      }
      
      tbody.appendChild(tr);
    });
  }

  // Public methods for table interaction
  public getTableData(): any[] {
    return this.getConfig().data;
  }

  public getSelectedRows(): any[] {
    if (!this.tableElement) return [];
    
    const selectedRows = this.tableElement.querySelectorAll('tr.selected');
    return Array.from(selectedRows).map(row => {
      const rowIndex = Array.from(row.parentNode?.children || []).indexOf(row);
      return this.getConfig().data[rowIndex];
    });
  }

  public exportToCSV(filename: string = 'data.csv'): void {
    if (this.getConfig().data.length === 0) return;
    
    const headers = this.getConfig().columns.map(col => col.title);
    const csvContent = [
      headers.join(','),
      ...this.getConfig().data.map(row =>
        this.getConfig().columns.map(col => {
          let value = row[col.key] ?? '';
          // Escape quotes and wrap in quotes if contains commas
          if (String(value).includes(',')) {
            return `"${String(value).replace(/"/g, '""')}"`;
          }
          return value;
        }).join(',')
      )
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
  }

  public printTable(): void {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Table Print</title>
        <style>
          body { font-family: Arial, sans-serif; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f5f5f5; }
        </style>
      </head>
      <body>
        ${this.tableElement?.outerHTML || ''}
      </body>
      </html>
    `;
    
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();
  }
}