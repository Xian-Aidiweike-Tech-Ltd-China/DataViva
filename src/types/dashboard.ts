export interface InnerShadowSide {
  size?: number;
  blur?: number;
  spread?: number;
  color?: string;
}

export interface InnerShadowConfig {
  top?: InnerShadowSide;
  bottom?: InnerShadowSide;
  left?: InnerShadowSide;
  right?: InnerShadowSide;
}

export interface DashboardContainerConfig {
  /** Inner shadow configuration */
  innerShadow?: InnerShadowConfig;
  
  /** 
   * Background color, gradient, or SVG
   * Supports:
   * - String: CSS color value, SVG data URI (data:image/svg+xml;base64,...), or SVG URL
   * - Object: Complex background with color, gradient, image (supports SVG URLs)
   * Examples:
   * - "#ffffff" (color)
   * - "data:image/svg+xml;base64,PHN2Zy..." (SVG data URI)
   * - { image: { url: "data:image/svg+xml;utf8,<svg>...</svg>" } } (SVG in object)
   */
  background?: string | {
    color?: string;
    gradient?: {
      type: 'linear' | 'radial';
      colors: string[];
      angle?: number;
      position?: string;
    };
    image?: {
      /** Image URL, supports regular images and SVG (including data URIs) */
      url: string;
      size?: string;
      position?: string;
      repeat?: string;
    };
    blur?: number;
    opacity?: number;
  };
  
  /** Padding */
  padding?: string | number;
  
  /** Margin */
  margin?: string | number;
  
  /** 
   * Border configuration
   * Supports:
   * - Standard border: width, color, style, radius
   * - SVG border: Use borderImage property for SVG borders (supports SVG URLs and data URIs)
   */
  border?: {
    width?: string | number;
    /** Border color (CSS color value) */
    color?: string;
    radius?: number;
    style?: string;
    /** Border image (supports SVG URLs and data URIs like data:image/svg+xml;base64,...) */
    image?: string;
  };
  
  /** Border radius */
  borderRadius?: string | number;
  
  /** Box shadow (outer shadow) */
  boxShadow?: string;
  
  /** Overflow behavior */
  overflow?: 'visible' | 'hidden' | 'scroll' | 'auto';
  
  /** Overflow X */
  overflowX?: 'visible' | 'hidden' | 'scroll' | 'auto';
  
  /** Overflow Y */
  overflowY?: 'visible' | 'hidden' | 'scroll' | 'auto';
  
  /** Width */
  width?: string | number;
  
  /** Height */
  height?: string | number;
  
  /** Min width */
  minWidth?: string | number;
  
  /** Min height */
  minHeight?: string | number;
  
  /** Max width */
  maxWidth?: string | number;
  
  /** Max height */
  maxHeight?: string | number;
  
  /** Position */
  position?: 'static' | 'relative' | 'absolute' | 'fixed' | 'sticky';
  
  /** Z-index */
  zIndex?: number;
  
  /** Custom styles */
  styles?: Record<string, any>;
}

export interface DashboardConfig {
  version: string;
  metadata: DashboardMetadata;
  /** Navigation is optional; when omitted the first page is used by default */
  navigation?: NavigationConfig;
  pages: PageConfig[];
  /**
   * Reusable component/plugin node templates that can be referenced via { "$ref": "#/sharedComponents/<id>" }.
   * Supports:
   * - Object map: { "myId": { ...nodeTemplate } }
   * - Array form: [ { "id": "myId", ...nodeTemplate } ] (will be normalized by loader)
   */
  sharedComponents?: Record<string, Record<string, any>> | Array<Record<string, any> & { id: string }>;
  /** Global page-level items rendered on every page (prepended to page.children). */
  globalChildren?: Array<PluginInstanceConfig & { type?: 'plugin' }>;
  sharedDataSources?: DataSourceConfig[];
  dataSources?: Record<string, DataSourceConfig>; // Enhanced data sources section
  globalInteractions?: InteractionRule[];
  theme?: ThemeConfig;
  permissions?: PermissionConfig;
  header?: HeaderConfig;
  globalBackground?: BackgroundConfig;
  /** Global modals that are not tied to any page (e.g. opened from globalBackground GIS entities). */
  modals?: GlobalModalConfig[];
  /** Dashboard container configuration - supports innerShadow and other container styles */
  container?: DashboardContainerConfig;
  /** Legacy: innerShadow at root level (deprecated, use container.innerShadow instead) */
  innerShadow?: InnerShadowConfig;
}

