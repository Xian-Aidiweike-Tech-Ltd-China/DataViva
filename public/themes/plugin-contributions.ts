/**
 * Plugin Theme Contributions Loader
 *
 * Allows each plugin to define its own portion of the built-in themes.
 * Any plugin can add JSON files under src/plugins/<plugin>/themes/{themeId}.json
 * and the system will automatically merge those snippets into the global theme.
 */

type PluginThemeModule = () => Promise<{ default?: Record<string, any> } | Record<string, any>>;

const THEME_KEY_ALIASES: Record<string, string> = {
  echarts: 'chart',
  'panel-plugin': 'panel'
};

function getImportMeta(): any {
  try {
    // Avoid direct `import.meta` syntax so Jest/CJS can parse this file.
    return (0, eval)('import.meta');
  } catch (_e) {
    return undefined;
  }
}

const importMeta: any = getImportMeta();

// Discover all plugin theme contribution files (excluding templates/examples)
// Support both JSON and TypeScript files for theme-specific contributions
// In Jest/test environments, import.meta.glob may not be available, so we provide a fallback
const discoveredThemeJsonModules = (importMeta && typeof importMeta.glob === 'function')
  ? (importMeta.glob('../../plugins/**/themes/*.json') as Record<string, PluginThemeModule>)
  : {};
const discoveredThemeTsModules = (importMeta && typeof importMeta.glob === 'function')
  ? (importMeta.glob('../../plugins/**/themes/*.ts') as Record<string, PluginThemeModule>)
  : {};

// Combine both JSON and TypeScript theme contribution files
const pluginThemeModules = Object.entries({
  ...discoveredThemeJsonModules,
  ...discoveredThemeTsModules
}).reduce<Record<string, PluginThemeModule>>(
  (acc, [path, loader]) => {
    if (path.includes('/templates/') || path.includes('/examples/')) {
      return acc;
    }
    acc[path] = loader;
    return acc;
  },
  {}
);

// Debug: Log all discovered theme modules (only in development)
if (importMeta?.env?.DEV) {
  console.log('[PluginThemeContributions] Discovered theme modules:', Object.keys(pluginThemeModules));
  console.log('[PluginThemeContributions] JSON modules:', Object.keys(discoveredThemeJsonModules));
  console.log('[PluginThemeContributions] TypeScript modules:', Object.keys(discoveredThemeTsModules));
  console.log('[PluginThemeContributions] Looking for panel-plugin factory-dark:', 
    Object.keys(pluginThemeModules).filter(p => p.includes('panel-plugin') && p.includes('factory-dark')));
}

const contributionsCache = new Map<string, Record<string, any>>();

function getThemeKeyForPluginId(pluginId: string): string {
  return THEME_KEY_ALIASES[pluginId] || pluginId;
}

