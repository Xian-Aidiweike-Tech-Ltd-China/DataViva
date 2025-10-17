<template>
  <div class="data-table-container">
    <div v-if="loading" class="loading-overlay">
      <div class="loader">Loading...</div>
    </div>
    
    <div class="table-toolbar">
      <div class="search-box">
        <input 
          v-model="searchQuery" 
          type="text" 
          placeholder="Search..."
          class="search-input"
        />
        <button @click="clearSearch" class="clear-button" v-if="searchQuery">
          ×
        </button>
      </div>
      
      <div class="table-actions">
        <button 
          v-if="config.exportable"
          @click="exportToCSV"
          class="action-button"
          title="Export to CSV"
        >
          📥 CSV
        </button>
        <button 
          v-if="config.pageable"
          @click="refreshData"
          class="action-button"
          title="Refresh data"
        >
          🔄
        </button>
      </div>
    </div>
    
    <div class="table-wrapper">
      <table class="data-table">
        <thead>
          <tr>
            <th 
              v-for="column in visibleColumns" 
              :key="column.field"
              :style="getColumnStyle(column)"
              @click="sortBy(column.field)"
              :class="{
                'sortable': column.sortable !== false,
                'sort-asc': sortField === column.field && sortOrder === 'asc',
                'sort-desc': sortField === column.field && sortOrder === 'desc'
              }"
            >
              {{ column.header || column.field }}
              <span v-if="column.sortable !== false" class="sort-icon">
                {{ sortField === column.field ? (sortOrder === 'asc' ? '↑' : '↓') : '↕' }}
              </span>
            </th>
          </tr>
          <tr v-if="config.filterable" class="filter-row">
            <th v-for="column in visibleColumns" :key="`filter-${column.field}`">
              <input 
                v-if="column.filterable !== false"
                v-model="filters[column.field]" 
                :placeholder="`Filter ${column.header || column.field}"
                class="filter-input"
                @input="applyFilters"
              />
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rowIndex) in paginatedData" :key="rowIndex" @click="selectRow(row)">
            <td 
              v-for="column in visibleColumns" 
              :key="`${rowIndex}-${column.field}`"
              :class="{ 
                'selected': isRowSelected(row),
                'clickable': config.rowSelectable
              }"
              @click="config.rowSelectable && selectRow(row)"
            >
              <slot :name="`column-${column.field}`" :row="row" :value="getValue(row, column)">
                {{ formatValue(getValue(row, column), column) }}
              </slot>
            </td>
          </tr>
          <tr v-if="!paginatedData.length">
            <td :colspan="visibleColumns.length" class="no-data">
              {{ loading ? 'Loading data...' : 'No data available' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    
    <div v-if="config.pageable" class="pagination">
      <div class="pagination-info">
        Showing {{ startItem }}-{{ endItem }} of {{ filteredData.length }}
      </div>
      <div class="pagination-controls">
        <button 
          @click="previousPage" 
          :disabled="currentPage === 1"
          class="pagination-button"
        >
          Previous
        </button>
        <span class="page-numbers">
          <button 
            v-for="page in visiblePages" 
            :key="page"
            @click="goToPage(page)"
            :class="['page-button', { active: page === currentPage }]"
          >
            {{ page }}
          </button>
          <span v-if="showEllipsis" class="ellipsis">...</span>
        </span>
        <button 
          @click="nextPage" 
          :disabled="currentPage >= totalPages"
          class="pagination-button"
        >
          Next
        </button>
        <select v-model="pageSize" class="page-size-select">
          <option v-for="size in pageSizeOptions" :key="size" :value="size">
            {{ size }} per page
          </option>
        </select>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { exportToCsv } from '../../utils/export';

export interface TableColumn {
  field: string;
  header?: string;
  width?: string | number;
  sortable?: boolean;
  filterable?: boolean;
  visible?: boolean;
  format?: 'number' | 'date' | 'currency' | 'percentage' | 'custom';
  formatter?: (value: any, row: any) => any;
  align?: 'left' | 'center' | 'right';
  style?: Record<string, string>;
}

const props = defineProps<{
  data: any[];
  columns: TableColumn[];
  config?: {
    pageable?: boolean;
    pageSize?: number;
    pageSizeOptions?: number[];
    sortField?: string;
    sortOrder?: 'asc' | 'desc';
    filterable?: boolean;
    exportable?: boolean;
    selectable?: boolean;
    rowSelectable?: boolean;
    multiSelect?: boolean;
    loading?: boolean;
    height?: string | number;
    rowStyle?: (row: any) => Record<string, string>;
    rowClass?: (row: any) => string | string[] | Record<string, boolean>;
  };
  dataBinding?: {
    sourceId: string;
    onRowClick?: (row: any) => void;
    onRowSelect?: (row: any, selected: boolean) => void;
    onSort?: (field: string, order: 'asc' | 'desc') => void;
    onFilter?: (filters: Record<string, any>) => void;
  };
}>();

const emit = defineEmits([
  'row-click',
  'row-select',
  'sort',
  'filter',
  'page-change',
  'update:selected-rows'
]);

// State
const searchQuery = ref('');
const filters = ref<Record<string, string>>({});
const sortField = ref(props.config?.sortField || '');
const sortOrder = ref<'asc' | 'desc'>(props.config?.sortOrder || 'asc');
const currentPage = ref(1);
const pageSize = ref(props.config?.pageSize || 10);
const selectedRows = ref<Set<any>>(new Set());

// Computed
const visibleColumns = computed(() => {
  return props.columns.filter(col => col.visible !== false);
});

const filteredData = computed(() => {
  let result = [...props.data];
  
  // Apply search
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    result = result.filter(row => 
      Object.values(row).some(
        val => String(val || '').toLowerCase().includes(query)
      )
    );
  }
  
  // Apply column filters
  Object.entries(filters.value).forEach(([field, value]) => {
    if (value) {
      const filterValue = value.toLowerCase();
      result = result.filter(row => 
        String(row[field] || '').toLowerCase().includes(filterValue)
      );
    }
  });
  
  // Apply sorting
  if (sortField.value) {
    result.sort((a, b) => {
      const aValue = getValue(a, { field: sortField.value });
      const bValue = getValue(b, { field: sortField.value });
      
      if (aValue === bValue) return 0;
      const order = sortOrder.value === 'asc' ? 1 : -1;
      
      return aValue > bValue ? order : -order;
    });
  }
  
  return result;
});

const totalPages = computed(() => {
  return Math.ceil(filteredData.value.length / pageSize.value);
});

const paginatedData = computed(() => {
  if (!props.config?.pageable) return filteredData.value;
  
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return filteredData.value.slice(start, end);
});

const startItem = computed(() => {
  return props.config?.pageable 
    ? (currentPage.value - 1) * pageSize.value + 1 
    : 1;
});

const endItem = computed(() => {
  if (!props.config?.pageable) return filteredData.value.length;
  return Math.min(currentPage.value * pageSize.value, filteredData.value.length);
});

const visiblePages = computed(() => {
  const pages: (number | string)[] = [];
  const maxVisiblePages = 5;
  
  if (totalPages.value <= maxVisiblePages) {
    // Show all pages if less than max visible
    for (let i = 1; i <= totalPages.value; i++) {
      pages.push(i);
    }
  } else {
    // Always show first page
    pages.push(1);
    
    // Calculate start and end of the middle section
    let start = Math.max(2, currentPage.value - 1);
    let end = Math.min(totalPages.value - 1, currentPage.value + 1);
    
    // Adjust if we're near the start or end
    if (currentPage.value <= 3) {
      end = 3;
    } else if (currentPage.value >= totalPages.value - 2) {
      start = totalPages.value - 2;
    }
    
    // Add ellipsis if needed
    if (start > 2) {
      pages.push('...');
    }
    
    // Add middle pages
    for (let i = start; i <= end; i++) {
      if (i > 1 && i < totalPages.value) {
        pages.push(i);
      }
    }
    
    // Add ellipsis if needed
    if (end < totalPages.value - 1) {
      pages.push('...');
    }
    
    // Always show last page
    if (totalPages.value > 1) {
      pages.push(totalPages.value);
    }
  }
  
  return pages;
});

const showEllipsis = computed(() => {
  return totalPages.value > 5;
});

const pageSizeOptions = computed(() => {
  return props.config?.pageSizeOptions || [5, 10, 20, 50, 100];
});

// Methods
const getValue = (row: any, column: TableColumn) => {
  const value = column.field.split('.').reduce((obj, key) => 
    (obj && obj[key] !== undefined) ? obj[key] : '', row
  );
  
  if (column.formatter) {
    return column.formatter(value, row);
  }
  
  return value;
};

const formatValue = (value: any, column: TableColumn) => {
  if (value === null || value === undefined) return '';
  
  switch (column.format) {
    case 'number':
      return new Intl.NumberFormat().format(Number(value));
    case 'date':
      return new Date(value).toLocaleDateString();
    case 'currency':
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
      }).format(Number(value));
    case 'percentage':
      return `${(Number(value) * 100).toFixed(2)}%`;
    default:
      return String(value);
  }
};