export interface GlobalModalConfig {
  id: string;
  pluginId: 'modal' | string;
  pluginType?: PluginType;
  config?: Record<string, any>;
  dataBinding?: DataBindingConfig;
  dataSource?: DataSourceConfig;
  styles?: Record<string, any>;
}

export interface DashboardMetadata {
  title: string;
  description?: string;
  createdAt: string;
  updatedAt?: string;
  author?: string;
  tags?: string[];
}

export interface CustomNavigationButton {
  id: string;
  label: string;
  icon?: string;
  action: 'navigate' | 'custom';
  target?: string; // page ID for navigate action
  customHandler?: string; // custom event to emit
  disabled?: boolean;
  tooltip?: string;
        style?: {
          color?: string;
          textColor?: string;
          borderColor?: string;
          padding?: string | number;
          fontSize?: string | number;
          fontWeight?: string | number;
          borderRadius?: string | number;
          boxShadow?: string;
        };
}

export interface NavigationConfig {
  type: 'tabs' | 'sidebar' | 'breadcrumb' | 'dropdown' | 'none' | 'buttons' | 'button' | 'tab' | 'custom';
  position?:
    | 'none'
    | 'top'
    | 'bottom'
    | 'top-center'
    | 'bottom-center'
    | 'top-left'
    | 'top-right'
    | 'bottom-left'
    | 'bottom-right'
    | 'left'
    | 'right'
    | 'left-center'
    | 'right-center'
    | UnifiedPosition;
  /**
   * Optional default page id. When omitted or empty, the first page is used.
   */
  defaultPage?: string;
  /** Optional width of navigation container */
  width?: string | number;
  /** Optional height of navigation container */
  height?: string | number;
  persistState?: boolean;
  animation?: NavigationAnimation;
  alignment?: {
    horizontal?: 'left' | 'center' | 'right' | 'space-between' | 'space-around' | 'space-evenly' | 'stretch';
    vertical?: 'top' | 'center' | 'bottom' | 'stretch';
    gap?: string | number;
    wrap?: boolean;
  };
  customButtons?: CustomNavigationButton[];
  customContent?: string; // HTML string for custom type
  /**
   * Whether to mark the current page button as active for custom navigation.
   * When false, no 'active' class is added and active styles are not applied.
   */
  customButtonActiveEnabled?: boolean;
  buttonStyle?: {
    size?: 'tiny' | 'small' | 'medium' | 'large';
    type?: 'primary' | 'default' | 'tertiary' | 'info' | 'success' | 'warning' | 'error';
    variant?: 'default' | 'dashed' | 'text';
    shape?: 'round' | 'square' | 'circle';
    color?: string;
    activeColor?: string;
    textColor?: string;
    activeTextColor?: string;
    borderColor?: string;
    activeBorderColor?: string;
    backgroundImage?: string;
    backgroundSize?: string;
    backgroundPosition?: string;
    backgroundRepeat?: string;
    activeBackgroundImage?: string;
    activeBackgroundSize?: string;
    activeBackgroundPosition?: string;
    activeBackgroundRepeat?: string;
    padding?: string | number;
    fontSize?: string | number;
    fontWeight?: string | number;
    borderRadius?: string | number;
    boxShadow?: string;
    activeBoxShadow?: string;
    hover?: {
      backgroundColor?: string;
      backgroundImage?: string;
      backgroundSize?: string;
      backgroundPosition?: string;
      backgroundRepeat?: string;
      textColor?: string;
      borderColor?: string;
      boxShadow?: string;
      transform?: string;
      opacity?: string | number;
    };
  };
  tabStyle?: {
    type?: 'line' | 'card' | 'segment';
    size?: 'small' | 'medium' | 'large';
    backgroundImage?: string;
    backgroundSize?: string;
    backgroundPosition?: string;
    backgroundRepeat?: string;
    activeBackgroundImage?: string;
    activeBackgroundSize?: string;
    activeBackgroundPosition?: string;
    activeBackgroundRepeat?: string;
    hover?: {
      backgroundImage?: string;
      backgroundSize?: string;
      backgroundPosition?: string;
      backgroundRepeat?: string;
    };
    color?: string;
    activeColor?: string;
    textColor?: string;
    activeTextColor?: string;
    borderColor?: string;
    activeBorderColor?: string;
    padding?: string | number;
    fontSize?: string | number;
    fontWeight?: string | number;
    borderRadius?: string | number;
  };
  /**
   * Extra CSS styles for the tabs container wrapper (the element that wraps Naive UI tabs).
   * Useful for setting a container background while keeping tabs themselves styled via tabStyle.
   */
  tabContainerStyle?: Record<string, any>;
  /** 
   * Background color, gradient, or SVG
   * Supports:
   * - String: CSS color value, SVG data URI (data:image/svg+xml;base64,...), or SVG URL
   * - BackgroundConfig: Complex background configuration (supports SVG in containerStyle.backgroundImage or image.url)
   * Same as globalBackground and page.background for consistency
   */
  background?: BackgroundConfig | string;
  /** 
   * Border configuration
   * Supports:
   * - Standard border: width, color, radius
   * - SVG border: Use borderImage property for SVG borders (supports SVG URLs and data URIs)
   */
  border?: {
    width?: string | number;
    /** Border color (CSS color value) */
    color?: string;
    radius?: number | string;
    /** Border image (supports SVG URLs and data URIs like data:image/svg+xml;base64,...) */
    image?: string;
  };
  padding?: string | number;
  styles?: Record<string, any>; // Custom styles for navigation container
}

