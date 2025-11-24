/**
 * Dashboard Hot Reload Utility
 * 
 * Monitors dashboard JSON files for changes and automatically reloads them.
 * Supports both single-file and split-file modes.
 */

import type { DashboardConfig } from '@/types/dashboard';
import { loadDashboard } from './dashboard-loader';

export interface DashboardHotReloadConfig {
  enabled: boolean;
  interval?: number; // Polling interval in milliseconds (default: 2000)
  debounceMs?: number; // Debounce time before reloading (default: 500)
  useETag?: boolean; // Use ETag headers for change detection (default: true)
}

interface FileWatchInfo {
  url: string;
  lastETag: string | null;
  lastModified: number | null;
  lastContentHash: string | null;
  checkCount: number;
}

export class DashboardHotReloader {
  private config: DashboardHotReloadConfig;
  private watchInterval: number | null = null;
  private reloadTimeout: number | null = null;
  private watchedFiles: Map<string, FileWatchInfo> = new Map();
  private isReloading: boolean = false;
  private onReloadCallback: ((dashboard: DashboardConfig) => void) | null = null;
  private lastReloadTime: number = 0;
  private minReloadInterval: number = 2000; // Minimum 2 seconds between reloads
  private checkCount: number = 0; // Track number of checks for debugging

  constructor(config: DashboardHotReloadConfig) {
    this.config = {
      enabled: config.enabled,
      interval: config.interval || 2000,
      debounceMs: config.debounceMs || 500,
      useETag: config.useETag !== false,
    };
  }

  /**
   * Start watching dashboard files for changes
   */
  startWatching(
    dashboardUrl: string,
    mode: 'auto' | 'single' | 'split',
    onReload: (dashboard: DashboardConfig) => void
  ): void {
    if (!this.config.enabled) {
      console.log('[DashboardHotReload] Hot reload is disabled');
      return;
    }

    this.onReloadCallback = onReload;
    this.stopWatching(); // Stop any existing watcher

    console.log(`[DashboardHotReload] Initializing hot reload for: ${dashboardUrl} (mode: ${mode})`);
    console.log(`[DashboardHotReload] Polling interval: ${this.config.interval}ms, Debounce: ${this.config.debounceMs}ms`);

    // Initialize watch info for the main dashboard URL
    this.initializeWatchInfo(dashboardUrl, mode).then(() => {
      if (this.watchedFiles.size === 0) {
        console.error('[DashboardHotReload] ❌ No files to watch! Check manifest and file paths.');
        return;
      }

      // Start polling after initialization
      this.watchInterval = window.setInterval(() => {
        this.checkForChanges(dashboardUrl, mode).catch(error => {
          console.error('[DashboardHotReload] Error in checkForChanges:', error);
        });
      }, this.config.interval);

      console.log(`[DashboardHotReload] ✅ Started watching dashboard: ${dashboardUrl} (mode: ${mode})`);
      console.log(`[DashboardHotReload] 📁 Currently watching ${this.watchedFiles.size} file(s):`);
      this.watchedFiles.forEach((info, url) => {
        console.log(`  - ${url} (hash: ${info.lastContentHash?.substring(0, 8) || 'none'}, ETag: ${info.lastETag || 'none'})`);
      });
      console.log(`[DashboardHotReload] ⏱️  Polling every ${this.config.interval}ms`);
    }).catch((error) => {
      console.error('[DashboardHotReload] ❌ Failed to initialize watch info:', error);
    });
  }

  /**
   * Stop watching for changes
   */
  stopWatching(): void {
    if (this.watchInterval !== null) {
      clearInterval(this.watchInterval);
      this.watchInterval = null;
    }

    if (this.reloadTimeout !== null) {
      clearTimeout(this.reloadTimeout);
      this.reloadTimeout = null;
    }

    this.watchedFiles.clear();
    console.log('[DashboardHotReload] Stopped watching dashboard files');
  }

  /**
   * Initialize watch information for files
   */
  private async initializeWatchInfo(
    dashboardUrl: string,
    mode: 'auto' | 'single' | 'split'
  ): Promise<void> {
    try {
      if (mode === 'split' || dashboardUrl.endsWith('/') || dashboardUrl.includes('manifest.json')) {
        // For split files, we need to watch the manifest and all referenced files
        await this.initializeSplitFileWatch(dashboardUrl);
      } else {
        // For single file, just watch the main file
        await this.initializeSingleFileWatch(dashboardUrl);
      }
    } catch (error) {
      console.warn('[DashboardHotReload] Failed to initialize watch info:', error);
    }
  }

