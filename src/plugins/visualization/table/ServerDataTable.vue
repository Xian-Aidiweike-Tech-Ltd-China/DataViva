<template>
  <DataTable
    :data="tableData"
    :columns="columns"
    :loading="loading"
    :total-items="totalItems"
    :current-page="currentPage"
    :page-size="pageSize"
    :total-pages="totalPages"
    :sort-field="sortField"
    :sort-order="sortOrder"
    :selectable="config.selectable"
    :multi-select="config.multiSelect"
    :row-selectable="config.rowSelectable"
    :show-pagination="config.pageable !== false"
    :show-search="config.searchable !== false"
    :show-column-selector="config.showColumnSelector !== false"
    :row-style="config.rowStyle"
    :row-class="config.rowClass"
    :empty-text="emptyText"
    :error="error"
    @sort="handleSort"
    @page-change="handlePageChange"
    @page-size-change="handlePageSizeChange"
    @row-click="handleRowClick"
    @row-select="handleRowSelect"
    @search="handleSearch"
    @filter-change="handleFilterChange"
    @refresh="loadData"
  >
    <!-- Pass through slots -->
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps" />
    </template>
  </DataTable>
</template>

<script setup lang="ts">
import { ref, watch, computed, onMounted } from 'vue';
import DataTable from './DataTable.vue';
import { useServerTable } from '@/composables/useServerTable';
import type { PropType } from 'vue';
import type { TableColumn, TableConfig } from './types';
import type { PluginInstanceConfig } from '@/types/dashboard';

const props = defineProps({
  config: {
    type: Object as PropType<TableConfig>,
    required: true,
  },
  columns: {
    type: Array as PropType<TableColumn[]>,
    required: true,
  },
  sourceId: {
    type: String,
    default: '',
  },
  initialData: {
    type: Array as PropType<any[]>,
    default: () => [],
  },
  emptyText: {
    type: String,
    default: 'No data available',
  },
});

const emit = defineEmits([
  'update:modelValue',
  'sort',
  'page-change',
  'row-click',
  'row-select',
  'selection-change',
  'error',
  'loaded',
]);

// Initialize server table
const {
  loading,
  error,
  data: tableData,
  totalItems,
  totalPages,
  currentPage,
  pageSize,
  sortField,
  sortOrder,
  selectedRows,
  load: loadData,
  refresh,
  goToPage,
  nextPage,
  previousPage,
  setPageSize,
  sort,
  applyFilters,
  clearFilters,
  selectRow,
  selectAll,
  clearSelection,
} = useServerTable({
  sourceId: props.sourceId,
  initialPage: props.config.initialPage,
  pageSize: props.config.pageSize,
  sortField: props.config.sortField,
  sortOrder: props.config.sortOrder,
  filters: props.config.filters,
  autoLoad: props.config.autoLoad !== false,
});

// Handle sort
const handleSort = (params: { field: string; order: 'asc' | 'desc' }) => {
  sort(params.field);
  emit('sort', params);
};

// Handle pagination
const handlePageChange = (page: number) => {
  goToPage(page);
  emit('page-change', { page, pageSize: pageSize.value });
};

const handlePageSizeChange = (size: number) => {
  setPageSize(size);
  emit('page-change', { page: currentPage.value, pageSize: size });};

// Handle row interactions
const handleRowClick = (row: any, event: Event) => {
  emit('row-click', { row, event });
};

const handleRowSelect = (row: any, selected: boolean) => {
  selectRow(row);
  emit('row-select', { row, selected });
  emit('selection-change', Array.from(selectedRows.value));
};

// Handle search and filters
const handleSearch = (query: string) => {
  applyFilters({ q: query });
};

const handleFilterChange = (filters: Record<string, any>) => {
  applyFilters(filters);
};

// Watch for changes to sourceId
watch(() => props.sourceId, (newVal) => {
  if (newVal) {
    loadData();
  }
});

// Watch for changes to config
watch(() => props.config, (newConfig) => {
  if (newConfig.filters && JSON.stringify(newConfig.filters) !== JSON.stringify(filters)) {
    applyFilters(newConfig.filters);
  }
}, { deep: true });

// Load initial data if provided
if (props.initialData.length > 0) {
  tableData.value = [...props.initialData];
}

// Load data on mount
onMounted(() => {
  if (props.sourceId) {
    loadData().then(() => {
      emit('loaded', {
        data: tableData.value,
        total: totalItems.value,
        page: currentPage.value,
        pageSize: pageSize.value,
      });
    }).catch((err) => {
      emit('error', err);
    });
  }
});

// Expose methods
defineExpose({
  refresh,
  loadData,
  goToPage,
  nextPage,
  previousPage,
  setPageSize,
  sort,
  applyFilters,
  clearFilters,
  selectRow,
  selectAll,
  clearSelection,
  getSelectedRows: () => Array.from(selectedRows.value),
});
</script>
