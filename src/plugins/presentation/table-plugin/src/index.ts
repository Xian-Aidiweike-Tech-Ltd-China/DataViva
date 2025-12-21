import { createApp, reactive, h, watchEffect } from 'vue';
import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import { PLUGIN_METADATA } from './metadata';
import { NConfigProvider } from 'naive-ui';

// Import plugin modules
import { validateTableConfig } from './schemas';

// Import default configuration
import { tableDefaults } from './config/defaults';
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

export default class TablePlugin extends BasePresentationPlugin {
  readonly metadata = PLUGIN_METADATA;

  /**
   * Get plugin-specific default values
   * 
   * Returns default configuration values for the Table plugin.
   * These defaults are the base layer that everything else builds upon.
   * 
   * Priority order:
   * 1. Dashboard JSON schema (highest priority)
   * 2. Built-in theme (theme.commonStyles.table)
   * 3. Plugin defaults (lowest priority, this method)
   * 
   * @returns Default Table plugin configuration
   * @protected
   */
  protected getPluginDefaults(): any {
    return { ...tableDefaults };
  }

  // Plugin state
  protected container: HTMLElement | undefined = undefined;
  private config: TablePluginConfig = {
    ...tableDefaults,
    selection: {
      enabled: false,
      multiple: true,
      type: 'checkbox' as const
        },
        styles: {
      ...tableDefaults.styles,
      size: 'medium' as const
    },
    export: {
      ...tableDefaults.export,
      formats: ['csv', 'excel'] as ('csv' | 'excel' | 'pdf' | 'json')[]
    }
  } as TablePluginConfig;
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
    isRendered: false,
    isLoading: false
  };
  private vueApp: any = null;
  private reactiveState: { state: TablePluginState; config: TablePluginConfig } | null = null;
  private lastDataLogKey: string | null = null;

  constructor() {
    super();
  }

  /**
   * Deep merge helper for nested objects
   * @private
   */
  private deepMergeTableObjects(target: any, source: any): any {
    if (!source || typeof source !== 'object' || Array.isArray(source)) {
      return source !== undefined ? source : target;
    }
    
    if (!target || typeof target !== 'object' || Array.isArray(target)) {
      return { ...source };
    }
    
    const result = { ...target };
    
    Object.keys(source).forEach(key => {
      if (source[key] !== undefined && source[key] !== null) {
        if (
          typeof source[key] === 'object' &&
          !Array.isArray(source[key]) &&
          typeof target[key] === 'object' &&
          !Array.isArray(target[key]) &&
          target[key] !== null
        ) {
          // Recursively merge nested objects
          result[key] = this.deepMergeTableObjects(target[key], source[key]);
        } else {
          // Override with source value
          result[key] = source[key];
        }
      }
    });
    
    return result;
  }

  /**
   * Merge Table configuration with proper priority:
   * 1. Default values (tableDefaults) - lowest priority
   * 2. Built-in theme (theme.commonStyles.table) - medium priority
   * 3. Dashboard JSON schema (config) - highest priority
   * 
   * This ensures that dashboard JSON schema overrides built-in theme and default values,
   * and built-in theme overrides default values.
   * 
   * @param config - Dashboard JSON schema configuration (highest priority)
   * @returns Merged configuration with proper priority applied
   * @protected
   */
  protected mergeTableConfig(config?: any): any {
    // Step 1: Start with default values (lowest priority)
    let merged: any = { ...tableDefaults };
    
    // Step 2: Merge with built-in theme (medium priority)
    // Theme overrides defaults
    if (this.theme && typeof this.theme === 'object' && 'commonStyles' in this.theme) {
      const themeTable = (this.theme as any).commonStyles?.table;
      if (themeTable && typeof themeTable === 'object') {
        // Deep merge theme properties
        merged = this.deepMergeTableObjects(merged, themeTable);
      }
    }
    
    // Step 3: Merge with dashboard JSON schema (highest priority)
    // Dashboard JSON overrides both theme and defaults
    if (config && typeof config === 'object') {
      merged = this.deepMergeTableObjects(merged, config);
    }
    
    return merged;
  }

  async initialize(config?: any): Promise<void> {
    // Merge config with proper priority: defaults < theme < dashboard JSON
    const mergedConfig = this.mergeTableConfig(config);
    this.config = mergedConfig as TablePluginConfig;
    
    // Validate configuration
    const validation = validateTableConfig(this.config);
    
    if (!validation.isValid) {
      console.error(`[TablePlugin] Invalid table configuration: ${validation.errors?.join(', ')}`);
      throw new Error(`Invalid table configuration: ${validation.errors?.join(', ')}`);
    }
    
    // Process columns
    this.state.columns = this.processColumns(mergeColumnConfigs(this.config.columns));
    
    // Set loading state during initialization
    this.state.isLoading = true;
    this.state.isInitialized = true;
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    if (!(container instanceof HTMLElement)) {
      console.error(`[TablePlugin] Container must be an HTMLElement, got: ${typeof container}`);
      throw new Error(`Container must be an HTMLElement, got: ${typeof container}`);
    }
    
    // Setup container with custom styles (simplified approach)
    this.setupContainer(container, {
      minHeight: '0', // Use 0 to allow flex shrinking in panels
      minWidth: '200px',
      display: 'flex',
      flexDirection: 'column'
    });
    this.container = container;
    
    // Merge config with proper priority: defaults < theme < dashboard JSON
    // First merge with data source defaults (via mergeConfig), then merge with plugin defaults and theme
    const mergedWithDataSourceDefaults = this.mergeConfig(config);
    const finalConfig = this.mergeTableConfig(mergedWithDataSourceDefaults);
    // Set the merged config directly (don't merge with old config to avoid conflicts)
    this.setConfig(finalConfig);
    
    if (data) {
      this.setData(data);
      this.logDataReceived('render', data);
    }

    try {

      // Set loading state (don't set innerHTML directly - Vue will handle rendering)
      this.state.isLoading = true;

      // Process data asynchronously
      await this.processDataAsync();

      // Ensure loading is false after processing
      this.state.isLoading = false;

      // Create reactive state for Vue (with correct loading state)
      // CRITICAL: Use finalConfig directly, not this.config (which might be stale)
      this.reactiveState = reactive({
        state: { ...this.state },
        config: { ...finalConfig }
      });

      // Create Vue app with reactive state
      this.createVueApp();
      
      this.state.isRendered = true;
    } catch (error) {
      console.error(`[TablePlugin] Failed to render table:`, error);
      throw error;
    }
  }

  async updateData(data: any): Promise<void> {
    await this.update(data, undefined);
  }

  async updateConfig(config: any): Promise<void> {
    await this.update(undefined, config);
  }

  async update(data: any, config?: any): Promise<void> {
    // CRITICAL: update() should NEVER call render() or replace innerHTML
    // It should only update existing mounted component's reactive state
    if (!this.vueApp || !this.reactiveState || !this.container) {
      console.warn(`[${this.metadata.id}] update() called but component is not mounted. This should not happen.`);
      return;
    }

    // Only update config if explicitly provided - preserve existing styling during data-only refreshes
    if (!this.shouldPreserveConfig(config)) {
      // Merge config with proper priority: defaults < theme < dashboard JSON
      const mergedWithDataSourceDefaults = this.mergeConfig(config);
      const finalConfig = this.mergeTableConfig(mergedWithDataSourceDefaults);
      // Set the merged config directly (don't merge with old config to avoid conflicts)
      this.setConfig(finalConfig);
    }
    
    // Only update data if new data is provided - preserve existing data if data is undefined/null
    // This prevents clearing data during debounced updates
    if (data !== undefined && data !== null) {
      this.setData(data);
      this.logDataReceived('update', data);
    } else {
      // If no data provided, keep existing data to prevent "No data available" flicker
      // Only process if we have existing data
      if (!this.getData() && !this.config.data) {
        // No data at all, skip update to avoid clearing
        return;
      }
    }

    try {
      // No loading animation for updates - only show during initial render
      
      // Process updated data synchronously
      this.processData();
      
      // Update reactive state - Vue will reactively update the component
      // This is the ONLY way to update - no innerHTML replacement
      // Replace arrays/objects entirely to ensure reactivity
      this.reactiveState.state.data = [...this.state.data];
      this.reactiveState.state.columns = [...this.state.columns];
      this.reactiveState.state.filteredData = [...this.state.filteredData];
      this.reactiveState.state.sortedData = [...this.state.sortedData];
      this.reactiveState.state.paginatedData = [...this.state.paginatedData];
      this.reactiveState.state.selectedRows = [...this.state.selectedRows];
      this.reactiveState.state.sortOrder = [...this.state.sortOrder];
      this.reactiveState.state.filters = { ...this.state.filters };
      this.reactiveState.state.currentPage = this.state.currentPage;
      this.reactiveState.state.pageSize = this.state.pageSize;
      this.reactiveState.state.isLoading = this.state.isLoading;
      this.reactiveState.state.isInitialized = this.state.isInitialized;
      this.reactiveState.state.isRendered = this.state.isRendered;
      
      // Only update config in reactive state if config was explicitly provided
      // This preserves styling during data-only refreshes
      if (config && Object.keys(config).length > 0) {
        // Deep merge config to preserve styling properties
        this.reactiveState.config = {
          ...this.reactiveState.config, // Preserve existing config (including styles)
          ...this.config // Update with new config values
        };
      }
      // If no config provided, reactiveState.config remains unchanged (styling preserved)
      
    } catch (error) {
      console.error('Failed to update table:', error);
      throw error;
    }
  }

  resize(): void {
    // Table component handles its own resizing
  }

  async destroy(): Promise<void> {
    if (this.vueApp) {
      this.vueApp.unmount();
      this.vueApp = null;
    }
    this.reactiveState = null;

    this.container = undefined;
    this.state.isRendered = false;
    this.state.isInitialized = false;
  }

  setTheme(theme: string | object): void {
    // Store theme in base class
    this.theme = theme;
    
    // If already rendered, update the reactive state with merged theme config
    if (this.reactiveState && this.config) {
      // Merge config with proper priority: defaults < theme < dashboard JSON
      const mergedWithDataSourceDefaults = this.mergeConfig(this.config);
      const mergedConfig = this.mergeTableConfig(mergedWithDataSourceDefaults);
      
      // Update reactive state - Vue will reactively update the component
      this.reactiveState.config = { ...mergedConfig };
    }
  }

  getContainer(): HTMLElement | null {
    return this.container || null;
  }

  async refresh(): Promise<void> {
    if (this.state.isRendered) {
      this.processData();
      // Re-render table after refresh
      if (this.container) {
        const tableHTML = this.generateTableHTML();
        this.container.innerHTML = tableHTML;
        this.attachTableEventListeners(this.container);
      }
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
    // Re-render table after sorting
    if (this.container) {
      const tableHTML = this.generateTableHTML();
      this.container.innerHTML = tableHTML;
      this.attachTableEventListeners(this.container);
    }
  }

  filter(columnKey: string, value: any): void {
    this.state.filters[columnKey] = value;
    this.processData();
    // Re-render table after filtering
    if (this.container) {
      const tableHTML = this.generateTableHTML();
      this.container.innerHTML = tableHTML;
      this.attachTableEventListeners(this.container);
    }
  }

  clearFilters(): void {
    this.state.filters = {};
    this.processData();
    // Re-render table after clearing filters
    if (this.container) {
      const tableHTML = this.generateTableHTML();
      this.container.innerHTML = tableHTML;
      this.attachTableEventListeners(this.container);
    }
  }

  setPage(page: number): void {
    this.state.currentPage = page;
    this.processData();
    // Re-render table after pagination
    if (this.container) {
      const tableHTML = this.generateTableHTML();
      this.container.innerHTML = tableHTML;
      this.attachTableEventListeners(this.container);
    }
  }

  setPageSize(size: number): void {
    this.state.pageSize = size;
    this.state.currentPage = 1;
    this.processData();
    // Re-render table after changing page size
    if (this.container) {
      const tableHTML = this.generateTableHTML();
      this.container.innerHTML = tableHTML;
      this.attachTableEventListeners(this.container);
    }
  }

  // Private methods
  // @ts-ignore - Method kept for backward compatibility
  private showLoadingAnimation(): void {
    // Loading state is now handled by Vue reactive state
    // This method is kept for backward compatibility but doesn't set innerHTML
    if (!this.container) return;
    this.state.isLoading = true;
  }

  private async processDataAsync(): Promise<void> {
    return new Promise((resolve) => {
      // Always process data first
      this.processData();
      
      // Check if we have valid data to display
      const hasValidData = this.state.data && this.state.data.length > 0 && 
                          this.state.columns && this.state.columns.length > 0;
      
      if (!hasValidData) {
        // No valid data, keep loading state for a bit longer
        setTimeout(() => {
          this.hideLoadingAnimation();
          resolve();
        }, 200);
        return;
      }

      // Data is valid, show loading for a minimum time to ensure smooth UX
      setTimeout(() => {
        this.hideLoadingAnimation();
        resolve();
      }, 100); // Minimum loading time for smooth transition
    });
  }

  private hideLoadingAnimation(): void {
    this.state.isLoading = false;
  }

  private formatCellValue(value: any): string {
    if (value === null || value === undefined) {
      return '';
    }
    
    if (typeof value === 'string') {
      return value;
    }
    
    if (typeof value === 'number') {
      return value.toString();
    }
    
    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No';
    }
    
    if (value instanceof Date) {
      return value.toLocaleDateString();
    }
    
    if (typeof value === 'object') {
      // Handle objects by showing a meaningful representation
      if (Array.isArray(value)) {
        return value.length > 0 ? `Array(${value.length})` : 'Empty Array';
      }
      
      // For objects, try to show a meaningful string representation
      if (value.toString && value.toString() !== '[object Object]') {
        return value.toString();
      }
      
      // If it's a simple object with common properties, show them
      const keys = Object.keys(value);
      if (keys.length <= 3) {
        return keys.map(key => `${key}: ${this.formatCellValue(value[key])}`).join(', ');
      }
      
      return `Object(${keys.length} properties)`;
    }
    
    return String(value);
  }

  private processColumns(columns: any[]): any[] {
    return columns.map(column => {
      // Ensure column has proper structure
      const processedColumn = {
        key: this.formatCellValue(column.key || column.name || ''),
        title: this.formatCellValue(column.title || column.label || column.name || column.key || ''),
        type: column.type || 'text',
        sortable: column.sortable !== false,
        filterable: column.filterable !== false,
        width: column.width,
        minWidth: column.minWidth,
        maxWidth: column.maxWidth,
        align: column.align || 'left',
        ellipsis: column.ellipsis !== false,
        resizable: column.resizable !== false,
        fixed: column.fixed,
        render: column.render,
        formatter: column.formatter,
        sorter: column.sorter,
        filterOptions: column.filterOptions
      };
      
      return processedColumn;
    });
  }

  private generateColumnsFromData(data: any[]): any[] {
    if (!data || data.length === 0) {
      return [];
    }

    // Get the first row to determine column structure
    const firstRow = data[0];
    if (!firstRow || typeof firstRow !== 'object') {
      return [];
    }

    const columns: any[] = [];
    const keys = Object.keys(firstRow);

    keys.forEach(key => {
      // Skip internal/metadata keys that shouldn't be displayed
      if (this.isInternalKey(key)) {
        return;
      }

      const value = firstRow[key];
      const column = {
        key: key,
        title: this.formatColumnTitle(key),
        type: this.inferColumnType(value),
        sortable: true,
        filterable: true,
        width: this.calculateColumnWidth(key, value),
        align: this.inferColumnAlignment(value)
      };

      columns.push(column);
    });

    return columns;
  }

  private isInternalKey(key: string): boolean {
    const internalKeys = [
      'data', 'metadata', 'schema', 'id', 'timestamp', 
      '_id', '__v', 'createdAt', 'updatedAt', 'version'
    ];
    return internalKeys.includes(key.toLowerCase());
  }

  private formatColumnTitle(key: string): string {
    // Convert camelCase, snake_case, kebab-case to readable title
    return key
      .replace(/([A-Z])/g, ' $1') // camelCase -> camel Case
      .replace(/_/g, ' ') // snake_case -> snake case
      .replace(/-/g, ' ') // kebab-case -> kebab case
      .replace(/\b\w/g, l => l.toUpperCase()) // Capitalize first letter of each word
      .trim();
  }

  private inferColumnType(value: any): string {
    if (typeof value === 'number') {
      return 'number';
    }
    if (typeof value === 'boolean') {
      return 'boolean';
    }
    if (value instanceof Date) {
      return 'date';
    }
    if (Array.isArray(value)) {
      return 'array';
    }
    return 'text';
  }

  private calculateColumnWidth(key: string, value: any): string {
    // Calculate width based on content
    const keyLength = key.length;
    const valueLength = this.formatCellValue(value).length;
    const maxLength = Math.max(keyLength, valueLength);
    
    // Set reasonable width bounds
    const minWidth = 80;
    const maxWidth = 300;
    const calculatedWidth = Math.max(minWidth, Math.min(maxWidth, maxLength * 8));
    
    return `${calculatedWidth}px`;
  }

  private inferColumnAlignment(value: any): string {
    if (typeof value === 'number') {
      return 'right';
    }
    if (typeof value === 'boolean') {
      return 'center';
    }
    return 'left';
  }

  private getByPath(input: any, path: string): any {
    if (!path || typeof path !== 'string') {
      return input;
    }

    const normalized = path
      .replace(/\[(\d+)\]/g, '.$1')
      .replace(/^\./, '');

    const segments = normalized.split('.').filter(Boolean);
    return segments.reduce((acc: any, key: string) => {
      if (acc === null || acc === undefined) {
        return undefined;
      }
      return (acc as any)[key];
    }, input);
  }

  private isUnifiedDataSetLike(value: any): boolean {
    return !!(
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      typeof (value as any).id === 'string' &&
      Array.isArray((value as any).data) &&
      (value as any).schema &&
      (value as any).metadata
    );
  }

  private logDataReceived(phase: 'render' | 'update', payload: any): void {
    try {
      if (payload === undefined || payload === null) return;

      const isUDS = this.isUnifiedDataSetLike(payload);
      const udsId = isUDS ? (payload as any).id : undefined;

      let rowCount: number | undefined;
      try {
        const rows = this.extractRowsFromData(payload);
        if (Array.isArray(rows)) rowCount = rows.length;
        else if (rows && typeof rows === 'object') rowCount = 1;
        else rowCount = 0;
      } catch {
        rowCount = undefined;
      }

      const key = `${phase}:${isUDS ? 'uds' : typeof payload}:${udsId || ''}:${rowCount ?? ''}`;
      if (this.lastDataLogKey === key) return;
      this.lastDataLogKey = key;

      console.log('[TablePlugin] data received', {
        phase,
        pluginId: this.metadata?.id,
        isUnifiedDataSet: isUDS,
        dataId: udsId,
        rowCount,
        payloadType: Array.isArray(payload) ? 'array' : typeof payload
      });
    } catch {
      return;
    }
  }

  private extractRowsFromData(rawData: any): any {
    const extracted = this.extractData(rawData);
    const valueField = (this.config as any)?.dataMapping?.valueField;

    if (!valueField) {
      return extracted;
    }

    const mapped = this.getByPath(extracted, valueField);
    if (mapped !== undefined) {
      return mapped;
    }

    console.warn('[TablePlugin] dataMapping.valueField did not resolve, falling back to extracted data', {
      valueField,
      extractedType: typeof extracted
    });
    return extracted;
  }

  private processData(): void {
    let rawData = this.getData() || this.config.data;
    
    // If no data available, preserve existing state.data to prevent clearing
    if (!rawData) {
      // Keep existing data if available, only clear if we explicitly have no data
      if (this.state.data && this.state.data.length > 0) {
        // Preserve existing data - don't process and clear it
        return;
      }
      // No existing data either, proceed with empty state
      rawData = [];
    }
    
    let data;
    
    // Backward compatibility: allow wrapper object { data: [...], columns: [...] }
    if (rawData && typeof rawData === 'object' && !Array.isArray(rawData) && 'data' in rawData && 'columns' in rawData) {
      data = rawData.data;
      // Update columns if provided
      if (Array.isArray(rawData.columns) && rawData.columns.length > 0) {
        this.state.columns = this.processColumns(rawData.columns);
      }
    }
    else {
      // Scheme B: plugins receive UnifiedDataSet; always use shared extractor.
      // For non-UDS payloads, extractData returns the value as-is.
      data = this.extractRowsFromData(rawData);

      // If extractor/mapping returns a single object row, normalize to array of rows.
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        data = [data];
      }
    }
    
    // Ensure data is an array
    if (!Array.isArray(data)) {
      console.warn(`[TablePlugin] Data is not an array after extraction. Type: ${typeof data}, Value:`, data);
      // Only log warning if we're actually trying to replace existing data
      if (this.state.data && this.state.data.length > 0) {
        console.warn(`[TablePlugin] Data is not an array, preserving existing data. Received:`, data);
        return; // Preserve existing data
      }
      console.warn(`[TablePlugin] Data is not an array, converting to empty array. Received:`, data);
      data = [];
    }
    
    // Generate columns from data if no columns are provided
    if (this.state.columns.length === 0 && data.length > 0) {
      this.state.columns = this.generateColumnsFromData(data);
    }
    
    // Generate row keys
    data = generateRowKeys(data);
    
    // Apply filters
    if (Object.keys(this.state.filters).length > 0) {
      this.state.filteredData = filterData(data, this.state.filters);
    } else {
      this.state.filteredData = data;
    }
    
    // Apply sorting
    if (this.state.sortOrder.length > 0) {
      this.state.sortedData = sortData(
        this.state.filteredData, 
        this.state.sortOrder[0].columnKey, 
        this.state.sortOrder[0].order
      );
    } else {
      this.state.sortedData = this.state.filteredData;
    }
    
    // Apply pagination
    if (this.config.pagination?.enabled) {
      const result = paginateData(
        this.state.sortedData, 
        this.state.currentPage, 
        this.state.pageSize
      );
      this.state.paginatedData = result.data;
    } else {
      this.state.paginatedData = this.state.sortedData;
    }
    
    this.state.data = this.state.paginatedData;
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

  get tableIsLoading(): boolean {
    return this.state.isLoading;
  }
  
  // Override base class isLoading to use state
  protected isLoading(): boolean {
    return this.state.isLoading;
  }

  // Generate HTML table
  private generateTableHTML(): string {
    const { columns, data } = this.state;
    const styles = this.config.styles || {};
    const headerStyle = (this.config as any).headerStyle || {};
    const rowStyle = (this.config as any).rowStyle || {};
    
    // If still loading, show loading animation
    if (this.state.isLoading) {
      return this.generateLoadingHTML();
    }
    
    // If no data or no columns, return empty table
    if (!data || data.length === 0 || !columns || columns.length === 0) {
      return this.generateEmptyTableHTML();
    }
    
    // Build container styles
    // Container should not scroll - only tbody will scroll
    const containerStyles = [
      'width: 100%',
      'height: 100%',
      'min-height: 0',
      'overflow: hidden',
      'display: flex',
      'flex-direction: column',
      (this.config as any).backgroundColor ? `background-color: ${(this.config as any).backgroundColor}` : '',
      styles.height ? `height: ${styles.height}px; max-height: ${styles.height}px` : '',
      styles.maxHeight ? `max-height: ${styles.maxHeight}px` : ''
    ].filter(Boolean).join('; ');
    
    // Build table styles
    const tableStyles = [
      'width: 100%',
      'border-collapse: collapse',
      styles.bordered ? 'border: 1px solid #ddd' : '',
      (this.config as any).backgroundColor ? `background-color: ${(this.config as any).backgroundColor}` : '',
      'table-layout: auto',
      'display: table'
    ].filter(Boolean).join('; ');
    
    // Build thead styles for fixed header (not sticky, just part of table structure)
    const theadStyles = [
      'display: table-header-group',
      'background-color: ' + (headerStyle.backgroundColor || '#f5f5f5')
    ].filter(Boolean).join('; ');
    
    // Build tbody wrapper styles - this will be the scrollable area
    const tbodyWrapperStyles = [
      'flex: 1',
      'min-height: 0',
      'overflow-x: auto',
      'overflow-y: auto',
      'display: block'
    ].filter(Boolean).join('; ');
    
    // Build tbody styles
    const tbodyStyles = [
      'display: table-row-group'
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
          <thead style="${theadStyles}">
            <tr style="${headerRowStyles}">
    `;
    
    // Add column headers
    columns.forEach(column => {
      const columnWidth = column.width ? 
        (typeof column.width === 'string' ? column.width : `${column.width}px`) : 
        'auto';
      
      const headerTitle = this.formatCellValue(column.title);
      html += `<th style="${headerCellStyles}; width: ${columnWidth};">${headerTitle}</th>`;
    });
    
    html += `
            </tr>
          </thead>
        </table>
        <div style="${tbodyWrapperStyles}">
          <table class="table" style="${tableStyles}">
            <colgroup>
    `;
    
    // Add column width definitions for tbody table
    columns.forEach(column => {
      const columnWidth = column.width ? 
        (typeof column.width === 'string' ? column.width : `${column.width}px`) : 
        'auto';
      html += `<col style="width: ${columnWidth};" />`;
    });
    
    html += `
            </colgroup>
            <tbody style="${tbodyStyles}">
    `;
    
    // Add data rows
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
        const rawValue = row[column.key];
        const value = this.formatCellValue(rawValue);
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
      </div>
    `;
    
    // Always apply scrollbar styles to match panel style - target the scrollable tbody wrapper
    const scrollbarTrackColor = (this.config as any).scrollbarTrackColor || 'rgba(255, 255, 255, 0.1)';
    const scrollbarThumbColor = (this.config as any).scrollbarThumbColor || 'rgba(255, 255, 255, 0.3)';
    const scrollbarThumbHoverColor = (this.config as any).scrollbarThumbHoverColor || 'rgba(255, 255, 255, 0.5)';
    
      const scrollbarStyles = `
        <style>
        /* Target the scrollable tbody wrapper div */
        .table-container > div::-webkit-scrollbar {
            width: 8px;
            height: 8px;
          }
        .table-container > div::-webkit-scrollbar-track {
          background: ${scrollbarTrackColor};
            border-radius: 4px;
          }
        .table-container > div::-webkit-scrollbar-thumb {
          background: ${scrollbarThumbColor};
            border-radius: 4px;
          }
        .table-container > div::-webkit-scrollbar-thumb:hover {
          background: ${scrollbarThumbHoverColor};
        }
        /* Firefox scrollbar styles */
        .table-container > div {
          scrollbar-width: thin;
          scrollbar-color: ${scrollbarThumbColor} ${scrollbarTrackColor};
          }
        </style>
      `;
      html = scrollbarStyles + html;
    
    return html;
  }

  private generateLoadingHTML(): string {
    return `
      <div class="table-loading-container" style="
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        min-height: 200px;
        background-color: #fafafa;
        border-radius: 4px;
      ">
        <div class="loading-background" style="
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent);
          animation: shimmer 2s infinite;
        "></div>
        <div class="loading-spinner" style="
          width: 48px;
          height: 48px;
          border: 4px solid #f3f3f3;
          border-top: 4px solid #3498db;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 20px;
          position: relative;
          z-index: 1;
        "></div>
        <div class="loading-text" style="
          color: #666;
          font-size: 14px;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          font-weight: 500;
          position: relative;
          z-index: 1;
        ">Processing table data...</div>
        <div class="loading-dots" style="
          color: #999;
          font-size: 12px;
          margin-top: 8px;
          position: relative;
          z-index: 1;
        ">Please wait</div>
        <style>
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          @keyframes shimmer {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }
        </style>
      </div>
    `;
  }

  private generateEmptyTableHTML(): string {
    const styles = this.config.styles || {};
    const headerStyle = (this.config as any).headerStyle || {};
    
    const containerStyles = [
      'width: 100%',
      'height: 100%',
      'min-height: 0',
      'overflow: hidden',
      'display: flex',
      'flex-direction: column',
      (this.config as any).backgroundColor ? `background-color: ${(this.config as any).backgroundColor}` : '',
      styles.height ? `height: ${styles.height}px; max-height: ${styles.height}px` : '',
      styles.maxHeight ? `max-height: ${styles.maxHeight}px` : ''
    ].filter(Boolean).join('; ');
    
    // @ts-ignore - Table styles calculated but not used in this method
    const _tableStyles = [
      'width: 100%',
      'border-collapse: collapse',
      styles.bordered ? 'border: 1px solid #ddd' : '',
      (this.config as any).backgroundColor ? `background-color: ${(this.config as any).backgroundColor}` : ''
    ].filter(Boolean).join('; ');
    
    const headerRowStyles = [
      headerStyle.backgroundColor ? `background-color: ${headerStyle.backgroundColor}` : '#f5f5f5',
      headerStyle.color ? `color: ${headerStyle.color}` : '',
      headerStyle.padding ? `padding: ${headerStyle.padding}` : 'padding: 8px',
      headerStyle.fontSize ? `font-size: ${headerStyle.fontSize}` : '',
      headerStyle.fontWeight ? `font-weight: ${headerStyle.fontWeight}` : '',
      headerStyle.textAlign ? `text-align: ${headerStyle.textAlign}` : 'text-align: left'
    ].filter(Boolean).join('; ');
    
    const headerCellStyles = [
      'padding: 8px',
      'text-align: left',
      'border-bottom: 1px solid #ddd',
      headerStyle.color ? `color: ${headerStyle.color}` : '',
      headerStyle.fontSize ? `font-size: ${headerStyle.fontSize}` : '',
      headerStyle.fontWeight ? `font-weight: ${headerStyle.fontWeight}` : ''
    ].filter(Boolean).join('; ');
    
    // Build table styles for empty state
    const tableStylesEmpty = [
      'width: 100%',
      'border-collapse: collapse',
      styles.bordered ? 'border: 1px solid #ddd' : '',
      (this.config as any).backgroundColor ? `background-color: ${(this.config as any).backgroundColor}` : '',
      'table-layout: auto',
      'display: table'
    ].filter(Boolean).join('; ');
    
    const theadStylesEmpty = [
      'display: table-header-group',
      'background-color: ' + (headerStyle.backgroundColor || '#f5f5f5')
    ].filter(Boolean).join('; ');
    
    const tbodyWrapperStylesEmpty = [
      'flex: 1',
      'min-height: 0',
      'overflow-x: auto',
      'overflow-y: auto',
      'display: block'
    ].filter(Boolean).join('; ');
    
    const tbodyStylesEmpty = [
      'display: table-row-group'
    ].filter(Boolean).join('; ');
    
    let html = `
      <div class="table-container" style="${containerStyles}">
        <table class="table" style="${tableStylesEmpty}">
          <thead style="${theadStylesEmpty}">
            <tr style="${headerRowStyles}">
    `;
    
    // Add column headers
    this.state.columns.forEach(column => {
      const columnWidth = column.width ? 
        (typeof column.width === 'string' ? column.width : `${column.width}px`) : 
        'auto';
      
      const headerTitle = this.formatCellValue(column.title);
      html += `<th style="${headerCellStyles}; width: ${columnWidth};">${headerTitle}</th>`;
    });
    
    html += `
            </tr>
          </thead>
        </table>
        <div style="${tbodyWrapperStylesEmpty}">
          <table class="table" style="${tableStylesEmpty}">
            <colgroup>
    `;
    
    // Add column width definitions
    this.state.columns.forEach(column => {
      const columnWidth = column.width ? 
        (typeof column.width === 'string' ? column.width : `${column.width}px`) : 
        'auto';
      html += `<col style="width: ${columnWidth};" />`;
    });
    
    html += `
            </colgroup>
            <tbody style="${tbodyStylesEmpty}">
            <tr>
              <td colspan="${this.state.columns.length}" style="
                text-align: center;
                padding: 40px;
                color: #999;
                font-style: italic;
              ">No data available</td>
            </tr>
          </tbody>
        </table>
        </div>
      </div>
    `;
    
    // Always apply scrollbar styles to match panel style - target the scrollable tbody wrapper
    const scrollbarTrackColor = (this.config as any).scrollbarTrackColor || 'rgba(255, 255, 255, 0.1)';
    const scrollbarThumbColor = (this.config as any).scrollbarThumbColor || 'rgba(255, 255, 255, 0.3)';
    const scrollbarThumbHoverColor = (this.config as any).scrollbarThumbHoverColor || 'rgba(255, 255, 255, 0.5)';
    
    const scrollbarStyles = `
      <style>
        /* Target the scrollable tbody wrapper div */
        .table-container > div::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        .table-container > div::-webkit-scrollbar-track {
          background: ${scrollbarTrackColor};
          border-radius: 4px;
        }
        .table-container > div::-webkit-scrollbar-thumb {
          background: ${scrollbarThumbColor};
          border-radius: 4px;
        }
        .table-container > div::-webkit-scrollbar-thumb:hover {
          background: ${scrollbarThumbHoverColor};
        }
        /* Firefox scrollbar styles */
        .table-container > div {
          scrollbar-width: thin;
          scrollbar-color: ${scrollbarThumbColor} ${scrollbarTrackColor};
        }
      </style>
    `;
    html = scrollbarStyles + html;
    
    return html;
  }

  // Create Vue app with reactive state
  // NOTE: Using watchEffect with generateTableHTML to preserve all custom styling
  // (headerStyle, rowStyle, backgroundColor, stripedBackgroundColor, etc.)
  // The DataTable.vue component uses Naive UI which doesn't support all custom styling options
  private createVueApp(): void {
    if (!this.container || !this.reactiveState) return;

    // Destroy existing app if any
    if (this.vueApp) {
      this.vueApp.unmount();
      this.vueApp = null;
    }

    // Always use Vue component for full reactivity
    // DataTable.vue now supports all custom styling options via CSS variables
    // This ensures both styling and data rendering are fully Vue reactive
    import('./components/DataTable.vue').then(({ default: DataTable }) => {
      if (!this.container || !this.reactiveState) return;

      const tableContainer = document.createElement('div');
      tableContainer.style.width = '100%';
      tableContainer.style.height = '100%';
      this.container.appendChild(tableContainer);

      const reactiveState = this.reactiveState;

          this.vueApp = createApp({
            setup: () => {
              // Return reactive component - Vue will track all changes to reactiveState
              return () => h(
                NConfigProvider,
                {
                  style: {
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: '0'
                  }
                },
                {
                  default: () => h(DataTable, {
                    config: reactiveState.config,
                    data: reactiveState.state.data,
                    onEvent: (event: string, data: any) => {
                      this.handleTableEvent(event, data);
                    }
                  })
                }
              );
            }
          });

      this.vueApp.mount(tableContainer);
    }).catch((error) => {
      console.error('[TablePlugin] Failed to load DataTable component:', error);
      // Fallback to HTML generation method only if component fails to load
      this.createVueAppFallback();
    });
  }

  // Fallback method using watchEffect (kept for backward compatibility)
  private createVueAppFallback(): void {
    if (!this.container || !this.reactiveState) return;

    const tableContainer = document.createElement('div');
    tableContainer.style.width = '100%';
    tableContainer.style.height = '100%';
    this.container.appendChild(tableContainer);

    const pluginInstance = this;
    const reactiveState = this.reactiveState;

    this.vueApp = createApp({
      setup: () => {
        watchEffect(() => {
          const state = reactiveState.state;
          const config = reactiveState.config;
          
          void state.data;
          void state.columns;
          void state.isLoading;
          void config;
          
          const originalState = pluginInstance.state;
          const originalConfig = pluginInstance.config;
          
          pluginInstance.state = state;
          pluginInstance.config = config;
          
          const html = pluginInstance.generateTableHTML();
          
          pluginInstance.state = originalState;
          pluginInstance.config = originalConfig;
          
          if (tableContainer && html) {
            tableContainer.innerHTML = html;
            pluginInstance.attachTableEventListeners(tableContainer);
          }
        });

        return () => h('div', { style: 'width: 100%; height: 100%;' });
      }
    });

    this.vueApp.mount(tableContainer);
  }

  // Handle table events
  private handleTableEvent(_event: string, _data: any): void {
    // Handle table-specific events if needed
  }

  // Attach event listeners
  private attachTableEventListeners(_container: HTMLElement): void {
    // Add basic event handling if needed
  }

  // NOTE: mergeWithDataSourceDefaults is now handled by BasePresentationPlugin.mergeConfig()
  // This method is kept for backward compatibility but delegates to the base class
  // Developers should use this.mergeConfig() instead
  // @ts-ignore - Method kept for backward compatibility
  private mergeWithDataSourceDefaults(_pluginConfig: any): any {
    // Delegate to base class helper
    return this.mergeConfig(_pluginConfig);
  }

}