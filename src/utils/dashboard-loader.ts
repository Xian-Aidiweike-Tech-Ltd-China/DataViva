/**
 * Dashboard Loader Utility
 * 
 * Supports two modes of loading dashboard configurations:
 * 1. Single file mode: Load complete dashboard from one JSON file
 * 2. Split file mode: Load dashboard from multiple JSON files and combine them
 * 
 * Split file structure:
 *   dashboard.json (manifest with file references)
 *   metadata.json
 *   dataSources.json (or dataSources/*.json for individual sources)
 *   theme.json (or theme-tokens.json, theme-common-styles.json, theme-backgrounds.json)
 *   navigation.json
 *   pages/page1.json, pages/page2.json, etc.
 */

import type { DashboardConfig } from '@/types/dashboard';

export interface SplitDashboardManifest {
  $schema?: string;
  version: string;
  mode: 'split';
  files: {
    metadata?: string;
    dataSources?: string | string[]; // Single file or array of files
    theme?: string | string[]; // Single file or array of theme files (deep merged)
    navigation?: string;
    pages?: string | string[]; // Single file or array of page files
    globalLayout?: string;
    globalBackground?: string;
    header?: string;
    layout?: string;
    errorHandling?: string;
  };
}

/**
 * Load dashboard from a single JSON file
 */