export interface NavigationAnimation {
  /** Animation type for page transitions */
  type?: 'slide' | 'fade' | 'zoom' | 'none';
  /** Animation duration in milliseconds */
  duration?: number;
  /** Animation timing function (easing) */
  easing?: 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'linear' | string;
  /** Animation delay in milliseconds */
  delay?: number;
  /** 
   * Animation for button/tab hover state
   * Example: { property: 'all', duration: 200, easing: 'ease' }
   */
  hover?: {
    property?: string | string[];
    duration?: number;
    easing?: string;
    delay?: number;
  };
  /** 
   * Animation for button/tab active state
   * Example: { property: 'transform', duration: 100, easing: 'ease-out' }
   */
  active?: {
    property?: string | string[];
    duration?: number;
    easing?: string;
    delay?: number;
  };
  /** 
   * Animation for button/tab focus state
   * Example: { property: 'box-shadow', duration: 200, easing: 'ease' }
   */
  focus?: {
    property?: string | string[];
    duration?: number;
    easing?: string;
    delay?: number;
  };
  /** 
   * Animation for button/tab state changes (active/inactive)
   * Example: { property: 'background-color', duration: 300, easing: 'ease-in-out' }
   */
  stateChange?: {
    property?: string | string[];
    duration?: number;
    easing?: string;
    delay?: number;
  };
}

export interface PageConfig {
  id: string;
  title?: string;
  description?: string;
  showTitle?: boolean;
  showDescription?: boolean;
  icon?: string;
  order?: number;
  hidden?: boolean;
  roles?: string[];
  layout?: LayoutConfig;
  /**
   * Page plugin list.
   * Use `children`.
   */
  children?: Array<PluginInstanceConfig & { type?: 'plugin' }>;
  /** 
   * Page background configuration
   * Supports:
   * - String: CSS color value, SVG data URI (data:image/svg+xml;base64,...), or SVG URL
   * - BackgroundConfig: Complex background configuration (supports SVG in containerStyle.backgroundImage or image.url)
   */
  background?: BackgroundConfig | string;
  header?: HeaderConfig;
  navigation?: PageNavigationConfig;
  dataSources?: DataSourceConfig[];
  interactions?: InteractionRule[];
  styles?: StyleConfig;
  /** Optional page title position (grid/absolute) */
  titlePosition?: UnifiedPosition;
  transition?: PageTransition;
  cache?: PageCacheConfig;
  innerShadow?: InnerShadowConfig;
}

// Unified positioning interface for all dashboard elements
export interface UnifiedPosition {
  // Position type (for editor use, not used in actual positioning logic)
  type?: 'grid' | 'absolute';
  
  // Grid-based positioning (preferred)
  gridColumn?: {
    start?: number;
    end?: number;
    span?: number;
  };
  gridRow?: {
    start?: number;
    end?: number;
    span?: number;
  };
  
  // Fallback pixel-based positioning
  top?: string | number;
  left?: string | number;
  right?: string | number;
  bottom?: string | number;
  width?: string | number;
  height?: string | number;
  
  // Z-index for layering
  zIndex?: number;
  
  // CSS transform
  transform?: string;
}

/**
 * Header section configuration for left, center, and right parts
 * Each section can have its own layout (grid, flex, or absolute) and children
 */
