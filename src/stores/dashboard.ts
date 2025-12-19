import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { DashboardConfig } from '@/types/dashboard';
import { loadDashboard, loadSingleFileDashboard, loadSplitFileDashboard } from '@/utils/dashboard-loader';
import type { ValidationError } from '@/utils/dashboard-validator';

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

    console.log('[DashboardStore] setDashboard', {
      isHotReload,
      skipLocalStorage,
      title: newDashboard?.metadata?.title,
      pages: Array.isArray(newDashboard?.pages) ? newDashboard.pages.length : 0
    });

    const getAllDashboardDataSources = (dash: any): any[] => {
      const sources: any[] = [];
      if (dash?.sharedDataSources && Array.isArray(dash.sharedDataSources)) {
        sources.push(...dash.sharedDataSources);
      }
      if (dash?.dataSources && typeof dash.dataSources === 'object') {
        sources.push(...Object.values(dash.dataSources));
      }
      return sources.filter(Boolean);
    };

    // On hot reload we must defer re-fetch until AFTER the new dashboard has rendered and
    // plugins have re-registered their data:updated listeners, otherwise the first event can be missed.
    const hotReloadSources = isHotReload ? getAllDashboardDataSources(newDashboard) : [];
    const postRenderSources = getAllDashboardDataSources(newDashboard);
    
    // Store validation warnings
    validationWarnings.value = warnings;
    
    // If this is a hot reload, clean up old data source instances to prevent duplicate polling
    if (isHotReload) {
      // Import dynamically to avoid circular dependencies
      const cleanupPromise = import('@/core/data-sources/DataSourceManager').then(async ({ dataSourceManager }) => {
        // Get all active instances and clean them up
        const activeInstances = dataSourceManager.getActiveInstances();
        console.log(`[DashboardStore] 🔄 Hot reload detected, cleaning up ${activeInstances.length} data source instances`);
        
        if (activeInstances.length === 0) {
          console.log(`[DashboardStore] ✅ No active instances to clean up`);
          return;
        }
        
        // STEP 1: Stop all polling timers FIRST
        // Clean up all instances synchronously - wait for all to complete
        const cleanupPromises = activeInstances.map(instanceKey => {
          const [type, id] = instanceKey.split('-');
          console.log(`[DashboardStore] 🛑 Stopping timers for ${instanceKey}...`);
          return dataSourceManager.cleanup({ type, id } as any).catch(err => {
            console.warn(`[DashboardStore] Failed to cleanup data source ${instanceKey}:`, err);
          });
        });
        
        // Wait for all cleanup operations to complete
        await Promise.all(cleanupPromises);
        console.log(`[DashboardStore] ✅ All data source instances cleaned up (timers stopped)`);
        
        // STEP 2: Wait to ensure all intervals/timeouts are fully cleared from memory
        // This prevents race conditions where new instances might be created before old timers are cleared
        // Use a longer delay to ensure JavaScript event loop has processed all clearInterval/clearTimeout calls
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // STEP 3: Verify cleanup (optional but helpful for debugging)
        const remainingInstances = dataSourceManager.getActiveInstances();
        if (remainingInstances.length > 0) {
          console.warn(`[DashboardStore] ⚠️ Warning: ${remainingInstances.length} instances still active after cleanup:`, remainingInstances);
        } else {
          console.log(`[DashboardStore] ✅ Verified: All instances cleared, ready for restart`);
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
      console.log('[DashboardStore] Dashboard updated, pages count:', newDashboard.pages?.length);

      if (isHotReload && hotReloadSources.length > 0) {
        // Defer to the next macrotask so Vue has a chance to mount components and register listeners.
        setTimeout(() => {
          void (async () => {
            try {
              const [{ dataSourceManager }, { eventBus }] = await Promise.all([
                import('@/core/data-sources/DataSourceManager'),
                import('@/core/event-bus')
              ]);

              console.log(`[DashboardStore] 🔄 Hot reload: reloading ${hotReloadSources.length} data source(s) after dashboard render`);

              const reloadOnce = async () => {
                await Promise.all(
                  hotReloadSources.map(async (cfg: any) => {
                    if (!cfg?.id || !cfg?.type) return;
                    try {
                      await dataSourceManager.getDataSourceInstance(cfg, true);
                      const data = await dataSourceManager.fetchData(cfg);
                      // Explicitly emit one update event so event-driven panels update immediately.
                      // (Polling will continue emitting subsequently.)
                      await eventBus.emitTyped({
                        type: 'data:updated',
                        timestamp: Date.now(),
                        source: 'dashboard-store',
                        pluginId: cfg.id,
                        data
                      } as any);
                    } catch (err) {
                      console.warn(`[DashboardStore] Hot reload fetch failed for ${cfg.type}-${cfg.id}:`, err);
                    }
                  })
                );
              };

              await reloadOnce();
              // One retry a bit later in case some panels registered listeners slowly.
              setTimeout(() => {
                void reloadOnce();
              }, 150);
            } catch (err) {
              console.warn('[DashboardStore] Hot reload post-render data reload failed:', err);
            }
          })();
        }, 80);
      } else if (!isHotReload && postRenderSources.length > 0) {
        // Initial load: also ensure event-driven panels get an initial payload AFTER listeners are registered.
        // Do NOT cleanup; just re-emit by fetching once post-render.
        setTimeout(() => {
          void (async () => {
            try {
              const [{ dataSourceManager }, { eventBus }] = await Promise.all([
                import('@/core/data-sources/DataSourceManager'),
                import('@/core/event-bus')
              ]);

              console.log(`[DashboardStore] ▶️ Initial load: emitting initial data for ${postRenderSources.length} data source(s) after render`);

              await Promise.all(
                postRenderSources.map(async (cfg: any) => {
                  if (!cfg?.id || !cfg?.type) return;
                  try {
                    await dataSourceManager.getDataSourceInstance(cfg, false);
                    const data = await dataSourceManager.fetchData(cfg);
                    await eventBus.emitTyped({
                      type: 'data:updated',
                      timestamp: Date.now(),
                      source: 'dashboard-store-initial',
                      pluginId: cfg.id,
                      data
                    } as any);
                  } catch (err) {
                    console.warn(`[DashboardStore] Initial load fetch failed for ${cfg.type}-${cfg.id}:`, err);
                  }
                })
              );
            } catch (err) {
              console.warn('[DashboardStore] Initial load post-render data emit failed:', err);
            }
          })();
        }, 80);
      }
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

      console.log('[DashboardStore] loadDashboardFromUrl', {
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
      console.log('[DashboardStore] initialize: VITE_DASHBOARD_URL configured, skip localStorage restore', {
        configuredDashboardUrl
      });
      return;
    }

    console.log('[DashboardStore] initialize: VITE_DASHBOARD_URL not configured, trying localStorage restore');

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
