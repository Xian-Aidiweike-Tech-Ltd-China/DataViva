/**
 * Default View Switcher Plugin configuration values
 * 
 * These defaults are used as the base layer when no theme or dashboard-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme (theme.commonStyles.viewSwitcher)
 * 3. Default values (lowest priority, this file)
 */

import type { ViewSwitcherPluginConfig } from '../types';
import { createDefaultsGetter } from '@/utils/config-defaults';

/**
 * Default View Switcher Plugin configuration
 * 
 * This provides base configuration values for all View Switcher plugin properties.
 * These defaults are merged with theme styles and dashboard JSON configuration.
 */
export const DEFAULT_VIEW_SWITCHER_CONFIG: ViewSwitcherPluginConfig = {
  views: [],
  defaultView: undefined,
  buttonGroup: {
    position: 'top',
    orientation: 'horizontal',
    alignment: {
      horizontal: 'center',
      vertical: 'center'
    },
    gap: '8px',
    spacing: '16px',
    wrap: false
  },
  layout: {
    type: 'flex',
    direction: 'column',
    gap: 16
  },
  animation: {
    type: 'fade',
    duration: 300,
    easing: 'ease-in-out'
  }
};

 const _getDefaultViewSwitcherConfig = createDefaultsGetter(DEFAULT_VIEW_SWITCHER_CONFIG);

 export function getDefaultViewSwitcherConfig(
   overrides?: Partial<ViewSwitcherPluginConfig>
 ): ViewSwitcherPluginConfig {
   return _getDefaultViewSwitcherConfig(overrides);
 }

 // Backward-compatible alias
 export const viewSwitcherDefaults: ViewSwitcherPluginConfig = DEFAULT_VIEW_SWITCHER_CONFIG;

/**
 * Additional view switcher internal default values
 */
export const viewSwitcherInternalDefaults = {
  /** Default spacing for button group */
  buttonGroupSpacing: '16px',
} as const;