export interface HeaderSection {
  // Layout type: grid, flex, or absolute
  layout?: 'grid' | 'flex' | 'absolute';
  
  // Grid configuration (when layout === 'grid')
  gridColumns?: number;
  gridRows?: number;
  gap?: string | number;
  
  // Flex configuration (when layout === 'flex')
  flexDirection?: 'row' | 'column';
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
  alignItems?: 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline';
  flexWrap?: 'nowrap' | 'wrap' | 'wrap-reverse';
  
  // Absolute positioning (when layout === 'absolute')
  position?: UnifiedPosition;
  
  /**
   * Section items.
   * Use `children`.
   */
  children?: Array<
    | (PluginInstanceConfig & { type?: 'plugin' })
    | {
        type: 'component';
        id: string;
        componentId: string;
        config?: Record<string, any>;
        styles?: Record<string, any>;
        children?: Array<
          | (PluginInstanceConfig & { type?: 'plugin' })
          | {
              type: 'component';
              id: string;
              componentId: string;
              config?: Record<string, any>;
              styles?: Record<string, any>;
            }
        >;
      }
  >;
  height?: string | number;
  margin?: string | number;
  marginLeft?: string | number;
  marginRight?: string | number;
  marginTop?: string | number;
  // Section-specific styling
  style?: Record<string, any>;
  width?: string | number;
  marginBottom?: string | number;
  padding?: string | number;
  paddingLeft?: string | number;
  paddingRight?: string | number;
  paddingTop?: string | number;
  paddingBottom?: string | number;
  /** 
   * Background color, gradient, or SVG
   * Supports:
   * - String: CSS color value, SVG data URI (data:image/svg+xml;base64,...), or SVG URL
   * - Object: Complex background with color, gradient, image (supports SVG URLs)
   */
  background?: string | {
    color?: string;
    gradient?: {
      type: 'linear' | 'radial';
      colors: string[];
      angle?: number;
      position?: string;
    };
    image?: {
      /** Image URL, supports regular images and SVG (including data URIs) */
      url: string;
      size?: string;
      position?: string;
      repeat?: string;
    };
    blur?: number;
    opacity?: number;
  };
  /** 
   * Border configuration
   * Supports:
   * - Standard border: width, color, radius
   * - SVG border: Use borderImage property for SVG borders (supports SVG URLs and data URIs)
   */
  border?: {
    width?: string | number;
    /** Border color (CSS color value) */
    color?: string;
    radius?: number;
    /** Border image (supports SVG URLs and data URIs like data:image/svg+xml;base64,...) */
    image?: string;
  };
}