const sortBy = (field: string) => {
  if (sortField.value === field) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc';
  } else {
    sortField.value = field;
    sortOrder.value = 'asc';
  }
  
  if (props.dataBinding?.onSort) {
    props.dataBinding.onSort(field, sortOrder.value);
  }
  
  emit('sort', { field, order: sortOrder.value });
};

const applyFilters = () => {
  currentPage.value = 1; // Reset to first page when filters change
  
  if (props.dataBinding?.onFilter) {
    props.dataBinding.onFilter(filters.value);
  }
  
  emit('filter', filters.value);
};

const clearSearch = () => {
  searchQuery.value = '';
  filters.value = {};
  currentPage.value = 1;
};

const refreshData = () => {
  // This would trigger a data refresh in the parent component
  emit('refresh');
};

const selectRow = (row: any) => {
  if (!props.config?.selectable && !props.config?.rowSelectable) return;
  
  if (props.config?.multiSelect) {
    if (selectedRows.value.has(row)) {
      selectedRows.value.delete(row);
    } else {
      selectedRows.value.add(row);
    }
  } else {
    selectedRows.value = new Set([row]);
  }
  
  if (props.dataBinding?.onRowSelect) {
    props.dataBinding.onRowSelect(row, selectedRows.value.has(row));
  }
  
  emit('row-select', row, selectedRows.value.has(row));
  emit('update:selected-rows', Array.from(selectedRows.value));
};

