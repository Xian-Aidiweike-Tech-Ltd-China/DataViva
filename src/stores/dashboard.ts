import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { DashboardConfig } from '@/types/dashboard';
import { loadDashboard, loadSingleFileDashboard, loadSplitFileDashboard } from '@/utils/dashboard-loader';
import type { ValidationError } from '@/utils/dashboard-validator';

const DEBUG_DASHBOARD = import.meta.env.VITE_DEBUG_DASHBOARD === 'true';

function debugLog(...args: any[]) {
  if (DEBUG_DASHBOARD) {
    console.log(...args);
  }
}

export const useDashboardStore = defineStore('dashboard', () => {
  // Current dashboard state
  const currentDashboard = ref<DashboardConfig | null>(null);
  
  // Dashboard loading state
  const isLoading = ref(false);
  const error = ref<Error | null>(null);
  const validationWarnings = ref<ValidationError[]>([]);
  
  // Computed properties
  const hasDashboard = computed(() => currentDashboard.value !== null);
  const dashboardTitle = computed(() => currentDashboard.value?.metadata.title || '');
  
  // Actions
  async function setDashboard(dashboard: DashboardConfig, skipLocalStorage: boolean = false, isHotReload: boolean = false, warnings: ValidationError[] = []) {
    // Create a new object reference to ensure Vue reactivity
    const newDashboard = JSON.parse(JSON.stringify(dashboard));

    debugLog('[DashboardStore] setDashboard', {
      isHotReload,
      skipLocalStorage,
      title: newDashboard?.metadata?.title,
      pages: Array.isArray(newDashboard?.pages) ? newDashboard.pages.length : 0
    });
    
    // Store validation warnings
    validationWarnings.value = warnings;
    
    // If this is a hot reload, clean up old data source instances to prevent duplicate polling
    if (isHotReload) {
      // Import dynamically to avoid circular dependencies
      const cleanupPromise = import('@/core/data-sources/DataSourceManager').then(async ({ dataSourceManager }) => {
        // Get all active instances and clean them up
        const activeInstances = dataSourceManager.getActiveInstances();
        debugLog(`[DashboardStore] Hot reload detected, cleaning up ${activeInstances.length} data source instances`);
        
        if (activeInstances.length === 0) {
          debugLog(`[DashboardStore] No active instances to clean up`);
          return;
        }
        
        // STEP 1: Stop all polling timers FIRST
        // Clean up all instances synchronously - wait for all to complete
        const cleanupPromises = activeInstances.map(instanceKey => {
          const [type, id] = instanceKey.split('-');
          debugLog(`[DashboardStore] Stopping timers for ${instanceKey}...`);
          return dataSourceManager.cleanup({ type, id } as any).catch(err => {
            console.warn(`[DashboardStore] Failed to cleanup data source ${instanceKey}:`, err);
          });
        });
        
        // Wait for all cleanup operations to complete
        await Promise.all(cleanupPromises);
        debugLog(`[DashboardStore] ✅ All data source instances cleaned up (timers stopped)`);
        
        // STEP 2: Wait to ensure all intervals/timeouts are fully cleared from memory
        // This prevents race conditions where new instances might be created before old timers are cleared
        // Use a longer delay to ensure JavaScript event loop has processed all clearInterval/clearTimeout calls
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // STEP 3: Verify cleanup (optional but helpful for debugging)
        const remainingInstances = dataSourceManager.getActiveInstances();
        if (remainingInstances.length > 0) {
          console.warn(`[DashboardStore] ⚠️ Warning: ${remainingInstances.length} instances still active after cleanup:`, remainingInstances);
        } else {
          debugLog(`[DashboardStore] ✅ Verified: All instances cleared, ready for restart`);
        }
      });
      
      // Wait for cleanup to complete before updating dashboard
      // This ensures old polling timers are stopped before new instances are created
      await cleanupPromise;
    }
    
    // Use requestAnimationFrame to batch the update and make it smoother
    // Only update after cleanup is complete (if hot reload) to prevent race conditions
    requestAnimationFrame(() => {
      currentDashboard.value = newDashboard;
      // Save to localStorage for persistence (skip during hot reload to avoid flicker)
      if (!skipLocalStorage) {
        localStorage.setItem('dashboard-config', JSON.stringify(newDashboard));
      }
      debugLog('[DashboardStore] Dashboard updated, pages count:', newDashboard.pages?.length);
    });
  }
  
  function clearDashboard() {
    currentDashboard.value = null;
    validationWarnings.value = [];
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

      debugLog('[DashboardStore] loadDashboardFromUrl', {
        url,
        mode,
        stack: new Error().stack?.split('\n').slice(0, 4).join('\n')
      });
      
      let data: DashboardConfig;
      
      if (mode === 'single') {
        data = await loadSingleFileDashboard(url);
      } else if (mode === 'split') {
        data = await loadSplitFileDashboard(url);
      } else {
        // Auto-detect mode
        data = await loadDashboard(url);
      }
      
      // Extract validation warnings from dashboard object
      const warnings = (data as any).__validationWarnings || [];
      // Remove warnings from dashboard object (they're stored in store now)
      delete (data as any).__validationWarnings;
      
      setDashboard(data, false, false, warnings);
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
    const configuredDashboardUrl = import.meta.env.VITE_DASHBOARD_URL;
    if (configuredDashboardUrl) {
      debugLog('[DashboardStore] initialize: VITE_DASHBOARD_URL configured, skip localStorage restore', {
        configuredDashboardUrl
      });
      return;
    }

    debugLog('[DashboardStore] initialize: VITE_DASHBOARD_URL not configured, trying localStorage restore');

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
    validationWarnings,
    
    // Computed
    hasDashboard,
    dashboardTitle,
    
    // Actions
    setDashboard,
    clearDashboard,
    loadDashboardFromUrl,
  };
});