export interface HeaderConfig {
  title?: string;
  description?: string;
  logo?: {
    /** 
     * Logo image source URL
     * Supports regular images and SVG (including data URIs like data:image/svg+xml;base64,...)
     */
    src: string;
    alt?: string;
    width?: string | number;
    height?: string | number;
    position?: UnifiedPosition | 'center' | 'left' | 'right' | 'top' | 'bottom' | 'top-center' | 'top-left' | 'top-right' | 'bottom-center' | 'bottom-left' | 'bottom-right';
    style?: {
      width?: string | number;
      height?: string | number;
      maxWidth?: string | number;
      maxHeight?: string | number;
      objectFit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down';
      margin?: string;
      marginLeft?: string | number;
      marginRight?: string | number;
      marginTop?: string | number;
      marginBottom?: string | number;
      padding?: string;
      paddingLeft?: string | number;
      paddingRight?: string | number;
      paddingTop?: string | number;
      paddingBottom?: string | number;
      opacity?: number;
      filter?: string;
      transform?: string;
    };
  };
  position?: UnifiedPosition;
  // Independent positioning for title, description, logo, and children
  // Supports both UnifiedPosition object and string keywords: 'center', 'left', 'right', 'top', 'bottom', 
  // 'top-center', 'top-left', 'top-right', 'bottom-center', 'bottom-left', 'bottom-right'
  titlePosition?: UnifiedPosition | 'center' | 'left' | 'right' | 'top' | 'bottom' | 'top-center' | 'top-left' | 'top-right' | 'bottom-center' | 'bottom-left' | 'bottom-right';
  descriptionPosition?: UnifiedPosition | 'center' | 'left' | 'right' | 'top' | 'bottom' | 'top-center' | 'top-left' | 'top-right' | 'bottom-center' | 'bottom-left' | 'bottom-right';
  titleAlignment?: {
    horizontal?: 'left' | 'center' | 'right';
    vertical?: 'top' | 'center' | 'bottom';
  };
  titleStyle?: {
    fontSize?: string;
    fontWeight?: string | number;
    color?: string;
    textAlign?: 'left' | 'center' | 'right' | 'justify';
    margin?: string;
    lineHeight?: string | number;
    fontFamily?: string;
    textShadow?: string;
    letterSpacing?: string;
  };
  descriptionStyle?: {
    fontSize?: string;
    fontWeight?: string | number;
    color?: string;
    textAlign?: 'left' | 'center' | 'right' | 'justify';
    margin?: string;
    lineHeight?: string | number;
    fontFamily?: string;
    opacity?: number;
  };
  background?: string | {
    color?: string;
    gradient?: {
      type: 'linear' | 'radial';
      colors: string[];
      angle?: number;
      position?: string;
    };
    image?: {
      url: string;
      size?: string;
      position?: string;
      repeat?: string;
    };
    pattern?: {
      type: 'grid' | 'dots';
      color?: string;
      size?: number;
    };
    blur?: number;
    opacity?: number;
  };
  /** 
   * Border configuration
   * Supports:
   * - Standard border: width, color, radius
   * - SVG border: Use borderImage property for SVG borders (supports SVG URLs and data URIs)
   */
  border?: {
    width?: string | number;
    /** Border color (CSS color value) */
    color?: string;
    radius?: number;
    /** Border image (supports SVG URLs and data URIs like data:image/svg+xml;base64,...) */
    image?: string;
  };
  padding?: string | number;
  /** Margin for header container */
  margin?: string | number;
  marginTop?: string | number;
  marginLeft?: string | number;
  marginRight?: string | number;
  marginBottom?: string | number;
  // Width of the header
  width?: string | number;
  // Height of the header
  height?: string | number;
  // Grid configuration for children layout (legacy, used when sections is not defined)
  gridColumns?: number;
  gridRows?: number;
  gap?: string | number;
  // Children elements (plugins/components) that can be positioned in grid or absolute way (legacy, used when sections is not defined)
  children?: Array<
    | (PluginInstanceConfig & { type?: 'plugin' })
    | {
        type: 'component';
        id: string;
        componentId: string;
        config?: Record<string, any>;
        styles?: Record<string, any>;
        children?: Array<
          | (PluginInstanceConfig & { type?: 'plugin' })
          | {
              type: 'component';
              id: string;
              componentId: string;
              config?: Record<string, any>;
              styles?: Record<string, any>;
            }
        >;
      }
  >;
  // New: Three-section structure (left, center, right)
  // When sections is defined, it takes priority over children, logo, titlePosition, etc.
  sections?: {
    left?: HeaderSection;
    center?: HeaderSection;
    right?: HeaderSection;
  };
  // Additional styling properties
  backdropFilter?: string;
  /** 
   * Border bottom (CSS border-bottom value)
   * Supports SVG borders via borderImage property
   */
  borderBottom?: string;
  /** 
   * Border image (CSS border-image value)
   * Supports SVG URLs and data URIs (data:image/svg+xml;base64,...)
   * Example: url('data:image/svg+xml;base64,...') 1
   */
  borderImage?: string;
  boxShadow?: string;
  borderRadius?: string;
  // Z-index for layering
  zIndex?: number;
  /** 
   * Custom CSS styles for the header container. Allows arbitrary CSS properties for advanced styling.
   * Supports any CSS property for complete control over header appearance.
   */
  styles?: Record<string, any>;
}

export interface PageNavigationConfig {
  position?: UnifiedPosition;
  background?: {
    color?: string;
    blur?: number;
  };
  /** 
   * Border configuration
   * Supports:
   * - Standard border: width, color, radius
   * - SVG border: Use borderImage property for SVG borders (supports SVG URLs and data URIs)
   */
  border?: {
    width?: string | number;
    /** Border color (CSS color value) */
    color?: string;
    radius?: number;
    /** Border image (supports SVG URLs and data URIs like data:image/svg+xml;base64,...) */
    image?: string;
  };
  padding?: string | number;
}

export interface LayoutConfig {
  type: 'grid' | 'flex' | 'freeform' | 'responsive' | 'css-grid';
  gridColumns?: number;
  gridRows?: number;
  gap?: number;
  showGrid?: boolean;
  gridColor?: string;
  padding?: string | number;
  breakpoints?: Breakpoints;
  responsive?: ResponsiveConfig;
  // Flex layout properties
  direction?: 'row' | 'column';
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
  alignItems?: 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline';
  wrap?: 'nowrap' | 'wrap' | 'wrap-reverse';
}

