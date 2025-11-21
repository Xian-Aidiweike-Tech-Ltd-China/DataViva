/**
 * Default Panel Plugin configuration values
 * 
 * These defaults are used as the base layer when no theme or dashboard-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme (theme.commonStyles.panel)
 * 3. Default values (lowest priority, this file)
 */

import type { PanelConfig } from '@/plugins/presentation/panel-plugin/src/index';

/**
 * Default Panel Plugin configuration
 * 
 * This provides base configuration values for all Panel plugin properties and styles.
 * These defaults are merged with theme styles and dashboard JSON configuration.
 */
export const panelDefaults: Partial<PanelConfig> = {
  // Basic configuration
  title: 'Panel',
  showHeader: true,
  
  // Background configuration (no default - let theme or dashboard JSON provide it)
  // background: undefined,
  
  // Layout configuration
  layout: {
    type: 'flex' as const,
    direction: 'column' as const,
    gap: 16,
    justifyContent: 'start' as const,
    alignItems: 'start' as const
  },
  
  // Children configuration
  children: [],
  
  // Styling properties
  cardStyle: {
    // No default background - let theme or dashboard JSON provide it
    // background: undefined,
    borderRadius: '4px',
    border: 'none',
    boxShadow: 'none',
    padding: '0',
    margin: '0',
    width: '100%',
    height: '100%',
    overflow: 'hidden'
  },
  
  headerStyle: {
    padding: '12px 16px',
    paddingBottom: '0',
    background: 'transparent',
    borderBottom: 'none',
    fontWeight: '600',
    fontSize: '14px',
    color: 'rgb(31, 34, 37)',
    textAlign: 'left' as const,
    borderRadius: '0'
  },
  
  contentStyle: {
    padding: '20px',
    background: 'transparent',
    color: '#666'
  }
};

