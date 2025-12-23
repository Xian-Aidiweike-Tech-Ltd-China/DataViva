/**
 * Card Plugin Types
 */

export interface CardConfig {
  // Content
  title?: string;
  subtitle?: string;
  value?: string | number;
  description?: string;
  icon?: string;

  background?: {
    type: 'image' | 'svg';
    src?: string;
    svg?: string;
    size?: 'cover' | 'contain' | 'auto' | string;
    position?: string;
    repeat?: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y';
  };
  
  // Layout
  layout?: 'vertical' | 'horizontal' | 'centered' | 'custom';
  alignment?: {
    horizontal?: 'left' | 'center' | 'right';
    vertical?: 'top' | 'center' | 'bottom';
  };
  
  // Element-specific alignments (overrides general alignment)
  iconAlignment?: 'left' | 'center' | 'right' | 'top' | 'top-left' | 'top-center' | 'top-right' | 
                   'bottom' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  titleAlignment?: 'left' | 'center' | 'right' | 'top' | 'top-left' | 'top-center' | 'top-right' | 
                   'bottom' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  valueAlignment?: 'left' | 'center' | 'right' | 'top' | 'top-left' | 'top-center' | 'top-right' | 
                   'bottom' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  
  // Element-specific widths
  iconWidth?: string;
  titleWidth?: string;
  valueWidth?: string;
  descriptionWidth?: string;
  
  // Styling
  styles?: {
    card?: Record<string, any>;
    cardStyles?: Record<string, any>;
    title?: Record<string, any>;
    titleStyles?: Record<string, any>;
    titleWrapper?: Record<string, any>;
    titleWrapperStyles?: Record<string, any>;
    subtitle?: Record<string, any>;
    subtitleStyles?: Record<string, any>;
    value?: Record<string, any>;
    valueStyles?: Record<string, any>;
    description?: Record<string, any>;
    descriptionStyles?: Record<string, any>;
    icon?: Record<string, any>;
    iconStyles?: Record<string, any>;
  };

  cardStyle?: {
    backgroundColor?: string;
    borderRadius?: string;
    border?: string;
    boxShadow?: string;
    padding?: string;
    margin?: string;
    width?: string;
    height?: string;
  };
  
  titleStyle?: Record<string, any>;
  titleWrapperStyle?: Record<string, any>; // For background, border, etc. on title+subtitle wrapper
  subtitleStyle?: Record<string, any>;
  valueStyle?: Record<string, any>;
  descriptionStyle?: Record<string, any>;
  iconStyle?: Record<string, any>;
  
  // Interactions
  clickable?: boolean;
  hoverEffect?: boolean;
  onClick?: string;
  onHover?: string;
  
  // Data binding (legacy - use dataFormat instead)
  dataBinding?: {
    titleField?: string;
    subtitleField?: string;
    valueField?: string;
    descriptionField?: string;
    iconField?: string;
  };
  
  // Data format configuration (same as echarts plugin)
  dataFormat?: {
    nameField?: string;
    valueField?: string;
    subtitleField?: string;
    descriptionField?: string;
    iconField?: string;
  };

  // Preferred name (align with echarts-plugin)
  fieldMapping?: {
    nameField?: string;
    valueField?: string;
    subtitleField?: string;
    descriptionField?: string;
    iconField?: string;
  };
  
  // Data mapping with transformations (same as echarts plugin)
  dataMapping?: Array<{
    sourceField: string;
    targetField: string;
    transformation?: {
      type: 'direct' | 'format' | 'custom';
      config?: any;
    };
  }>;

  // Preferred name (align with echarts-plugin)
  transforms?: Array<{
    sourceField: string;
    targetField: string;
    transformation?: {
      type: 'direct' | 'format' | 'custom';
      config?: any;
    };
  }>;
  
  // Custom tooltip configuration
  tooltip?: {
    enabled?: boolean;
    // Which elements to show tooltip on
    target?: 'value' | 'title' | 'subtitle' | 'description' | 'icon' | 'all';
    // Tooltip content
    content?: string; // Static content
    contentField?: string; // Field name from data to use as content
    // Tooltip positioning
    position?: 'top' | 'bottom' | 'left' | 'right' | 'auto';
    // Tooltip trigger
    trigger?: 'hover' | 'click' | 'focus' | 'always';
    // Display options
    showDelay?: number; // milliseconds
    hideDelay?: number; // milliseconds
    // Styling
    style?: {
      backgroundColor?: string;
      color?: string;
      fontSize?: string;
      fontWeight?: string | number;
      padding?: string;
      borderRadius?: string;
      border?: string;
      boxShadow?: string;
      maxWidth?: string;
      maxHeight?: string;
      zIndex?: number;
    };
    // Animation
    animation?: {
      enabled?: boolean;
      type?: 'fade' | 'slide' | 'scale' | 'none';
      duration?: number; // milliseconds
    };
    // Arrow
    arrow?: {
      enabled?: boolean;
      size?: number; // pixels
      color?: string;
    };
  };
  
  // Data change animation configuration
  dataChangeAnimation?: {
    enabled?: boolean;
    type?: 'fade' | 'slide' | 'pulse' | 'highlight' | 'none';
    duration?: number; // milliseconds
    easing?: 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out';
    target?: 'value' | 'all'; // For cards: 'value' animates only the value field, 'all' animates all fields
    highlightColor?: string; // Highlight color for highlight animation type
  };
  
  // Value formatting configuration
  valueFormat?: {
    type?: 'number' | 'currency' | 'percent' | 'date' | 'custom';
    numberFormat?: {
      minimumFractionDigits?: number;
      maximumFractionDigits?: number;
      useGrouping?: boolean;
      locale?: string;
    };
    currencyFormat?: {
      currency?: string;
      minimumFractionDigits?: number;
      maximumFractionDigits?: number;
      locale?: string;
    };
    percentFormat?: {
      minimumFractionDigits?: number;
      maximumFractionDigits?: number;
      locale?: string;
    };
    dateFormat?: {
      format?: string;
      locale?: string;
      timezone?: string;
    };
    customFormat?: string;
    unit?: string;
    unitPosition?: 'prefix' | 'suffix';
    decimalSeparator?: string;
    thousandsSeparator?: string;
  };
}

export default CardConfig;