function extractPluginDirFromPath(path: string): string | null {
  const normalized = path.replace(/\\/g, '/');
  // Example: ../../plugins/presentation/echarts-plugin/themes/factory-dark.json
  const match = normalized.match(/(?:\.\.\/)?plugins\/(?:[^/]+\/)*([^/]+)\//);
  return match ? match[1] : null;
}

async function buildDirectoryToPluginIdMap(): Promise<Map<string, string>> {
  // In Jest/test environments, import.meta.glob may not be available
  if (!importMeta || typeof importMeta.glob !== 'function') {
    return new Map();
  }

  const pluginListModules = importMeta.glob(
    [
      '../../plugins/**/plugin-list.ts',
      '!../../plugins/templates/**/plugin-list.ts',
      '!../../plugins/examples/**/plugin-list.ts'
    ],
    { eager: true }
  ) as Record<string, { pluginList?: { id: string } }>;

  const directoryToPluginId = new Map<string, string>();
  for (const [path, module] of Object.entries(pluginListModules)) {
    const pluginId = (module as any)?.pluginList?.id;
    if (!pluginId) continue;
    const pluginDir = extractPluginDirFromPath(path);
    if (pluginDir) {
      directoryToPluginId.set(pluginDir, pluginId);
    }
  }

  return directoryToPluginId;
}

function sandboxContribution(pluginId: string, raw: Record<string, any>, sourcePath: string): Record<string, any> {
  const themeKey = getThemeKeyForPluginId(pluginId);

  // Allow either:
  // - A namespaced export: { [themeKey]: { cardStyle: ... } }
  // - A direct style export: { cardStyle: ..., titleStyle: ... }
  const hasNamespacedKey = raw && typeof raw === 'object' && themeKey in raw;
  const payload = hasNamespacedKey ? (raw as any)[themeKey] : raw;

  // If the file exports multiple top-level keys and one of them is themeKey, ignore others.
  if (importMeta?.env?.DEV && raw && typeof raw === 'object' && Object.keys(raw).length > 1 && hasNamespacedKey) {
    const extraKeys = Object.keys(raw).filter(k => k !== themeKey);
    if (extraKeys.length > 0) {
      console.warn('[PluginThemeContributions] Ignoring out-of-scope theme keys from plugin contribution', {
        sourcePath,
        pluginId,
        themeKey,
        ignoredKeys: extraKeys
      });
    }
  }

  return { [themeKey]: payload };
}

/**
 * Clear the contributions cache (useful for development/hot reload)
 */
export function clearContributionsCache() {
  contributionsCache.clear();
  console.log('[PluginThemeContributions] Cache cleared');
}

function deepMerge(target: any, source: any): any {
  if (!source || typeof source !== 'object') {
    return target;
  }
  Object.keys(source).forEach(key => {
    const sourceValue = source[key];
    if (sourceValue && typeof sourceValue === 'object' && !Array.isArray(sourceValue)) {
      target[key] = deepMerge(target[key] || {}, sourceValue);
    } else {
      target[key] = sourceValue;
    }
  });
  return target;
}

/**
 * Load all plugin contributions for a given built-in theme.
 *
 * @param themeId - Built-in theme identifier (e.g., 'factory-dark')
 */
export async function loadPluginThemeContributions(themeId: string): Promise<Record<string, any>> {
  if (!themeId) {
    return {};
  }

  // In development, don't use cache to allow hot reload
  if (importMeta?.env?.DEV && contributionsCache.has(themeId)) {
    console.log(`[PluginThemeContributions] Cache hit for ${themeId}, but clearing in dev mode`);
    contributionsCache.delete(themeId);
  }

  if (contributionsCache.has(themeId)) {
    return contributionsCache.get(themeId)!;
  }

  const mergedContributions: Record<string, any> = {};

  const directoryToPluginId = await buildDirectoryToPluginIdMap();

  const matchingModules = Object.entries(pluginThemeModules).filter(([path]) => {
    // Match paths ending with /{themeId}.json or /{themeId}.ts
    // Handle both relative paths like ../plugins/.../themes/factory-dark.json
    // and absolute paths
    const normalizedPath = path.replace(/\\/g, '/');
    return normalizedPath.endsWith('/' + themeId + '.json') || 
           normalizedPath.endsWith('\\' + themeId + '.json') ||
           normalizedPath.endsWith('/' + themeId + '.ts') ||
           normalizedPath.endsWith('\\' + themeId + '.ts');
  });

  // Debug: Log discovered modules (only in development)
  if (importMeta?.env?.DEV) {
    if (matchingModules.length > 0) {
      console.log(`[PluginThemeContributions] Found ${matchingModules.length} theme contribution(s) for ${themeId}:`, matchingModules.map(([path]) => path));
    } else {
      console.log(`[PluginThemeContributions] No theme contributions found for ${themeId}. Available modules:`, Object.keys(pluginThemeModules));
    }
  }

  for (const [path, loader] of matchingModules) {
    try {
      const module = await loader();
      const contribution = (module as { default?: Record<string, any> }).default || module;
      if (importMeta?.env?.DEV) {
        console.log(`[PluginThemeContributions] Loading contribution from ${path}:`, contribution);
      }

      const pluginDir = extractPluginDirFromPath(path);
      const pluginId = (pluginDir && directoryToPluginId.get(pluginDir)) || pluginDir || 'unknown-plugin';
      const sandboxed = sandboxContribution(pluginId, contribution || {}, path);
      deepMerge(mergedContributions, sandboxed);
    } catch (error) {
      console.warn('[PluginThemeContributions] Failed to load ' + path + ':', error);
    }
  }

  if (Object.keys(mergedContributions).length === 0) {
    contributionsCache.set(themeId, {});
    return {};
  }

  if (importMeta?.env?.DEV) {
    console.log(`[PluginThemeContributions] Merged contributions for ${themeId}:`, mergedContributions);
  }
  contributionsCache.set(themeId, mergedContributions);
  return mergedContributions;
}

