/**
 * View Switcher Plugin Type Definitions
 */

export interface ViewConfig {
  id: string;
  label: string;
  icon?: string;
  disabled?: boolean;
  visible?: boolean;
  plugins?: ChildPluginConfig[];
}

export interface ChildPluginConfig {
  id: string;
  pluginId: string;
  config?: any;
  dataSource?: any;
  // Grid positioning
  gridColumn?: { start: number; end: number };
  gridRow?: { start: number; end: number };
  // Absolute positioning
  absolute?: {
    top?: string | number;
    left?: string | number;
    right?: string | number;
    bottom?: string | number;
    width?: string | number;
    height?: string | number;
    zIndex?: number;
  };
  // Flex positioning (for flex layout)
  flex?: {
    order?: number;
    flex?: string;
    alignSelf?: string;
  };
}

export interface ViewSwitcherButtonGroupConfig {
  // Position of button group relative to view container
  position?: 'top' | 'bottom' | 'left' | 'right' | 'absolute';
  // Absolute positioning (when position is 'absolute')
  absolute?: {
    top?: string | number;
    left?: string | number;
    right?: string | number;
    bottom?: string | number;
    zIndex?: number;
  };
  // Orientation
  orientation?: 'horizontal' | 'vertical';
  // Alignment
  alignment?: {
    horizontal?: 'left' | 'center' | 'right' | 'space-between' | 'space-around' | 'space-evenly';
    vertical?: 'top' | 'center' | 'bottom' | 'stretch';
  };
  // Spacing
  gap?: string | number;
  spacing?: string | number; // Margin between button group and view container
  wrap?: boolean;
  // Styling
  style?: {
    backgroundColor?: string;
    padding?: string;
    margin?: string;
    borderRadius?: string;
    border?: string;
    boxShadow?: string;
  };
  // Button styling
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
    border?: string;
    borderImage?: string;
    padding?: string;
    fontSize?: string;
    fontWeight?: string | number;
    borderRadius?: string;
    boxShadow?: string;
    activeBoxShadow?: string;
    letterSpacing?: string;
    textTransform?: string;
    background?: string;
    backgroundColor?: string;
    transition?: string;
    backdropFilter?: string;
    filter?: string;
    // Hover state styling
    hoverColor?: string;
    hoverTextColor?: string;
    hoverBorderColor?: string;
    // Icon styling
    iconSize?: string | number;
    iconColor?: string;
  };
}

export interface ViewSwitcherLayoutConfig {
  type: 'grid' | 'flex' | 'absolute';
  // Grid layout
  gridColumns?: number;
  gridRows?: number;
  // Flex layout
  direction?: 'row' | 'column';
  justifyContent?: 'start' | 'end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
  alignItems?: 'start' | 'end' | 'center' | 'stretch' | 'baseline';
  // Common
  gap?: number | string;
}

export interface ViewSwitcherPluginConfig {
  // Views configuration
  views: ViewConfig[];
  // Default active view
  defaultView?: string;
  // Button group configuration
  buttonGroup?: ViewSwitcherButtonGroupConfig;
  // Layout configuration for views
  layout?: ViewSwitcherLayoutConfig;
  styles?: {
    containerStyles?: Record<string, any>;
    buttonGroupStyles?: Record<string, any>;
    buttonStyles?: Record<string, any>;
  };
  // Container styling
  containerStyle?: {
    backgroundColor?: string;
    borderRadius?: string;
    border?: string;
    padding?: string;
    margin?: string;
    boxShadow?: string;
  };
  // Animation
  animation?: {
    type?: 'none' | 'fade' | 'slide' | 'zoom';
    duration?: number;
    easing?: string;
  };
  // Event configuration
  events?: {
    onViewChange?: string; // Event name to emit when view changes
  };
}

export default ViewSwitcherPluginConfig;