const isRowSelected = (row: any) => {
  return Array.from(selectedRows.value).some(selectedRow => 
    JSON.stringify(selectedRow) === JSON.stringify(row)
  );
};

const getColumnStyle = (column: TableColumn) => {
  return {
    width: column.width ? (typeof column.width === 'number' ? `${column.width}px` : column.width) : 'auto',
    textAlign: column.align || 'left',
    ...column.style
  };
};

// Pagination methods
const goToPage = (page: number | string) => {
  if (page === '...' || typeof page !== 'number') return;
  
  currentPage.value = page;
  emit('page-change', { page, pageSize: pageSize.value });
};

const nextPage = () => {
  if (currentPage.value < totalPages.value) {
    currentPage.value++;
    emit('page-change', { page: currentPage.value, pageSize: pageSize.value });
  }
};

const previousPage = () => {
  if (currentPage.value > 1) {
    currentPage.value--;
    emit('page-change', { page: currentPage.value, pageSize: pageSize.value });
  }
};

const exportToCSV = () => {
  const headers = visibleColumns.value.map(col => ({
    label: col.header || col.field,
    key: col.field
  }));
  
  const data = filteredData.value.map(row => {
    const result: Record<string, any> = {};
    headers.forEach(header => {
      result[header.key] = getValue(row, { field: header.key });
    });
    return result;
  });
  
  exportToCsv({
    filename: 'export.csv',
    headers,
    data
  });
};

// Watchers
watch(() => props.config?.sortField, (newVal) => {
  if (newVal) sortField.value = newVal;
});

watch(() => props.config?.sortOrder, (newVal) => {
  if (newVal) sortOrder.value = newVal as 'asc' | 'desc';
});

watch(() => props.config?.pageSize, (newVal) => {
  if (newVal) pageSize.value = newVal;
});

watch(pageSize, () => {
  currentPage.value = 1; // Reset to first page when page size changes
  emit('page-change', { page: currentPage.value, pageSize: pageSize.value });
});