  /**
   * Initialize watch info for single file mode
   */
  private async initializeSingleFileWatch(url: string): Promise<void> {
    const info = await this.fetchFileInfo(url);
    this.watchedFiles.set(url, info);
  }

  /**
   * Initialize watch info for split file mode
   */
  private async initializeSplitFileWatch(manifestUrl: string): Promise<void> {
    // Resolve manifest URL
    const resolvedManifestUrl = manifestUrl.endsWith('/')
      ? manifestUrl + 'manifest.json'
      : manifestUrl.endsWith('manifest.json')
      ? manifestUrl
      : manifestUrl + '/manifest.json';

    // Load manifest to get all file references
    try {
      const manifestResponse = await fetch(resolvedManifestUrl);
      const manifest = await manifestResponse.json();

      if (manifest.mode === 'split' && manifest.files) {
        const baseUrl = resolvedManifestUrl.substring(0, resolvedManifestUrl.lastIndexOf('/') + 1);

        // Watch manifest file
        const manifestInfo = await this.fetchFileInfo(resolvedManifestUrl);
        this.watchedFiles.set(resolvedManifestUrl, manifestInfo);

        // Watch all referenced files
        const filesToWatch: string[] = [];

        if (manifest.files.metadata) {
          filesToWatch.push(this.resolvePath(manifest.files.metadata, baseUrl));
        }
        if (manifest.files.dataSources) {
          const dsFiles = Array.isArray(manifest.files.dataSources)
            ? manifest.files.dataSources
            : [manifest.files.dataSources];
          filesToWatch.push(...dsFiles.map((f: string) => this.resolvePath(f, baseUrl)));
        }
        if (manifest.files.theme) {
          const themeFiles = Array.isArray(manifest.files.theme)
            ? manifest.files.theme
            : [manifest.files.theme];
          filesToWatch.push(...themeFiles.map((f: string) => this.resolvePath(f, baseUrl)));
        }
        if (manifest.files.navigation) {
          filesToWatch.push(this.resolvePath(manifest.files.navigation, baseUrl));
        }
        if (manifest.files.pages) {
          const pageFiles = Array.isArray(manifest.files.pages)
            ? manifest.files.pages
            : [manifest.files.pages];
          filesToWatch.push(...pageFiles.map((f: string) => this.resolvePath(f, baseUrl)));
        }
        if (manifest.files.globalBackground) {
          filesToWatch.push(this.resolvePath(manifest.files.globalBackground, baseUrl));
        }
        if (manifest.files.header) {
          filesToWatch.push(this.resolvePath(manifest.files.header, baseUrl));
        }
        if (manifest.files.layout) {
          filesToWatch.push(this.resolvePath(manifest.files.layout, baseUrl));
        }
        if (manifest.files.errorHandling) {
          filesToWatch.push(this.resolvePath(manifest.files.errorHandling, baseUrl));
        }
        if (manifest.files.globalLayout) {
          filesToWatch.push(this.resolvePath(manifest.files.globalLayout, baseUrl));
        }

        // Initialize watch info for all files
        console.log(`[DashboardHotReload] Watching ${filesToWatch.length} files:`, filesToWatch);
        for (const fileUrl of filesToWatch) {
          try {
            const info = await this.fetchFileInfo(fileUrl);
            this.watchedFiles.set(fileUrl, info);
            console.log(`[DashboardHotReload] ✓ Watching file: ${fileUrl}`, {
              hasETag: !!info.lastETag,
              hasLastModified: !!info.lastModified,
              hasHash: !!info.lastContentHash
            });
          } catch (error) {
            console.warn(`[DashboardHotReload] Failed to watch file: ${fileUrl}`, error);
          }
        }
        console.log(`[DashboardHotReload] Total files being watched: ${this.watchedFiles.size}`);
      }
    } catch (error) {
      console.warn('[DashboardHotReload] Failed to load manifest for watch initialization:', error);
    }
  }

