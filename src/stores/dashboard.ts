import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { DashboardConfig } from '@/types/dashboard';
import { loadDashboard, loadSingleFileDashboard, loadSplitFileDashboard } from '@/utils/dashboard-loader';

export const useDashboardStore = defineStore('dashboard', () => {
  // Current dashboard state
  const currentDashboard = ref<DashboardConfig | null>(null);
  
  // Dashboard loading state
  const isLoading = ref(false);
  const error = ref<Error | null>(null);
  
  // Computed properties
  const hasDashboard = computed(() => currentDashboard.value !== null);
  const dashboardTitle = computed(() => currentDashboard.value?.metadata.title || '');
  
  // Actions
  function setDashboard(dashboard: DashboardConfig, skipLocalStorage: boolean = false, isHotReload: boolean = false) {
    // Create a new object reference to ensure Vue reactivity
    const newDashboard = JSON.parse(JSON.stringify(dashboard));
    
    // If this is a hot reload, clean up old data source instances to prevent duplicate polling
    if (isHotReload) {
      // Import dynamically to avoid circular dependencies
      import('@/core/data-sources/DataSourceManager').then(({ dataSourceManager }) => {
        // Get all active instances and clean them up
        const activeInstances = dataSourceManager.getActiveInstances();
        console.log(`[DashboardStore] Hot reload detected, cleaning up ${activeInstances.length} data source instances`);
        
        // Clean up all instances - they will be recreated as needed
        activeInstances.forEach(instanceKey => {
          const [type, id] = instanceKey.split('-');
          dataSourceManager.cleanup({ type, id } as any).catch(err => {
            console.warn(`[DashboardStore] Failed to cleanup data source ${instanceKey}:`, err);
          });
        });
      });
    }
    
    // Use requestAnimationFrame to batch the update and make it smoother
    requestAnimationFrame(() => {
      currentDashboard.value = newDashboard;
      // Save to localStorage for persistence (skip during hot reload to avoid flicker)
      if (!skipLocalStorage) {
        localStorage.setItem('dashboard-config', JSON.stringify(newDashboard));
      }
      console.log('[DashboardStore] Dashboard updated, pages count:', newDashboard.pages?.length);
    });
  }
  
  function clearDashboard() {
    currentDashboard.value = null;
    localStorage.removeItem('dashboard-config');
  }
  
  /**
   * Load dashboard from URL (supports both single-file and split-file modes)
   * 
   * @param url - URL to dashboard file or directory
   * @param mode - 'auto' (detect automatically), 'single' (single file), or 'split' (split files)
   */
  async function loadDashboardFromUrl(url: string, mode: 'auto' | 'single' | 'split' = 'auto') {
    try {
      isLoading.value = true;
      error.value = null;
      
      let data: DashboardConfig;
      
      if (mode === 'single') {
        data = await loadSingleFileDashboard(url);
      } else if (mode === 'split') {
        data = await loadSplitFileDashboard(url);
      } else {
        // Auto-detect mode
        data = await loadDashboard(url);
      }
      
      setDashboard(data);
      return data;
    } catch (err) {
      error.value = err instanceof Error ? err : new Error('Failed to load dashboard');
      throw error.value;
    } finally {
      isLoading.value = false;
    }
  }
  
  // Initialize from localStorage if available
  function initialize() {
    const savedConfig = localStorage.getItem('dashboard-config');
    if (savedConfig) {
      try {
        currentDashboard.value = JSON.parse(savedConfig);
      } catch (err) {
        console.error('Failed to parse saved dashboard config:', err);
        localStorage.removeItem('dashboard-config');
      }
    }
  }
  
  // Initialize the store
  initialize();
  
  return {
    // State
    currentDashboard,
    isLoading,
    error,
    
    // Computed
    hasDashboard,
    dashboardTitle,
    
    // Actions
    setDashboard,
    clearDashboard,
    loadDashboardFromUrl,
  };
});
