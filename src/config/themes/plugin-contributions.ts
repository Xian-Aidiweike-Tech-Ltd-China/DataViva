/**
 * Plugin Theme Contributions Loader
 *
 * Allows each plugin to define its own portion of the built-in themes.
 * Any plugin can add JSON files under src/plugins/<plugin>/themes/{themeId}.json
 * and the system will automatically merge those snippets into the global theme.
 */

type PluginThemeModule = () => Promise<{ default?: Record<string, any> } | Record<string, any>>;

// Discover all plugin theme contribution files (excluding templates/examples)
const discoveredThemeModules = import.meta.glob('../plugins/**/themes/*.json') as Record<
  string,
  PluginThemeModule
>;

const pluginThemeModules = Object.entries(discoveredThemeModules).reduce<Record<string, PluginThemeModule>>(
  (acc, [path, loader]) => {
    if (path.includes('/templates/') || path.includes('/examples/')) {
      return acc;
    }
    acc[path] = loader;
    return acc;
  },
  {}
);

const contributionsCache = new Map<string, Record<string, any>>();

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

  if (contributionsCache.has(themeId)) {
    return contributionsCache.get(themeId)!;
  }

  const mergedContributions: Record<string, any> = {};

  const matchingModules = Object.entries(pluginThemeModules).filter(([path]) =>
    path.endsWith('/' + themeId + '.json')
  );

  if (matchingModules.length === 0) {
    contributionsCache.set(themeId, {});
    return {};
  }

  for (const [path, loader] of matchingModules) {
    try {
      const module = await loader();
      const contribution = (module as { default?: Record<string, any> }).default || module;
      deepMerge(mergedContributions, contribution);
    } catch (error) {
      console.warn('[PluginThemeContributions] Failed to load ' + path + ':', error);
    }
  }

  contributionsCache.set(themeId, mergedContributions);
  return mergedContributions;
}

