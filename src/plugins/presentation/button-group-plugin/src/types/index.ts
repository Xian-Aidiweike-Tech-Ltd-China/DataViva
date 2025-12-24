/**
 * Button Group Plugin Type Definitions
 */

export interface ButtonGroupConfig {
  buttons: ButtonConfig[];
  layout?: ButtonLayout;
  alignment?: ButtonAlignment;
  styles?: {
    containerStyles?: ContainerStyle;
    buttonStyles?: ButtonStyle;
  };
  containerStyle?: ContainerStyle;
  buttonStyle?: ButtonStyle;
  enableActiveState?: boolean;
  activeButtonId?: string;
}

export interface ButtonConfig {
  id: string;
  label: string;
  icon?: string;
  action?: 'event' | 'navigate' | 'custom' | 'callback';
  emitEvent?: string;
  eventName?: string;
  eventData?: any; // Custom data to include in event payload
  target?: string;
  customHandler?: string;
  disabled?: boolean;
  tooltip?: string;
  visible?: boolean;
  buttonStyle?: ButtonStyle;
}

export interface ButtonLayout {
  type: 'horizontal' | 'vertical';
  direction?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  wrap?: boolean;
  gap?: string | number;
}

export interface ButtonAlignment {
  horizontal?: 'left' | 'center' | 'right' | 'space-between' | 'space-around' | 'space-evenly';
  vertical?: 'top' | 'middle' | 'bottom' | 'stretch';
}

export interface ButtonStyle {
  // Naive UI properties
  size?: 'tiny' | 'small' | 'medium' | 'large';
  type?: 'default' | 'tertiary' | 'primary' | 'success' | 'info' | 'warning' | 'error';
  variant?: 'default' | 'dashed' | 'text';
  shape?: 'square' | 'round' | 'circle';
  
  // Custom styling
  color?: string;
  textColor?: string;
  borderColor?: string;
  border?: string;
  borderImage?: string;
  padding?: string;
  fontSize?: string;
  fontWeight?: string | number;
  borderRadius?: string;
  boxShadow?: string;
  letterSpacing?: string;
  textTransform?: string;
  background?: string;
  backgroundColor?: string;
  transition?: string;
  
  // Active/Hover states
  activeColor?: string;
  activeTextColor?: string;
  activeBorderColor?: string;
  activeBoxShadow?: string;
  
  hoverColor?: string;
  hoverTextColor?: string;
  hoverBorderColor?: string;
  
  backdropFilter?: string;
  filter?: string;
  
  // Icon styling
  iconSize?: string | number;
  iconColor?: string;
}

export interface ContainerStyle {
  padding?: string;
  margin?: string;
  backgroundColor?: string;
  border?: string;
  borderRadius?: string;
  boxShadow?: string;
  width?: string;
  height?: string;
  display?: string;
  justifyContent?: string;
  alignItems?: string;
}

export interface ButtonGroupState {
  activeButtonId: string | null;
  buttons: Map<string, ButtonConfig>;
}

