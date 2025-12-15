import type { PluginInstanceConfig } from '@/types/dashboard';

/**
 * Default plugin instance configuration values
 * 
 * These defaults are used as the base layer when no theme or plugin-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (plugin config) (highest priority)
 * 2. Built-in theme (theme.commonStyles[pluginType])
 * 3. Default values (lowest priority, this file)
 */
export const pluginDefaults: Partial<PluginInstanceConfig> = {
  // Plugin identification
  id: '', // Required, no default
  type: undefined, // Deprecated: Use pluginId for theme styling instead
  pluginId: '', // Required, no default
  version: undefined,
  
  // Plugin position defaults (position is required, so we don't set a default here)
  // Instead, defaults are handled in getPluginStyle
  position: undefined,
  
  // Data binding and source
  dataBinding: undefined,
  dataSource: undefined,
  
  // Plugin configuration
  config: undefined,
  
  // Plugin styles
  styles: undefined,
  
  // Cross-page configuration
  crossPage: undefined,
  
  // Interactions
  interactions: undefined,
  
  // Visibility conditions
  visibility: undefined,
  
  // Event handlers
  events: undefined,
  onEvent: undefined,
};

/**
 * Default plugin position configuration
 * Note: PluginPosition doesn't have zIndex, it's handled separately
 */
export const pluginPositionDefaults = {
  zIndex: 10, // Default z-index for plugins
  // Grid positioning defaults (no default values, must be specified)
  gridColumn: undefined,
  gridRow: undefined,
  // Absolute positioning defaults (no default values, must be specified)
  top: undefined,
  left: undefined,
  right: undefined,
  bottom: undefined,
  width: undefined,
  height: undefined,
  // Legacy x,y,w,h positioning (no default values, must be specified)
  x: undefined,
  y: undefined,
  w: undefined,
  h: undefined,
};

/**
 * Default plugin container style
 */
export const pluginContainerDefaults = {
  minWidth: 0,
  minHeight: '100px',
  position: 'relative' as 'relative' | 'absolute' | 'fixed' | 'static',
  zIndex: 10,
  pointerEvents: 'auto' as 'auto' | 'none',
  display: undefined as string | undefined, // Will be set based on plugin type
  width: undefined as string | number | undefined,
  height: undefined as string | number | undefined,
};

