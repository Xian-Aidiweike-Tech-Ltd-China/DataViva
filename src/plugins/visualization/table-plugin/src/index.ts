import type { 
  IVisualizationPlugin, 
  PluginManifest, 
  PluginContext, 
  ValidationResult 
} from 'visualization-platform';

export default class TablePlugin implements IVisualizationPlugin {
  // Plugin metadata
  id = 'table';
  name = 'Table Plugin';
  version = '1.0.0';
  type = 'table' as const;
  category = 'visualization' as const;
  
  // Plugin state
  private context: PluginContext | null = null;
  private container: HTMLElement | null = null;
  private config: any = {};
  private tableElement: HTMLTableElement | null = null;
  private data: any[] = [];
  private columns: string[] = [];
  
  // Plugin manifest
  manifest: PluginManifest = {
    id: this.id,
    name: this.name,
    version: this.version,
    type: this.type,
    category: this.category,
    entry: './index.js',
    description: 'Data table visualization plugin with sorting, filtering, and pagination',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'sort', 'filter', 'pagination', 'export'],
    platformVersion: '1.0.0',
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
              width: { type: 'string' },
              sortable: { type: 'boolean', default: true },
              filterable: { type: 'boolean', default: true },
              align: { type: 'string', enum: ['left', 'center', 'right'], default: 'left' },
              format: { type: 'string' }
            },
            required: ['key', 'title']
          }
        },
        pagination: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean', default: false },
            pageSize: { type: 'number', default: 10 },
            pageSizes: { type: 'array', items: { type: 'number' }, default: [10, 25, 50, 100] }
          }
        },
        sorting: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean', default: true },
            multiSort: { type: 'boolean', default: false }
          }
        },
        filtering: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean', default: true },
            globalSearch: { type: 'boolean', default: true }
          }
        },
        styles: {
          type: 'object',
          properties: {
            striped: { type: 'boolean', default: true },
            bordered: { type: 'boolean', default: false },
            hover: { type: 'boolean', default: true },
            compact: { type: 'boolean', default: false },
            theme: { type: 'string', enum: ['light', 'dark', 'auto'], default: 'auto' }
          }
        },
        selection: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean', default: false },
            mode: { type: 'string', enum: ['single', 'multiple'], default: 'single' }
          }
        },
        export: {
          type: 'object',
          properties: {
            csv: { type: 'boolean', default: true },
            excel: { type: 'boolean', default: false },
            print: { type: 'boolean', default: true }
          }
        }
      },
      required: ['data']
    },
    defaultConfig: {
      data: [],
      columns: [],
      pagination: {
        enabled: false,
        pageSize: 10,
        pageSizes: [10, 25, 50, 100]
      },
      sorting: {
        enabled: true,
        multiSort: false
      },
      filtering: {
        enabled: true,
        globalSearch: true
      },
      styles: {
        striped: true,
        bordered: false,
        hover: true,
        compact: false,
        theme: 'auto'
      },
      selection: {
        enabled: false,
        mode: 'single'
      },
      export: {
        csv: true,
        excel: false,
        print: true
      }
    }
  };

  async initialize(context: PluginContext, config?: any): Promise<void> {
    this.context = context;
    this.config = { ...this.manifest.defaultConfig, ...config };
    
    // Extract columns from data if not provided
    if (this.config.data.length > 0 && this.config.columns.length === 0) {
      this.config.columns = this.inferColumnsFromData(this.config.data);
    }
    
    this.context.logger.info('TablePlugin initialized');
  }

  async render(config: any, container: HTMLElement): Promise<void> {
    if (!container) {
      throw new Error('Container element is required');
    }
    
    this.container = container;
    this.config = { ...this.config, ...config };
    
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
      
      this.context?.logger.info('Table rendered successfully');
    } catch (error) {
      this.context?.logger.error('Failed to render table:', error);
      throw error;
    }
  }

  async update(data: any): Promise<void> {
    if (!this.container) return;
    
    try {
      if (data.data) {
        this.config.data = data.data;
        
        // Update columns if data structure changed
        if (data.data.length > 0 && this.config.columns.length === 0) {
          this.config.columns = this.inferColumnsFromData(data.data);
        }
      }
      
      if (data.columns) {
        this.config.columns = data.columns;
      }
      
      if (data.config) {
        this.config = { ...this.config, ...data.config };
      }
      
      // Re-render the table
      await this.render({}, this.container);
      
      this.context?.logger.info('Table updated successfully');
    } catch (error) {
      this.context?.logger.error('Failed to update table:', error);
      throw error;
    }
  }

  resize(): void {
    if (this.tableElement) {
      this.tableElement.style.width = '100%';
    }
  }

  destroy(): void {
    if (this.tableElement) {
      this.tableElement.remove();
      this.tableElement = null;
    }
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

  async terminate(): Promise<void> {
    this.context?.logger.info('TablePlugin terminated');
    this.destroy();
    this.context = null;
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
    
    this.config.columns.forEach((column: any) => {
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
    this.config.data.forEach((rowData: any) => {
      const row = document.createElement('tr');
      
      this.config.columns.forEach((column: any) => {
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
      const column = this.config.columns[index];
      if (column?.sortable) {
        header.style.cursor = 'pointer';
        header.addEventListener('click', () => this.handleSort(column.key));
      }
    });
  }
  
  private handleSort(columnKey: string): void {
    if (!this.config.data || this.config.data.length === 0) return;
    
    // Toggle sort order if clicking the same column
    const isSameColumn = this.config.sortField === columnKey;
    const sortOrder = isSameColumn && this.config.sortOrder === 'asc' ? 'desc' : 'asc';
    
    // Update sort configuration
    this.config.sortField = columnKey;
    this.config.sortOrder = sortOrder;
    
    // Sort the data
    this.config.data.sort((a: any, b: any) => {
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
      const column = this.config.columns[index];
      if (!column) return;
      
      // Clear previous indicators
      header.textContent = header.textContent?.replace(/ [▼▲]$/, '') || '';
      
      // Add new indicator if this is the sorted column
      if (column.key === this.config.sortField) {
        const indicator = document.createElement('span');
        indicator.textContent = this.config.sortOrder === 'asc' ? ' ▲' : ' ▼';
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

  private createTableStructure(): void {
    if (!this.container) return;
    
    // Create table element
    this.tableElement = document.createElement('table');
    this.tableElement.className = 'data-table';
    this.tableElement.style.width = '100%';
    this.tableElement.style.borderCollapse = 'collapse';
    
    // Create table header
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    
    this.config.columns.forEach((column: any) => {
      const th = document.createElement('th');
      th.textContent = column.title;
      th.dataset.key = column.key;
      
      // Apply column styles
      if (column.width) {
        th.style.width = column.width;
      }
      if (column.align) {
        th.style.textAlign = column.align;
      }
      
      // Add sorting indicator if enabled
      if (this.config.sorting.enabled && column.sortable !== false) {
        th.style.cursor = 'pointer';
        th.addEventListener('click', () => this.handleSort(column.key));
      }
      
      headerRow.appendChild(th);
    });
    
    thead.appendChild(headerRow);
    this.tableElement.appendChild(thead);
    
    // Create table body
    const tbody = document.createElement('tbody');
    this.tableElement.appendChild(tbody);
    
    this.container.appendChild(this.tableElement);
  }

  private populateTable(): void {
    if (!this.tableElement) return;
    
    const tbody = this.tableElement.querySelector('tbody');
    if (!tbody) return;
    
    // Clear existing rows
    tbody.innerHTML = '';
    
    // Add data rows
    this.config.data.forEach((row: any, rowIndex: number) => {
      const tr = document.createElement('tr');
      
      this.config.columns.forEach((column: any) => {
        const td = document.createElement('td');
        
        // Get cell value
        let value = row[column.key];
        if (value === undefined || value === null) {
          value = '';
        }
        
        // Apply formatting if specified
        if (column.format) {
          value = this.formatValue(value, column.format);
        }
        
        td.textContent = value;
        
        // Apply column alignment
        if (column.align) {
          td.style.textAlign = column.align;
        }
        
        tr.appendChild(td);
      });
      
      // Add row event handlers
      if (this.config.selection.enabled) {
        tr.style.cursor = 'pointer';
        tr.addEventListener('click', () => this.handleRowSelect(row, rowIndex));
      }
      
      tbody.appendChild(tr);
    });
  }

  private applyStyles(): void {
    if (!this.tableElement) return;
    
    // Apply table styles
    if (this.config.styles.striped) {
      this.tableElement.classList.add('table-striped');
    }
    if (this.config.styles.bordered) {
      this.tableElement.classList.add('table-bordered');
    }
    if (this.config.styles.hover) {
      this.tableElement.classList.add('table-hover');
    }
    if (this.config.styles.compact) {
      this.tableElement.classList.add('table-compact');
    }
    
    // Apply theme
    if (this.config.styles.theme === 'dark') {
      this.tableElement.classList.add('table-dark');
    } else if (this.config.styles.theme === 'auto') {
      // Auto theme based on system preference
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        this.tableElement.classList.add('table-dark');
      }
    }
  }

  private setupEventHandlers(): void {
    if (!this.tableElement) return;
    
    // Set up sorting handlers
    if (this.config.sorting.enabled) {
      const headers = this.tableElement.querySelectorAll('th');
      headers.forEach(header => {
        const columnKey = header.dataset.key;
        const columnConfig = this.config.columns.find((col: any) => col.key === columnKey);
        
        if (columnConfig && columnConfig.sortable !== false) {
          header.addEventListener('click', () => this.handleSort(columnKey));
        }
      });
    }
    
    // Set up global search if enabled
    if (this.config.filtering.enabled && this.config.filtering.globalSearch) {
      this.addGlobalSearch();
    }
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

  private handleSort(columnKey: string): void {
    if (!this.config.sorting.enabled) return;
    
    this.context?.logger.info(`Sorting by column: ${columnKey}`);
    
    // Sort the data
    this.config.data.sort((a: any, b: any) => {
      const aValue = a[columnKey];
      const bValue = b[columnKey];
      
      if (aValue === bValue) return 0;
      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;
      
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return aValue.localeCompare(bValue);
      }
      
      return aValue > bValue ? 1 : -1;
    });
    
    // Re-render the table
    this.populateTable();
    
    // Emit sort event
    this.context?.eventBus.emit('table-sorted', {
      column: columnKey,
      data: this.config.data
    });
  }

  private handleSearch(searchTerm: string): void {
    if (!searchTerm.trim()) {
      // Reset to original data if search is empty
      this.populateTable();
      return;
    }
    
    const filteredData = this.config.data.filter((row: any) => {
      return Object.values(row).some(value => {
        if (value === null || value === undefined) return false;
        return String(value).toLowerCase().includes(searchTerm.toLowerCase());
      });
    });
    
    // Create a temporary config with filtered data
    const tempConfig = { ...this.config, data: filteredData };
    this.populateTableWithConfig(tempConfig);
    
    this.context?.eventBus.emit('table-searched', {
      searchTerm,
      results: filteredData.length
    });
  }

  private handleRowSelect(row: any, rowIndex: number): void {
    if (!this.config.selection.enabled) return;
    
    // Clear previous selections
    const rows = this.tableElement?.querySelectorAll('tbody tr');
    rows?.forEach(r => r.classList.remove('selected'));
    
    // Select current row
    const selectedRow = rows?.[rowIndex];
    if (selectedRow) {
      selectedRow.classList.add('selected');
    }
    
    this.context?.eventBus.emit('row-selected', {
      row,
      rowIndex
    });
  }

  private inferColumnsFromData(data: any[]): any[] {
    if (data.length === 0) return [];
    
    const firstRow = data[0];
    return Object.keys(firstRow).map(key => ({
      key: key,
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
    return this.config.data;
  }

  public getSelectedRows(): any[] {
    if (!this.tableElement) return [];
    
    const selectedRows = this.tableElement.querySelectorAll('tr.selected');
    return Array.from(selectedRows).map(row => {
      const rowIndex = Array.from(row.parentNode?.children || []).indexOf(row);
      return this.config.data[rowIndex];
    });
  }

  public exportToCSV(filename: string = 'data.csv'): void {
    if (this.config.data.length === 0) return;
    
    const headers = this.config.columns.map(col => col.title);
    const csvContent = [
      headers.join(','),
      ...this.config.data.map(row =>
        this.config.columns.map(col => {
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