export interface Breakpoints {
  xs?: number;
  sm?: number;
  md?: number;
  lg?: number;
  xl?: number;
  xxl?: number;
}

export interface ResponsiveConfig {
  enabled: boolean;
  mobileFirst: boolean;
}

export interface PluginEventHandlers {
  onClick?: string;
  onHover?: string;
  onDataUpdate?: string;
  onError?: string;
  onRender?: string;
  onResize?: string;
  [key: string]: string | undefined; // Allow custom event handlers
}

export interface PluginInstanceConfig {
  id: string;
  /**
   * Optional plugin type for theme styling.
   * If not specified, pluginId will be used instead.
   * @deprecated This field is deprecated. Use pluginId for theme styling instead.
   */
  type?: 'plugin';
  /**
   * Plugin category/type (legacy `type` values like 'navigation', 'visualization', 'control').
   */
  pluginType?: PluginType;
  pluginId: string;
  version?: string;
  position: PluginPosition;
  /**
   * Plugin width. Can be configured here, in styles, or in position.
   * Priority: root level > styles > position
   */
  width?: string | number;
  /**
   * Plugin height. Can be configured here, in styles, or in position.
   * Priority: root level > styles > position
   */
  height?: string | number;
  /**
   * Plugin z-index for layering. Can be configured here, in styles, or in position.
   * Priority: root level > styles > position
   */
  zIndex?: number;
  /**
   * Plugin field pointers/encoding (preferred name, placed at plugin node level, outside config).
   * Examples: echarts { xField, yField, seriesField }, table { rowsField }.
   */
  fieldMapping?: Record<string, any>;
  /** Dataset-level transforms (preferred name) at plugin node level */
  transforms?: any[];
  /**
   * Legacy name: plugin data format pointers.
   */
  dataFormat?: Record<string, any>;
  /** Legacy name: dataset-level transforms (mapping pipeline) at plugin node level */
  dataMapping?: any[];
  dataBinding?: DataBindingConfig;
  dataSource?: DataSourceConfig;
  config?: Record<string, any>;
  styles?: Record<string, any>;
  crossPage?: CrossPageConfig;
  interactions?: PluginInteractions;
  visibility?: VisibilityConfig;
  events?: PluginEventHandlers;
  onEvent?: Record<string, string>; // Map of event names to handler event names
}

/**
 * Plugin type definition
 * 
 * Base types are predefined for common plugin categories, but developers can
 * extend this with custom types. The system accepts any string value, allowing
 * third-party developers to create new plugin types without modifying core code.
 * 
 * Predefined types:
 * - 'chart' - Chart/visualization plugins (ECharts, etc.)
 * - 'map' - Map/GIS plugins (Cesium, etc.)
 * - 'table' - Table/data grid plugins
 * - 'kpi' - KPI/metric display plugins
 * - 'ai-insight' - AI-powered insight plugins
 * - 'vr-scene' - VR/3D scene plugins
 * - 'control' - Control/interaction plugins
 * - 'navigation' - Navigation plugins
 * - 'static' - Static content plugins
 * - 'visualization' - General visualization plugins
 * - 'container' - Container/panel plugins
 * - 'data-source' - Data source plugins
 * 
 * Custom types: Developers can use any string value for custom plugin types
 * (e.g., 'custom-widget', 'my-custom-plugin', etc.)
 */
export type PluginType = 
  | 'chart' 
  | 'map' 
  | 'table' 
  | 'kpi' 
  | 'ai-insight' 
  | 'vr-scene' 
  | 'control' 
  | 'navigation' 
  | 'static' 
  | 'visualization' 
  | 'container' 
  | 'data-source'
  | string; // Allow custom plugin types for third-party developers

export interface PluginPosition {
  // Grid-based positioning (preferred)
  gridColumn?: {
    start?: number;
    end?: number;
    span?: number;
  };
  gridRow?: {
    start?: number;
    end?: number;
    span?: number;
  };
  
  // Legacy grid coordinates (for backward compatibility)
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  
  // Size constraints
  minW?: number;
  minH?: number;
  maxW?: number;
  maxH?: number;
  static?: boolean;
}

export interface DataBindingConfig {
  sourceId: string;
  scope: 'page' | 'global' | 'session';
  query?: Record<string, any>;
  transformations?: TransformationRule[];
  refreshStrategy?: RefreshStrategy;
}