// Lifecycle
onMounted(() => {
  // Initialize any required setup
});

// Expose methods to parent component
defineExpose({
  refresh: refreshData,
  exportToCSV,
  clearSelection: () => { selectedRows.value.clear(); },
  getSelectedRows: () => Array.from(selectedRows.value)
});
</script>

<style scoped>
.data-table-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  position: relative;
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10;
}

.loader {
  padding: 1rem 2rem;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  border-radius: 4px;
}

.table-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
}

.search-input {
  padding: 0.5rem 2rem 0.5rem 0.75rem;
  border: 1px solid #e2e8f0;
  border-radius: 4px;
  font-size: 0.875rem;
  width: 250px;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.search-input:focus {
  outline: none;
  border-color: #4299e1;
  box-shadow: 0 0 0 1px #4299e1;
}

.clear-button {
  position: absolute;
  right: 0.5rem;
  background: none;
  border: none;
  color: #a0aec0;
  cursor: pointer;
  font-size: 1.25rem;
  line-height: 1;
  padding: 0.25rem;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.clear-button:hover {
  color: #4a5568;
}

.table-actions {
  display: flex;
  gap: 0.5rem;
}

.action-button {
  padding: 0.4rem 0.75rem;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.875rem;
  display: flex;
  align-items: center;
  gap: 0.25rem;
  transition: all 0.2s;
}

.action-button:hover {
  background: #f7fafc;
  border-color: #cbd5e0;
}

.table-wrapper {
  flex: 1;
  overflow: auto;
  position: relative;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
  table-layout: fixed;
}

.data-table th,
.data-table td {
  padding: 0.75rem 1rem;
  text-align: left;
  border-bottom: 1px solid #e2e8f0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.data-table th {
  background: #f7fafc;
  font-weight: 600;
  color: #4a5568;
  position: sticky;
  top: 0;
  z-index: 1;
  border-top: 1px solid #e2e8f0;
}

.data-table th.sortable {
  cursor: pointer;
  user-select: none;
}

.data-table th.sortable:hover {
  background: #edf2f7;
}

.sort-icon {
  margin-left: 0.25rem;
  font-size: 0.75em;
  opacity: 0.7;
}

.data-table tbody tr:hover {
  background-color: #f8fafc;
}

.data-table tbody tr.selected {
  background-color: #ebf8ff;
}

.data-table tbody tr.clickable {
  cursor: pointer;
}

.filter-row th {
  padding: 0.25rem 0.5rem;
  background: #f1f5f9;
}

.filter-input {
  width: 100%;
  padding: 0.25rem 0.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 3px;
  font-size: 0.8125rem;
}

.filter-input:focus {
  outline: none;
  border-color: #a0aec0;
}

.no-data {
  text-align: center;
  color: #a0aec0;
  padding: 2rem;
}

.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
}

.pagination-info {
  color: #718096;
  font-size: 0.875rem;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.pagination-button {
  padding: 0.4rem 0.75rem;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.875rem;
  transition: all 0.2s;
}

.pagination-button:hover:not(:disabled) {
  background: #f7fafc;
  border-color: #cbd5e0;
}

.pagination-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-numbers {
  display: flex;
  gap: 0.25rem;
}

.page-button {
  min-width: 2rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.875rem;
  transition: all 0.2s;
}

.page-button:hover:not(.active) {
  background: #f7fafc;
  border-color: #cbd5e0;
}

.page-button.active {
  background: #4299e1;
  border-color: #3182ce;
  color: white;
  font-weight: 500;
}

.page-button.ellipsis {
  border: none;
  background: none;
  cursor: default;
  min-width: auto;
  padding: 0 0.5rem;
}

.page-size-select {
  padding: 0.4rem 0.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 4px;
  font-size: 0.875rem;
  background: white;
  margin-left: 0.5rem;
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .table-toolbar {
    flex-direction: column;
    gap: 0.75rem;
    align-items: stretch;
  }
  
  .search-box {
    width: 100%;
  }
  
  .search-input {
    width: 100%;
  }
  
  .pagination {
    flex-direction: column;
    gap: 0.75rem;
  }
  
  .pagination-controls {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
