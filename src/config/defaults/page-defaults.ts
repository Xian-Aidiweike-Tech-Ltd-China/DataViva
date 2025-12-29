import type { PageConfig, InnerShadowConfig, PageTransition } from '@/types/dashboard';

/**
 * Default page configuration values
 * 
 * These defaults are used as the base layer when no theme or page-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (page config) (highest priority)
 * 2. Built-in theme (theme.commonStyles.page)
 * 3. Default values (lowest priority, this file)
 */
export const pageDefaults: Partial<PageConfig> = {
  // Page metadata defaults are handled by required fields (id, title)
  description: undefined,
  icon: undefined,
  order: undefined,
  hidden: false,
  roles: undefined,
  
  // Page container defaults
  innerShadow: undefined,
  
  // Page transition defaults
  transition: undefined,
  
  // Page cache defaults
  cache: undefined,
  
  // Page layout defaults (will be merged with LayoutConfig)
  // Note: layout is optional in PageConfig - if not provided, inherits from global layout
  // Defaults are handled in getPageGridStyle
  
  // Page background defaults (handled by pageBackgroundDefaults)
  background: undefined,
  
  // Page header defaults (handled by headerDefaults, but can be overridden per page)
  header: undefined,
  
  // Page navigation defaults (handled by navigationDefaults, but can be overridden per page)
  navigation: undefined,
  
  // Page children defaults
  children: [],
  
  // Page data sources defaults
  dataSources: undefined,
  
  // Page interactions defaults
  interactions: undefined,
  
  // Page styles defaults
  styles: {
    // Center align text by default for page-level content and page title
    textAlign: 'center',
    titleAlign: 'center'
  },
};

/**
 * Default page container style configuration
 */
export const pageContainerDefaults = {
  innerShadow: undefined as InnerShadowConfig | undefined,
  visibility: 'hidden' as 'visible' | 'hidden',
  transition: undefined as PageTransition | undefined,
  opacity: 1,
  pointerEvents: 'none' as 'auto' | 'none',
  position: 'absolute' as 'absolute' | 'relative' | 'fixed',
  top: 0,
  left: 0,
  width: '100%',
  height: '100vh', // Use viewport height for absolutely positioned containers to ensure proper sizing
  zIndex: 5,
};

/**
 * Default page grid layout configuration
 */
export const pageGridDefaults = {
  gridColumns: 12,
  gridRows: 20,
  gap: '8px',
  padding: '0', // Default padding is 0, but can be configured
  showGrid: false,
  gridColor: 'rgba(100, 140, 255, 0.15)',
  boxSizing: 'border-box' as 'border-box' | 'content-box',
  width: '100%',
  height: '100vh', // Default height is viewport height to ensure grid rows can calculate correctly
  minHeight: '100vh',
};

/**
 * Default page flex layout configuration
 */
export const pageFlexDefaults = {
  minSize: 200, // Default minimum size for flex items (px)
  flexBasis: 'auto', // Default flex-basis ('auto' allows content-based sizing while still flexing)
  defaultDirection: 'row', // Default flex direction
};

