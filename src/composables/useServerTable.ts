import { ref, computed, watch } from 'vue';
import { pluginRegistry } from '@/core/plugin-system/registry';
import type { PluginInstanceConfig } from '@/types/dashboard';
import type { IPlugin } from '@/types/plugin';

interface PluginResponse {
  data: any[];
  meta?: {
    totalItems?: number;
    total?: number;
    [key: string]: any;
  };
  [key: string]: any;
}

interface ServerTableOptions {
  sourceId?: string;  // Made optional since we can use pluginId + endpoint
  pluginId?: string;
  endpoint?: string;
  initialPage?: number;
  pageSize?: number;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
  filters?: Record<string, any>;
  transformations?: any[];  // Simplified for now
  autoLoad?: boolean;
}

interface PluginResponse {
  data: any[];
  meta?: {
    totalItems?: number;
    total?: number;
    [key: string]: any;
  };
  [key: string]: any;
}

const DEFAULT_PLUGIN_ID = 'http-api-plugin';

export function useServerTable(options: ServerTableOptions) {
  // State
  const loading = ref(false);
  const error = ref<Error | null>(null);
  const data = ref<any[]>([]);
  const totalItems = ref(0);
  const totalPages = ref(0);
  const currentPage = ref(options.initialPage || 1);
  const pageSize = ref(options.pageSize || 10);
  const sortField = ref(options.sortField || '');
  const sortOrder = ref<'asc' | 'desc'>(options.sortOrder || 'asc');
  const filters = ref<Record<string, any>>(options.filters || {});
  const selectedRows = ref<Set<any>>(new Set());
  
  // Computed
  const hasData = computed(() => data.value.length > 0);
  const isEmpty = computed(() => !loading.value && data.value.length === 0);
  const isFirstPage = computed(() => currentPage.value === 1);
  const isLastPage = computed(() => currentPage.value >= totalPages.value);
  const fromItem = computed(() => (currentPage.value - 1) * pageSize.value + 1);
  const toItem = computed(() => 
    Math.min(currentPage.value * pageSize.value, totalItems.value)
  );

  // Methods
  async function fetchData() {
    if (!options.sourceId && !options.endpoint) {
      throw new Error('Either sourceId or endpoint must be provided');
    }

    loading.value = true;
    error.value = null;

    try {
      const pluginId = options.pluginId || DEFAULT_PLUGIN_ID;
      const plugin = pluginRegistry.getPlugin(pluginId);
      
      if (!plugin) {
        throw new Error(`Plugin ${pluginId} not found`);
      }

      // Build query parameters
      const query: Record<string, any> = {
        page: currentPage.value,
        pageSize: pageSize.value,
      };

      if (sortField.value) {
        query.sort = sortField.value;
        query.order = sortOrder.value;
      }

      if (options.filters) {
        Object.assign(query, options.filters);
      }

      // Determine the endpoint to use
      const endpoint = options.endpoint || options.sourceId!;
      
      // Execute the plugin with the query
      const response = await plugin.execute({
        endpoint,
        ...query
      }) as PluginResponse;

      // Handle the response
      const responseData = response?.data || [];
      const meta = response?.meta || {};

      // Apply transformations if any (simplified for now)
      const transformedData = options.transformations && typeof plugin.transform === 'function'
        ? plugin.transform(responseData, options.transformations)
        : responseData;

      // Update state
      data.value = transformedData;
      totalItems.value = meta.totalItems || meta.total || transformedData.length;
      totalPages.value = Math.ceil(totalItems.value / pageSize.value);
      
      return response;
    } catch (err) {
      const errorMsg = err instanceof Error ? err : new Error('Failed to fetch data');
      error.value = errorMsg;
      console.error('Error fetching table data:', errorMsg);
      throw errorMsg;
    } finally {
      loading.value = false;
    }
  }

  const refresh = (): Promise<void> => fetchData();

  const goToPage = (page: number): void => {
    if (page >= 1 && page <= totalPages.value) {
      currentPage.value = page;
    }
  };

  const nextPage = (): void => {
    if (currentPage.value < totalPages.value) {
      currentPage.value++;
    }
  };

  const prevPage = (): void => {
    if (currentPage.value > 1) {
      currentPage.value--;
    }
  };

  const goToFirstPage = (): void => {
    currentPage.value = 1;
  };

  const goToLastPage = (): void => {
    currentPage.value = totalPages.value;
  };

  const updateSort = (field: string): void => {
    if (sortField.value === field) {
      sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc';
    } else {
      sortField.value = field;
      sortOrder.value = 'asc';
    }
    currentPage.value = 1;
  };

  const updateFilters = (newFilters: Record<string, any>): void => {
    currentPage.value = 1;
    if (options.filters) {
      Object.assign(options.filters, newFilters);
    } else {
      options.filters = { ...newFilters };
    }
  };

  const updatePageSize = (size: number): void => {
    pageSize.value = size;
    currentPage.value = 1;
  };

  const selectRow = (row: any, selected: boolean): void => {
    if (selected) {
      selectedRows.value.add(row);
    } else {
      selectedRows.value.delete(row);
    }
  };

  const toggleSelectAll = (): void => {
    if (selectedRows.value.size === data.value.length) {
      selectedRows.value.clear();
    } else {
      selectedRows.value = new Set([...data.value]);
    }
  };

  const clearSelection = (): void => {
    selectedRows.value.clear();
  };

  // Watch for changes and reload data
  watch(
    [() => currentPage.value, () => pageSize.value, () => sortField.value, () => sortOrder.value],
    () => {
      if (options.autoLoad !== false) {
        fetchData();
      }
    },
    { immediate: options.autoLoad !== false }
  );

  // Initial load
  if (options.autoLoad !== false) {
    fetchData();
  }

  return {
    // State
    loading,
    error,
    data,
    totalItems,
    totalPages,
    currentPage,
    pageSize,
    sortField,
    sortOrder,
    selectedRows: computed(() => Array.from(selectedRows.value)),
    hasData,
    isEmpty,
    isFirstPage,
    isLastPage,
    fromItem,
    toItem,

    // Methods
    fetchData,
    refresh,
    goToPage,
    nextPage,
    prevPage,
    firstPage: goToFirstPage,
    lastPage: goToLastPage,
    updateSort,
    updateFilters,
    updatePageSize,
    selectRow,
    toggleSelectAll,
    clearSelection,
  };
}

// Helper function to create a server table from a plugin instance
export function createServerTableFromPlugin(plugin: PluginInstanceConfig) {
  return useServerTable({
    pluginId: plugin.type,
    endpoint: plugin.config?.endpoint,
    ...plugin.config,
    sortField: plugin.config?.sortField,
    sortOrder: plugin.config?.sortOrder,
    filters: plugin.config?.filters,
    transformations: plugin.config?.transformations,
    autoLoad: true,
  });
}
