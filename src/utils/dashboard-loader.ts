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

import type { DashboardConfig, ThemeConfig } from '@/types/dashboard';
import { resolveThemeConfigInput, ThemeInput } from '@/utils/theme-loader';
import { validateDashboard, formatValidationErrors } from './dashboard-validator';

const DEBUG_DASHBOARD = import.meta.env.VITE_DEBUG_DASHBOARD === 'true';

function debugLog(...args: any[]) {
  if (DEBUG_DASHBOARD) {
    console.log(...args);
  }
}

export interface SplitDashboardManifest {
  $schema?: string;
  version: string;
  mode: 'split' | 'single'; // 支持单文件模式
  // 单文件模式：指向一个完整 dashboard JSON 文件（推荐）
  file?: string;
  // 多文件模式：指向拆分文件
  files?: {
    metadata?: string;
    dataSources?: string | string[]; // Single file or array of files
    theme?: string | string[] | ThemeConfig; // Theme definition (supports inheritance)
    navigation?: string;
    pages?: string | string[]; // Single file or array of page files
    sharedComponents?: string;
    globalChildren?: string;
    globalLayout?: string;
    globalBackground?: string;
    header?: string;
    modals?: string;
    layout?: string;
    errorHandling?: string;
  };
  // 兼容旧格式：单文件模式下内联 dashboard（不推荐）
  dashboard?: DashboardConfig;
}

/**
 * Load dashboard from a single JSON file
 * Supports auto-splitting into manifest.json + metadata.json for better organization
 */