export interface TransformationRule {
  type: string;
  config: Record<string, any>;
}

export interface RefreshStrategy {
  onPageLoad: boolean;
  onInterval?: number;
  onEvent?: string;
}

export interface CrossPageConfig {
  sharedState: boolean;
  persistData: boolean;
  syncAcrossPages?: string[];
}

export interface PluginInteractions {
  onClick?: InteractionAction;
  onHover?: InteractionAction;
  onDataUpdate?: InteractionAction;
  onPageChange?: InteractionAction;
  crossPage?: CrossPageInteraction[];
}

export interface InteractionAction {
  type: 'filter' | 'highlight' | 'navigate' | 'modal' | 'api-call' | 'pageChange' | 'dataRefresh';
  target?: string;
  targetPage?: string;
  parameters?: Record<string, any>;
  animation?: string;
}

export interface CrossPageInteraction {
  targetPage: string;
  action: InteractionAction;
}

export interface VisibilityConfig {
  conditions: VisibilityCondition[];
  animation?: string;
}

export interface VisibilityCondition {
  type: 'role' | 'data' | 'time' | 'device';
  expression: string;
}

export interface DataSourceConfig {
  id: string;
  type: 'http' | 'websocket' | 'database' | 'file' | 'mock' | 'hybrid';
  scope?: 'global' | 'page' | 'session';
  endpoint?: string;
  endpoints?: Record<string, string>;
  dataField?: string;
  /** Optional data-preparation steps applied to this data source output */
  dataPreparations?: Array<{
    pluginId?: string;
    /** Alias for pluginId for backward/looser JSON authoring */
    plugin?: string;
    enabled?: boolean;
    config?: any;
  }>;
  authentication?: Record<string, any>;
  enableRefresh?: boolean;
  refreshInterval?: number;
  cache?: CacheConfig;
  pageSpecific?: Record<string, PageSpecificConfig>;
  // Enhanced schema support
  dataSchema?: any;
  dataMapping?: {
    // Simple field mappings (backward compatible)
    xField?: string;
    yField?: string;
    nameField?: string;
    valueField?: string;
    timestampField?: string;
    coordinateFields?: string[];
    // Advanced custom mappings with transformations
    customMappings?: Array<{
      sourceField: string; // Supports dot notation and array indices (e.g., "materials[0].data")
      targetField: string; // Supports dot notation and array indices
      transformation?: {
        type: 'direct' | 'scale' | 'format' | 'filter' | 'aggregate' | 'custom';
        id?: string; // For 'custom' type: transformation ID (e.g., 'expression' for JSONata)
        config?: any; // Transformation-specific configuration
      };
    }>;
  };
  validation?: {
    minDataPoints?: number;
    maxDataPoints?: number;
    requiredFields?: string[];
  };
}

export interface CacheConfig {
  enabled: boolean;
  strategy?: string;
  maxAge?: number;
}

export interface PageSpecificConfig {
  query: Record<string, any>;
  transformations: TransformationRule[];
}

export interface InteractionRule {
  id: string;
  type: 'pageNavigation' | 'dataSync' | 'stateSharing' | 'eventForwarding';
  source: InteractionSource;
  target: InteractionTarget;
  conditions?: any[];
  persist?: boolean;
}

export interface InteractionSource {
  page?: string;
  plugin?: string;
  event: string;
}

export interface InteractionTarget {
  page?: string;
  plugin?: string;
  action: string;
}

export interface ThemeConfig {
  name: string;
  /**
   * Optional inheritance chain, pointing to built-in theme IDs or theme file URLs
   */
  extends?: string | string[];
  inherit?: boolean;
  variables?: Record<string, any>;
  tokens?: {
    colors?: Record<string, string>;
    spacing?: Record<string, string>;
    typography?: {
      fontSizes?: Record<string, string>;
      fontWeights?: Record<string, string | number>;
    };
  };
  commonStyles?: {
    panel?: Record<string, any>;
    header?: Record<string, any>;
    navigation?: Record<string, any>;
    content?: Record<string, any>;
    table?: Record<string, any>;
    [key: string]: any;
  };
  backgrounds?: Record<string, any>;
}

export interface PermissionConfig {
  roles: Record<string, string[]>;
}

export interface StyleConfig {
  [key: string]: any;
}

export interface PageTransition {
  effect: 'fade' | 'slide-left' | 'slide-right' | 'zoom' | 'none';
  duration: number;
}

