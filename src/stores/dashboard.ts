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
  function setDashboard(dashboard: DashboardConfig) {
    currentDashboard.value = dashboard;
    // Save to localStorage for persistence
    localStorage.setItem('dashboard-config', JSON.stringify(dashboard));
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