export async function loadSingleFileDashboard(url: string): Promise<DashboardConfig> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load dashboard: ${response.statusText}`);
  }
  const data = await response.json();
  const baseUrl = getBaseUrlFromUrl(url);
  const resolvedTheme = await resolveThemeConfigInput(
    (data as { theme?: ThemeInput }).theme,
    baseUrl
  );
  if (resolvedTheme) {
    data.theme = resolvedTheme;
  }

  // Resolve $ref pointers (sharedComponents, external json pointers, etc.)
  const resolvedDashboard = await resolveDashboardRefs(data as DashboardConfig, baseUrl);
  Object.assign(data, resolvedDashboard);
  
  // Validate dashboard against JSON schema (development mode only)
  const validationResult = await validateDashboard(data);
  if (!validationResult.isValid) {
    const errorMessage = formatValidationErrors(validationResult.errors);
    console.warn('[DashboardLoader] ⚠️ Dashboard validation warnings:', errorMessage);
    // Return warnings with dashboard - don't throw error
  }
  
  // Attach validation warnings to dashboard for store
  (data as any).__validationWarnings = validationResult.errors || [];
  
  // Auto-split single file into manifest + metadata structure for consistency
  // This enables single-file dashboards to have the same file structure as split-file dashboards
  const fileName = url.split('/').pop() || 'dashboard.json';
  const isManifestFile = fileName === 'manifest.json';
  
  if (!isManifestFile && data.metadata) {
    // Create virtual manifest structure for single files
    // NOTE: This is metadata for UI/debugging only; it does not change how files are stored on disk.
    const virtualManifest = {
      $schema: '../dashboard-schema.json',
      version: data.version,
      mode: 'single' as const,
      file: fileName,
    };
    
    // Store virtual manifest for reference
    (data as any).__virtualManifest = virtualManifest;
    (data as any).__isSingleFileMode = true;
    
    debugLog('[DashboardLoader] Single file auto-split into virtual manifest structure', {
      fileName,
      hasMetadata: !!data.metadata,
      hasDataSources: !!data.dataSources,
      hasTheme: !!data.theme,
      hasNavigation: !!data.navigation,
      hasPages: Array.isArray(data.pages) && data.pages.length > 0
    });
  }
  
  return data as DashboardConfig;
}

/**
 * Load a JSON file and return its content
 */
async function loadJsonFile(url: string): Promise<any> {
  debugLog('[DashboardLoader] Fetching file:', url);
  try {
    const response = await fetch(url);
    debugLog('[DashboardLoader] Response for', url, ':', response.status, response.statusText);
    if (!response.ok) {
      throw new Error(`Failed to load file ${url}: ${response.statusText}`);
    }
    const data = await response.json();
    debugLog('[DashboardLoader] Successfully loaded', url, 'type:', typeof data, 'keys:', data ? Object.keys(data).slice(0, 5) : 'null');
    return data;
  } catch (error) {
    console.error('[DashboardLoader] Error loading', url, ':', error);
    throw error;
  }
}

function isPlainObject(value: unknown): value is Record<string, any> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function jsonPointerGet(root: any, pointer: string): any {
  if (!pointer || pointer === '#') return root;
  const normalized = pointer.startsWith('#') ? pointer.slice(1) : pointer;
  if (!normalized) return root;
  if (!normalized.startsWith('/')) return root;
  const parts = normalized
    .split('/')
    .slice(1)
    .map(p => p.replace(/~1/g, '/').replace(/~0/g, '~'));

  let current = root;
  for (const part of parts) {
    if (current == null) return undefined;
    current = current[part];
  }
  return current;
}

function deepMergeObjects(base: any, override: any): any {
  if (Array.isArray(base) || Array.isArray(override)) {
    return override;
  }
  if (isPlainObject(base) && isPlainObject(override)) {
    const out: Record<string, any> = { ...base };
    for (const [k, v] of Object.entries(override)) {
      if (v === undefined) continue;
      out[k] = deepMergeObjects(out[k], v);
    }
    return out;
  }
  return override !== undefined ? override : base;
}

async function resolveDashboardRefs(dashboard: DashboardConfig, baseUrl?: string): Promise<DashboardConfig> {
  const externalCache = new Map<string, any>();
  const resolving = new Set<string>();

  // Normalize sharedComponents array form into object map form for stable $ref pointers.
  // Also preserve the original array for runtime rendering injection when desired.
  const shared = (dashboard as any).sharedComponents;
  if (Array.isArray(shared)) {
    // Preserve original list (for rendering/injection use-cases)
    // NOTE: keep a deep clone to avoid mutation during $ref resolution.
    (dashboard as any).__sharedComponentsList = JSON.parse(JSON.stringify(shared));

    const map: Record<string, any> = {};
    for (const entry of shared) {
      const id = (entry as any)?.id;
      if (typeof id !== 'string' || id.length === 0) {
        throw new Error('[DashboardLoader] sharedComponents array entries must have non-empty string id');
      }
      if (map[id] !== undefined) {
        throw new Error(`[DashboardLoader] Duplicate sharedComponents id: ${id}`);
      }
      const { id: _ignored, ...rest } = entry as any;
      map[id] = rest;
    }
    (dashboard as any).sharedComponents = map;
  }

  const resolveRefTarget = async (ref: string): Promise<any> => {
    const [filePart, hashPart] = ref.split('#');
    const pointer = hashPart !== undefined ? `#${hashPart}` : '#';

    if (!filePart) {
      return jsonPointerGet(dashboard as any, pointer);
    }

    const resolvedUrl =
      filePart.startsWith('http://') ||
      filePart.startsWith('https://') ||
      filePart.startsWith('/')
        ? filePart
        : baseUrl
        ? baseUrl + filePart
        : filePart;

    if (!externalCache.has(resolvedUrl)) {
      externalCache.set(resolvedUrl, await loadJsonFile(resolvedUrl));
    }
    const externalRoot = externalCache.get(resolvedUrl);
    return jsonPointerGet(externalRoot, pointer);
  };

  const walk = async (node: any): Promise<any> => {
    if (Array.isArray(node)) {
      return Promise.all(node.map(walk));
    }
    if (!isPlainObject(node)) {
      return node;
    }

    const refValue = (node as any).$ref;
    if (typeof refValue === 'string' && refValue.length > 0) {
      if (resolving.has(refValue)) {
        throw new Error(`[DashboardLoader] Circular $ref detected: ${refValue}`);
      }
      resolving.add(refValue);
      const target = await resolveRefTarget(refValue);
      const { $ref: _ignored, ...localOverrides } = node as any;
      const resolvedTarget = await walk(target);
      const merged = deepMergeObjects(resolvedTarget, await walk(localOverrides));
      resolving.delete(refValue);
      return merged;
    }

    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(node)) {
      out[k] = await walk(v);
    }
    return out;
  };

  return (await walk(dashboard)) as DashboardConfig;
}

/**
 * Load multiple JSON files in parallel
 */
async function loadJsonFiles(urls: string[]): Promise<any[]> {
  return Promise.all(urls.map(url => loadJsonFile(url)));
}

/**
 * Derive base URL (directory) from a file URL
 */