  /**
   * Resolve file path relative to base URL
   */
  private resolvePath(file: string, baseUrl: string): string {
    if (file.startsWith('/') || file.startsWith('http://') || file.startsWith('https://')) {
      return file;
    }
    return baseUrl + file;
  }

  /**
   * Fetch file information (ETag, Last-Modified, content hash)
   */
  private async fetchFileInfo(url: string): Promise<FileWatchInfo> {
    // For Vite dev server, always use content hash since ETag/Last-Modified may not be reliable
    // Add timestamp to prevent browser caching
    const cacheBuster = `?_t=${Date.now()}`;
    const urlWithCacheBuster = url.includes('?') ? `${url}&_t=${Date.now()}` : `${url}${cacheBuster}`;
    
    try {
      // Try HEAD request first (more efficient) - but only if we're not in dev mode
      // In dev mode, Vite may not send proper headers, so we'll use content hash
      if (!import.meta.env.DEV) {
        try {
          const headResponse = await fetch(urlWithCacheBuster, { 
            method: 'HEAD',
            cache: 'no-store',
            headers: {
              'Cache-Control': 'no-cache, no-store, must-revalidate',
              'Pragma': 'no-cache',
              'Expires': '0'
            }
          });
          
          const etag = headResponse.headers.get('ETag');
          const lastModified = headResponse.headers.get('Last-Modified');
          
          // If we have ETag or Last-Modified, use those
          if (etag || lastModified) {
            return {
              url,
              lastETag: etag,
              lastModified: lastModified ? new Date(lastModified).getTime() : null,
              lastContentHash: null,
              checkCount: 0,
            };
          }
        } catch (headError) {
          // HEAD might fail, continue to content hash fallback
          console.debug(`[DashboardHotReload] HEAD request failed for ${url}, using content hash instead`);
        }
      }
    } catch (headError) {
      // HEAD might fail due to CORS or server not supporting it, continue to fallback
      console.debug(`[DashboardHotReload] HEAD request failed for ${url}, using content hash instead`);
    }

    // Always use content hash in dev mode, or as fallback in production
    try {
      // Use a fresh cache buster for each request to ensure we get the latest content
      const freshCacheBuster = `?_t=${Date.now()}&_r=${Math.random()}`;
      const freshUrl = url.includes('?') 
        ? `${url.split('?')[0]}${freshCacheBuster}` 
        : `${url}${freshCacheBuster}`;
      
      const response = await fetch(freshUrl, { 
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const content = await response.text();
      const hash = await this.hashContent(content);
      
      return {
        url,
        lastETag: null,
        lastModified: null,
        lastContentHash: hash,
        checkCount: 0,
      };
    } catch (fallbackError) {
      throw new Error(`Failed to fetch file info for ${url}: ${fallbackError instanceof Error ? fallbackError.message : 'Unknown error'}`);
    }
  }

  /**
   * Hash content using simple hash function
   */
  private async hashContent(content: string): Promise<string> {
    // Use Web Crypto API if available, otherwise fallback to simple hash
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      try {
        const encoder = new TextEncoder();
        const data = encoder.encode(content);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').substring(0, 16);
      } catch (error) {
        // Fallback to simple hash if crypto fails
      }
    }
    
    // Simple hash function (not cryptographically secure, but fast)
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Check for changes in watched files
   */
  private async checkForChanges(
    dashboardUrl: string,
    mode: 'auto' | 'single' | 'split'
  ): Promise<void> {
    if (this.isReloading) {
      return; // Already reloading, skip this check
    }

    if (this.watchedFiles.size === 0) {
      console.warn('[DashboardHotReload] ⚠️  No files being watched! Re-initializing...');
      await this.initializeWatchInfo(dashboardUrl, mode);
      return;
    }

    this.checkCount++;
    // Log every 10 checks (every ~20 seconds with 2s interval) to confirm polling is active
    if (this.checkCount % 10 === 0) {
      console.log(`[DashboardHotReload] 🔍 Check #${this.checkCount} - Monitoring ${this.watchedFiles.size} file(s)...`);
    }

    let hasChanges = false;
    let changedFile: string | null = null;

    // Check all watched files
    const checkPromises: Promise<void>[] = [];
    for (const [url, oldInfo] of this.watchedFiles.entries()) {
      checkPromises.push(this.checkFileChange(url, oldInfo).then(result => {
        if (result.changed) {
          hasChanges = true;
          changedFile = result.changedFile || url;
        }
      }).catch(error => {
        console.error(`[DashboardHotReload] ❌ Error checking file ${url}:`, error);
      }));
    }
    
    await Promise.all(checkPromises);

    if (hasChanges && changedFile) {
      console.log(`[DashboardHotReload] 🔄 File changed: ${changedFile}`);
      this.scheduleReload(dashboardUrl, mode);
    }
  }

  /**
   * Check a single file for changes
   */
  private async checkFileChange(url: string, oldInfo: FileWatchInfo): Promise<{ changed: boolean; changedFile?: string }> {
    try {
      const newInfo = await this.fetchFileInfo(url);
      oldInfo.checkCount++;

      // Compare using the best available method
      // Priority: ETag > Last-Modified > Content Hash
      
      // Try ETag comparison first (most efficient)
      if (this.config.useETag && oldInfo.lastETag && newInfo.lastETag) {
        if (oldInfo.lastETag !== newInfo.lastETag) {
          console.log(`[DashboardHotReload] Change detected in ${url} (ETag changed: ${oldInfo.lastETag} → ${newInfo.lastETag})`);
          this.watchedFiles.set(url, newInfo);
          return { changed: true, changedFile: url };
        }
        // ETags match, no change
        this.watchedFiles.set(url, newInfo);
        return { changed: false };
      }
      
      // Try Last-Modified comparison
      if (oldInfo.lastModified && newInfo.lastModified) {
        if (newInfo.lastModified > oldInfo.lastModified) {
          console.log(`[DashboardHotReload] Change detected in ${url} (Last-Modified changed: ${new Date(oldInfo.lastModified).toISOString()} → ${new Date(newInfo.lastModified).toISOString()})`);
          this.watchedFiles.set(url, newInfo);
          return { changed: true, changedFile: url };
        }
        // Last-Modified matches or is older, no change
        this.watchedFiles.set(url, newInfo);
        return { changed: false };
      }
      
      // Try content hash comparison (fallback)
      if (oldInfo.lastContentHash && newInfo.lastContentHash) {
        if (oldInfo.lastContentHash !== newInfo.lastContentHash) {
          console.log(`[DashboardHotReload] ✅ Change detected in ${url} (content hash changed: ${oldInfo.lastContentHash.substring(0, 8)}... → ${newInfo.lastContentHash.substring(0, 8)}...)`);
          this.watchedFiles.set(url, newInfo);
          return { changed: true, changedFile: url };
        }
        // Hash matches, no change
        this.watchedFiles.set(url, newInfo);
        return { changed: false };
      }
      
      // If old had hash but new doesn't (or vice versa), update but don't trigger reload
      // This can happen if server behavior changes
      if ((oldInfo.lastContentHash && !newInfo.lastContentHash) || (!oldInfo.lastContentHash && newInfo.lastContentHash)) {
        console.debug(`[DashboardHotReload] Hash tracking method changed for ${url}, updating watch info`);
        this.watchedFiles.set(url, newInfo);
        return { changed: false };
      }
      
      // If we have new tracking data but old didn't have any, or vice versa
      // This happens on first check or when server starts sending headers
      // Update the info but don't trigger reload (it's just initialization)
      if ((newInfo.lastETag || newInfo.lastModified || newInfo.lastContentHash) &&
          !oldInfo.lastETag && !oldInfo.lastModified && !oldInfo.lastContentHash) {
        // First time we got tracking data, just update
        this.watchedFiles.set(url, newInfo);
        return { changed: false };
      }
      
      // If old had tracking data but new doesn't, or both are empty
      // Update info but don't trigger reload
      this.watchedFiles.set(url, newInfo);
      return { changed: false };
    } catch (error) {
      // File might not exist yet or network error, skip for now
      console.debug(`[DashboardHotReload] Failed to check ${url}:`, error);
      return { changed: false };
    }
  }

  /**
   * Schedule dashboard reload (with debouncing and cooldown)
   */
  private scheduleReload(
    dashboardUrl: string,
    mode: 'auto' | 'single' | 'split'
  ): void {
    if (this.reloadTimeout !== null) {
      clearTimeout(this.reloadTimeout);
    }

    // Calculate delay: debounce time + cooldown if needed
    const timeSinceLastReload = Date.now() - this.lastReloadTime;
    const cooldownDelay = Math.max(0, this.minReloadInterval - timeSinceLastReload);
    const debounceMs = this.config?.debounceMs || 500;
    const totalDelay = debounceMs + cooldownDelay;

    console.log(`[DashboardHotReload] Scheduling reload in ${totalDelay}ms (debounce: ${debounceMs}ms, cooldown: ${cooldownDelay}ms)`);

    this.reloadTimeout = window.setTimeout(async () => {
      await this.reloadDashboard(dashboardUrl, mode);
    }, totalDelay);
  }

  /**
   * Reload the dashboard
   */
  private async reloadDashboard(
    dashboardUrl: string,
    mode: 'auto' | 'single' | 'split'
  ): Promise<void> {
    if (this.isReloading || !this.onReloadCallback) {
      return;
    }

    // Check cooldown period
    const timeSinceLastReload = Date.now() - this.lastReloadTime;
    if (timeSinceLastReload < this.minReloadInterval) {
      const remainingCooldown = this.minReloadInterval - timeSinceLastReload;
      console.log(`[DashboardHotReload] Cooldown active, waiting ${remainingCooldown}ms before reload`);
      this.reloadTimeout = window.setTimeout(() => {
        this.reloadDashboard(dashboardUrl, mode);
      }, remainingCooldown);
      return;
    }

    this.isReloading = true;
    this.lastReloadTime = Date.now();
    console.log(`[DashboardHotReload] Reloading dashboard: ${dashboardUrl}`);

    try {
      // Re-initialize watch info to get fresh file states
      await this.initializeWatchInfo(dashboardUrl, mode);

      // Reload dashboard
      const dashboard = await loadDashboard(dashboardUrl);
      
      console.log('[DashboardHotReload] Dashboard loaded, pages:', dashboard.pages?.length);
      console.log('[DashboardHotReload] First page plugins:', dashboard.pages?.[0]?.plugins?.length);
      
      // Call the reload callback with skipLocalStorage flag to prevent flicker
      // The callback should handle the update smoothly
      this.onReloadCallback(dashboard);
      
      console.log('[DashboardHotReload] ✅ Dashboard reloaded successfully');
    } catch (error) {
      console.error('[DashboardHotReload] ❌ Failed to reload dashboard:', error);
    } finally {
      this.isReloading = false;
    }
  }
}

// Create and export a singleton instance
// Hot reload is enabled by default (works in both dev and production)
// Can be disabled by setting VITE_DASHBOARD_HOT_RELOAD=false
const isProduction = import.meta.env.PROD;
const hotReloadEnabled = import.meta.env.VITE_DASHBOARD_HOT_RELOAD !== 'false';
// Use longer interval in production to reduce server load (default: 5s in prod, 3s in dev)
const defaultInterval = isProduction ? 5000 : 3000;
const hotReloadInterval = parseInt(import.meta.env.VITE_DASHBOARD_HOT_RELOAD_INTERVAL || String(defaultInterval), 10);
const hotReloadDebounce = parseInt(import.meta.env.VITE_DASHBOARD_HOT_RELOAD_DEBOUNCE || '1000', 10); // Increased default to 1s

console.log('[DashboardHotReload] Module loaded.', {
  enabled: hotReloadEnabled,
  mode: isProduction ? 'production' : 'development',
  interval: hotReloadInterval,
  debounceMs: hotReloadDebounce
});

export const dashboardHotReloader = new DashboardHotReloader({
  enabled: hotReloadEnabled, // Enabled by default, can be disabled via env var
  interval: hotReloadInterval, // Configurable via VITE_DASHBOARD_HOT_RELOAD_INTERVAL (default: 5s in prod, 3s in dev)
  debounceMs: hotReloadDebounce, // Configurable via VITE_DASHBOARD_HOT_RELOAD_DEBOUNCE (default: 1000ms)
  useETag: true, // Use ETag headers when available
});

console.log('[DashboardHotReload] Hot reloader instance created:', {
  enabled: hotReloadEnabled,
  interval: hotReloadInterval,
  debounceMs: hotReloadDebounce,
  useETag: true
});