export interface DecorativePanel {
  id: string;
  position: UnifiedPosition;
  styles?: {
    backgroundColor?: string;
    backgroundImage?: string;
    backgroundGradient?: {
      type: 'linear' | 'radial';
      colors: string[];
      angle?: number;
      position?: string;
    };
    /** 
     * Border (CSS border value)
     * For SVG borders, use borderImage property or SVG data URI in border value
     * Supports SVG data URIs: data:image/svg+xml;base64,...
     */
    border?: string;
    borderRadius?: string;
    opacity?: number;
    backdropFilter?: string;
    boxShadow?: string;
    transform?: string;
    zIndex?: number;
  };
  content?: {
    type: 'text' | 'icon' | 'image' | 'html';
    /** 
     * Content value
     * For 'image' type: Image URL, supports regular images and SVG (including data URIs like data:image/svg+xml;base64,...)
     */
    value?: string;
    html?: string;
  };
}

export interface BackgroundConfig {
  type: 'map' | 'image' | 'video' | 'solid' | 'gradient';
  pluginId?: string;
  version?: string;
  blur?: number;
  config?: Record<string, any>;
  styles?: Record<string, any>;
  decorativePanels?: DecorativePanel[];
  /** Root-level color property (for solid backgrounds) */
  color?: string;
  
  /** Container style configuration for the background layer */
  containerStyle?: {
    /** Position */
    position?: 'absolute' | 'fixed' | 'relative' | 'static';
    
    /** Top position */
    top?: string | number;
    
    /** Left position */
    left?: string | number;
    
    /** Right position */
    right?: string | number;
    
    /** Bottom position */
    bottom?: string | number;
    
    /** Width */
    width?: string | number;
    
    /** Height */
    height?: string | number;
    
    /** Z-index */
    zIndex?: number;
    
    /** Pointer events */
    pointerEvents?: 'auto' | 'none';
    
    /** Opacity */
    opacity?: number;
    
    /** Background color (for non-plugin backgrounds) */
    backgroundColor?: string;
    
    /** 
   * Background image (for non-plugin backgrounds)
   * Supports regular images and SVG (including data URIs like data:image/svg+xml;base64,...)
   */
    backgroundImage?: string;
    
    /** Background size */
    backgroundSize?: string;
    
    /** Background position */
    backgroundPosition?: string;
    
    /** Background repeat */
    backgroundRepeat?: string;
    
    /** Background attachment */
    backgroundAttachment?: 'scroll' | 'fixed' | 'local';
    
    /** Overflow */
    overflow?: 'visible' | 'hidden' | 'scroll' | 'auto';
    
    /** Custom styles */
    [key: string]: any;
  };
}

export interface PageCacheConfig {
  enabled: boolean;
  strategy: 'auto' | 'manual' | 'none';
  maxAge?: number;
}

export interface DataFieldSchema {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array' | 'any';
  required?: boolean;
  description?: string;
  format?: string;
  enum?: string[];
  minimum?: number;
  maximum?: number;
  pattern?: string;
  items?: DataFieldSchema; // For array types
}

export interface DataSchemaDefinition {
  type: 'object' | 'array';
  fields?: DataFieldSchema[];
  items?: DataFieldSchema; // For array schemas
  required?: string[];
  description?: string;
  version?: string;
}

export interface DataValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ValidationError {
  field?: string;
  message: string;
  code: string;
  value?: any;
}

export interface ValidationWarning {
  field?: string;
  message: string;
  code: string;
  value?: any;
}

export interface DataMetadata {
  source: string;
  timestamp: number;
  version?: string;
  format?: string;
  encoding?: string;
  size?: number;
  checksum?: string;
  tags?: Record<string, string>;
  [key: string]: any;
}

export interface UnifiedDataResponse {
  // Core data
  data: TypedData;

  // Schema information
  schema?: DataSchemaDefinition;

  // Metadata
  metadata: DataMetadata;

  // Validation results
  validation?: DataValidationResult;

  // Error information
  errors?: string[];

  // Processing information
  transformations?: TransformationRule[];
  cached?: boolean;
  expiresAt?: number;
}

export type TypedData = Record<string, any> | any[];

export interface TransformationExecution {
  transformationType: 'filter' | 'sort' | 'aggregate' | 'map' | 'select' | 'validate' | 'normalize';
  config: Record<string, any>;
  timestamp: number;
  duration?: number;
  success: boolean;
  error?: string;
}