function getBaseUrlFromUrl(url: string): string | undefined {
  const lastSlash = url.lastIndexOf('/');
  if (lastSlash === -1) {
    return undefined;
  }
  return url.substring(0, lastSlash + 1);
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
  
  debugLog('[DashboardLoader] Loading split dashboard from manifest:', resolvedManifestUrl);
  
  // Load manifest
  const manifest: SplitDashboardManifest = await loadJsonFile(resolvedManifestUrl);
  
  if (manifest.mode !== 'split' && manifest.mode !== 'single') {
    throw new Error('Manifest file must specify split or single mode');
  }

  const baseUrl = resolvedManifestUrl.substring(0, resolvedManifestUrl.lastIndexOf('/') + 1);
  debugLog('[DashboardLoader] Base URL for split files:', baseUrl);
  
  // Helper to resolve file paths relative to manifest
  const resolvePath = (file: string): string => {
    if (file.startsWith('/') || file.startsWith('http://') || file.startsWith('https://')) {
      return file;
    }
    return baseUrl + file;
  };

  // 单文件模式：通过 manifest.file 指向一个完整的 dashboard JSON
  if (manifest.mode === 'single') {
    if (typeof manifest.file === 'string' && manifest.file.length > 0) {
      const dashboardUrl = resolvePath(manifest.file);
      debugLog('[DashboardLoader] Single file mode via manifest.file:', dashboardUrl);
      const dashboard = await loadSingleFileDashboard(dashboardUrl);
      (dashboard as any).__isSingleFileMode = true;
      return dashboard;
    }

    // 兼容旧格式：manifest.dashboard 内联 dashboard
    if (manifest.dashboard) {
      console.warn('[DashboardLoader] Deprecated manifest format: `dashboard` inline is deprecated. Use `file` instead.');
      debugLog('[DashboardLoader] Single file mode with inline dashboard');

      const validationResult = await validateDashboard(manifest.dashboard);
      if (!validationResult.isValid) {
        const errorMessage = formatValidationErrors(validationResult.errors);
        console.warn('[DashboardLoader] ⚠️ Dashboard validation warnings:', errorMessage);
      }

      (manifest.dashboard as any).__validationWarnings = validationResult.errors || [];
      (manifest.dashboard as any).__isSingleFileMode = true;
      return manifest.dashboard;
    }

    throw new Error('Single mode manifest must specify `file` (recommended)');
  }

  if (!manifest.files) {
    throw new Error('Split mode manifest must specify `files`');
  }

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

  // Load theme (supports inheritance and built-in extensions)
  if (manifest.files.theme) {
      loadPromises.push(
      resolveThemeConfigInput(manifest.files.theme as ThemeInput, baseUrl)
    );
    fileKeys.push('theme');
  }

  // Load navigation
  if (manifest.files.navigation) {
    loadPromises.push(loadJsonFile(resolvePath(manifest.files.navigation)));
    fileKeys.push('navigation');
  }

  // Load shared components
  if (manifest.files.sharedComponents) {
    loadPromises.push(loadJsonFile(resolvePath(manifest.files.sharedComponents)));
    fileKeys.push('sharedComponents');
  }

  // Load global children
  if (manifest.files.globalChildren) {
    loadPromises.push(loadJsonFile(resolvePath(manifest.files.globalChildren)));
    fileKeys.push('globalChildren');
  }

  // Load pages
  if (manifest.files.pages) {
    if (Array.isArray(manifest.files.pages)) {
      // Multiple page files
      const pageFiles = manifest.files.pages.map(resolvePath);
      debugLog('[DashboardLoader] Loading page files:', pageFiles);
      loadPromises.push(
        loadJsonFiles(pageFiles).then(pages => {
          debugLog('[DashboardLoader] Loaded page files, count:', pages.length);
          pages.forEach((page, idx) => {
            debugLog(`[DashboardLoader] Page file ${idx}:`, typeof page, page?.id || 'no id');
          });
          return pages;
        })
      );
    } else {
      // Single pages file (array of pages)
      debugLog('[DashboardLoader] Loading single pages file:', resolvePath(manifest.files.pages));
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

  // Load global modals
  if (manifest.files.modals) {
    loadPromises.push(loadJsonFile(resolvePath(manifest.files.modals)));
    fileKeys.push('modals');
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
    // Only set navigation if navigation.json exists (will be set in the mapping loop below)
    pages: [],
  };

  // Map loaded files to dashboard properties
  let fileIndex = 0;
  for (const key of fileKeys) {
    if (key === 'metadata') {
      dashboard.metadata = loadedFiles[fileIndex++];
    } else if (key === 'dataSources') {
      dashboard.dataSources = loadedFiles[fileIndex++];
      debugLog('[DashboardLoader] Loaded dataSources:', {
        hasDataSources: !!dashboard.dataSources,
        keys: dashboard.dataSources ? Object.keys(dashboard.dataSources) : [],
        count: dashboard.dataSources ? Object.keys(dashboard.dataSources).length : 0
      });
    } else if (key === 'theme') {
      dashboard.theme = loadedFiles[fileIndex++];
    } else if (key === 'navigation') {
      dashboard.navigation = loadedFiles[fileIndex++];
    } else if (key === 'sharedComponents') {
      (dashboard as any).sharedComponents = loadedFiles[fileIndex++];
    } else if (key === 'globalChildren') {
      (dashboard as any).globalChildren = loadedFiles[fileIndex++];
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
      if (dashboard.pages && dashboard.pages.length > 0) {
        debugLog('[DashboardLoader] Loaded pages:', dashboard.pages.length, 'pages');
        dashboard.pages.forEach((page, idx) => {
          debugLog(`[DashboardLoader] Page ${idx}:`, page.id, 'children:', (page as any).children?.length);
        });
      }
    } else if (key === 'globalLayout') {
      (dashboard as any).globalLayout = loadedFiles[fileIndex++];
    } else if (key === 'globalBackground') {
      dashboard.globalBackground = loadedFiles[fileIndex++];
    } else if (key === 'header') {
      dashboard.header = loadedFiles[fileIndex++];
    } else if (key === 'modals') {
      const modalsData = loadedFiles[fileIndex++];
      if (Array.isArray(modalsData)) {
        (dashboard as any).modals = modalsData;
      } else if (modalsData && Array.isArray(modalsData.modals)) {
        (dashboard as any).modals = modalsData.modals;
      } else {
        (dashboard as any).modals = [];
      }
    } else if (key === 'layout') {
      (dashboard as any).layout = loadedFiles[fileIndex++];
    } else if (key === 'errorHandling') {
      (dashboard as any).errorHandling = loadedFiles[fileIndex++];
      }
  }

  // Resolve $ref pointers (sharedComponents, external json pointers, etc.)
  const resolved = await resolveDashboardRefs(dashboard, baseUrl);
  Object.assign(dashboard, resolved);

  // Inject globalChildren into every page.children (after $ref resolution)
  applyGlobalChildrenToPages(dashboard);

  // Validate dashboard against JSON schema (development mode only)
  const validationResult = await validateDashboard(dashboard);
  if (!validationResult.isValid) {
    const errorMessage = formatValidationErrors(validationResult.errors);
    console.warn('[DashboardLoader] ⚠️ Dashboard validation warnings:', errorMessage);
    // Return warnings with dashboard - don't throw error
  }
  
  // Attach validation warnings to dashboard for store
  (dashboard as any).__validationWarnings = validationResult.errors || [];

  return dashboard;
}

function applyGlobalChildrenToPages(dashboard: DashboardConfig): void {
  const globalChildren: any[] = (dashboard as any).globalChildren;
  const sharedComponentsList: any[] = (dashboard as any).__sharedComponentsList;

  // If globalChildren is absent, fall back to rendering sharedComponents list (split dashboards)
  const sourceChildren: any[] = Array.isArray(globalChildren) && globalChildren.length > 0
    ? globalChildren
    : Array.isArray(sharedComponentsList) && sharedComponentsList.length > 0
      ? sharedComponentsList
      : [];

  if (sourceChildren.length === 0) return;

  const pages: any[] = (dashboard as any).pages;
  if (!Array.isArray(pages)) return;

  for (const page of pages) {
    const pageChildren: any[] = Array.isArray(page?.children) ? page.children : [];
    const existingIds = new Set(pageChildren.map(c => c?.id).filter(Boolean));

    const injected = sourceChildren
      .filter(Boolean)
      .map((child: any) => {
        const cloned = JSON.parse(JSON.stringify(child));
        const baseId = cloned?.id;
        if (typeof baseId === 'string' && existingIds.has(baseId)) {
          cloned.id = `global-${page.id}-${baseId}`;
        }
        if (cloned?.id) {
          existingIds.add(cloned.id);
        }
        return cloned;
      });

    page.children = [...injected, ...pageChildren];
  }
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