export async function loadSingleFileDashboard(url: string): Promise<DashboardConfig> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load dashboard: ${response.statusText}`);
  }
  return await response.json();
}

/**
 * Load a JSON file and return its content
 */
async function loadJsonFile(url: string): Promise<any> {
  console.log('[DashboardLoader] Fetching file:', url);
  try {
    const response = await fetch(url);
    console.log('[DashboardLoader] Response for', url, ':', response.status, response.statusText);
    if (!response.ok) {
      throw new Error(`Failed to load file ${url}: ${response.statusText}`);
    }
    const data = await response.json();
    console.log('[DashboardLoader] Successfully loaded', url, 'type:', typeof data, 'keys:', data ? Object.keys(data).slice(0, 5) : 'null');
    return data;
  } catch (error) {
    console.error('[DashboardLoader] Error loading', url, ':', error);
    throw error;
  }
}

/**
 * Load multiple JSON files in parallel
 */
async function loadJsonFiles(urls: string[]): Promise<any[]> {
  return Promise.all(urls.map(url => loadJsonFile(url)));
}

/**
 * Deep merge two objects
 * Later values override earlier ones, but nested objects are merged recursively
 */
function deepMerge(target: any, source: any): any {
  if (!source || typeof source !== 'object') {
    return source;
  }
  if (!target || typeof target !== 'object') {
    return source;
  }
  
  const result = { ...target };
  
  Object.keys(source).forEach(key => {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      // Recursively merge nested objects
      result[key] = deepMerge(target[key], source[key]);
    } else {
      // Override with source value
      result[key] = source[key];
    }
  });
  
  return result;
}

/**
 * Combine split dashboard files into a complete dashboard configuration
 */
export async function loadSplitFileDashboard(manifestUrl: string): Promise<DashboardConfig> {
  // Ensure manifestUrl points to manifest.json
  let resolvedManifestUrl = manifestUrl;
  if (manifestUrl.endsWith('/')) {
    resolvedManifestUrl = manifestUrl + 'manifest.json';
  } else if (!manifestUrl.endsWith('manifest.json')) {
    resolvedManifestUrl = manifestUrl + '/manifest.json';
  }
  
  console.log('[DashboardLoader] Loading split dashboard from manifest:', resolvedManifestUrl);
  
  // Load manifest
  const manifest: SplitDashboardManifest = await loadJsonFile(resolvedManifestUrl);
  
  if (manifest.mode !== 'split') {
    throw new Error('Manifest file does not specify split mode');
  }

  const baseUrl = resolvedManifestUrl.substring(0, resolvedManifestUrl.lastIndexOf('/') + 1);
  console.log('[DashboardLoader] Base URL for split files:', baseUrl);
  
  // Helper to resolve file paths relative to manifest
  const resolvePath = (file: string): string => {
    if (file.startsWith('/') || file.startsWith('http://') || file.startsWith('https://')) {
      return file;
    }
    return baseUrl + file;
  };

  // Load all files in parallel
  const loadPromises: Promise<any>[] = [];
  const fileKeys: string[] = [];

  // Load metadata
  if (manifest.files.metadata) {
    loadPromises.push(loadJsonFile(resolvePath(manifest.files.metadata)));
    fileKeys.push('metadata');
  }

  // Load data sources
  if (manifest.files.dataSources) {
    if (Array.isArray(manifest.files.dataSources)) {
      // Multiple data source files
      const dataSourceFiles = manifest.files.dataSources.map(resolvePath);
      loadPromises.push(
        loadJsonFiles(dataSourceFiles).then(files => {
          // Combine all data source files into one object
          const combined: Record<string, any> = {};
          files.forEach(file => {
            if (file && typeof file === 'object') {
              Object.assign(combined, file);
            }
          });
          return combined;
        })
      );
    } else {
      // Single data source file
      loadPromises.push(loadJsonFile(resolvePath(manifest.files.dataSources)));
    }
    fileKeys.push('dataSources');
  }

  // Load theme
  if (manifest.files.theme) {
    if (Array.isArray(manifest.files.theme)) {
      // Multiple theme files - deep merge them
      const themeFiles = manifest.files.theme.map(resolvePath);
      loadPromises.push(
        loadJsonFiles(themeFiles).then(files => {
          // Deep merge all theme files into one object
          const merged: any = { name: '', tokens: {}, commonStyles: {}, backgrounds: {} };
          files.forEach(file => {
            if (file && typeof file === 'object') {
              // Merge name (last one wins)
              if (file.name) {
                merged.name = file.name;
              }
              // Deep merge tokens
              if (file.tokens) {
                merged.tokens = deepMerge(merged.tokens, file.tokens);
              }
              // Deep merge commonStyles
              if (file.commonStyles) {
                merged.commonStyles = deepMerge(merged.commonStyles, file.commonStyles);
              }
              // Deep merge backgrounds
              if (file.backgrounds) {
                merged.backgrounds = deepMerge(merged.backgrounds, file.backgrounds);
              }
              // Merge any other top-level properties
              Object.keys(file).forEach(key => {
                if (!['name', 'tokens', 'commonStyles', 'backgrounds'].includes(key)) {
                  merged[key] = file[key];
                }
              });
            }
          });
          return merged;
        })
      );
    } else {
      // Single theme file
      loadPromises.push(loadJsonFile(resolvePath(manifest.files.theme)));
    }
    fileKeys.push('theme');
  }

  // Load navigation
  if (manifest.files.navigation) {
    loadPromises.push(loadJsonFile(resolvePath(manifest.files.navigation)));
    fileKeys.push('navigation');
  }

  // Load pages
  if (manifest.files.pages) {
    if (Array.isArray(manifest.files.pages)) {
      // Multiple page files
      const pageFiles = manifest.files.pages.map(resolvePath);
      console.log('[DashboardLoader] Loading page files:', pageFiles);
      loadPromises.push(
        loadJsonFiles(pageFiles).then(pages => {
          console.log('[DashboardLoader] Loaded page files, count:', pages.length);
          pages.forEach((page, idx) => {
            console.log(`[DashboardLoader] Page file ${idx}:`, typeof page, page?.id || 'no id');
          });
          return pages;
        })
      );
    } else {
      // Single pages file (array of pages)
      console.log('[DashboardLoader] Loading single pages file:', resolvePath(manifest.files.pages));
      loadPromises.push(loadJsonFile(resolvePath(manifest.files.pages)));
    }
    fileKeys.push('pages');
  }

  // Load global layout
  if (manifest.files.globalLayout) {
    loadPromises.push(loadJsonFile(resolvePath(manifest.files.globalLayout)));
    fileKeys.push('globalLayout');
  }

  // Load global background
  if (manifest.files.globalBackground) {
    loadPromises.push(loadJsonFile(resolvePath(manifest.files.globalBackground)));
    fileKeys.push('globalBackground');
  }

  // Load header
  if (manifest.files.header) {
    loadPromises.push(loadJsonFile(resolvePath(manifest.files.header)));
    fileKeys.push('header');
  }

  // Load layout
  if (manifest.files.layout) {
    loadPromises.push(loadJsonFile(resolvePath(manifest.files.layout)));
    fileKeys.push('layout');
  }

  // Load error handling
  if (manifest.files.errorHandling) {
    loadPromises.push(loadJsonFile(resolvePath(manifest.files.errorHandling)));
    fileKeys.push('errorHandling');
  }

  // Wait for all files to load
  const loadedFiles = await Promise.all(loadPromises);

  // Build the complete dashboard configuration
  const dashboard: DashboardConfig = {
    version: manifest.version,
    metadata: {
      title: (manifest as any).title || '',
      createdAt: new Date().toISOString()
    },
    navigation: {
      type: 'tabs',
      position: 'top',
      defaultPage: ''
    },
    pages: [],
  };

  // Map loaded files to dashboard properties
  let fileIndex = 0;
  for (const key of fileKeys) {
    if (key === 'metadata') {
      dashboard.metadata = loadedFiles[fileIndex++];
    } else if (key === 'dataSources') {
      dashboard.dataSources = loadedFiles[fileIndex++];
    } else if (key === 'theme') {
      dashboard.theme = loadedFiles[fileIndex++];
    } else if (key === 'navigation') {
      dashboard.navigation = loadedFiles[fileIndex++];
    } else if (key === 'pages') {
      const pagesData = loadedFiles[fileIndex++];
      // When pages are loaded from individual files, pagesData is an array of page objects
      // When pages are loaded from a single file, pagesData is either an array or a single object
      if (Array.isArray(pagesData)) {
        // Check if it's an array of page objects (from multiple files) or an array containing arrays
        // If first element is an object with 'id', it's an array of page objects
        if (pagesData.length > 0 && typeof pagesData[0] === 'object' && pagesData[0].id) {
          dashboard.pages = pagesData;
        } else {
          // It might be an array of arrays, flatten it
          dashboard.pages = pagesData.flat();
        }
      } else {
        // Single page object
        dashboard.pages = [pagesData];
      }
      console.log('[DashboardLoader] Loaded pages:', dashboard.pages.length, 'pages');
      dashboard.pages.forEach((page, idx) => {
        console.log(`[DashboardLoader] Page ${idx}:`, page.id, 'plugins:', page.plugins?.length);
      });
    } else if (key === 'globalLayout') {
      (dashboard as any).globalLayout = loadedFiles[fileIndex++];
    } else if (key === 'globalBackground') {
      dashboard.globalBackground = loadedFiles[fileIndex++];
    } else if (key === 'header') {
      dashboard.header = loadedFiles[fileIndex++];
    } else if (key === 'layout') {
      (dashboard as any).layout = loadedFiles[fileIndex++];
    } else if (key === 'errorHandling') {
      (dashboard as any).errorHandling = loadedFiles[fileIndex++];
    }
  }

  return dashboard;
}

/**
 * Auto-detect and load dashboard (supports both single-file and split-file modes)
 * 
 * Detection logic:
 * 1. If URL points to a file ending in .json, try loading it as a single file
 * 2. If it's a directory or manifest.json, try loading as split files
 * 3. If single file load fails, try loading as split files
 */
export async function loadDashboard(url: string): Promise<DashboardConfig> {
  // Try single file first if it's a .json file
  if (url.endsWith('.json') && !url.endsWith('/manifest.json')) {
    try {
      const config = await loadSingleFileDashboard(url);
      // Check if it's actually a manifest file
      if ((config as any).mode === 'split') {
        // It's a manifest, load as split files
        return await loadSplitFileDashboard(url);
      }
      return config;
    } catch (error) {
      // If single file fails, try as split files
      console.warn('Failed to load as single file, trying split mode:', error);
    }
  }

  // Try split file mode
  // If URL is a directory, look for manifest.json
  const manifestUrl = url.endsWith('/') 
    ? url + 'manifest.json' 
    : url.endsWith('manifest.json')
    ? url
    : url + '/manifest.json';

  try {
    return await loadSplitFileDashboard(manifestUrl);
  } catch (error) {
    // If split mode fails and we haven't tried single file yet, try that
    if (!url.endsWith('.json')) {
      const singleFileUrl = url.endsWith('/') ? url + 'dashboard.json' : url + '/dashboard.json';
      try {
        return await loadSingleFileDashboard(singleFileUrl);
      } catch (singleFileError) {
        throw new Error(
          `Failed to load dashboard in both modes. Single file error: ${singleFileError instanceof Error ? singleFileError.message : 'Unknown'}. Split file error: ${error instanceof Error ? error.message : 'Unknown'}`
        );
      }
    }
    throw error;
  }
}

