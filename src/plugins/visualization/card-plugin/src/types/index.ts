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
  
  // Styling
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
  
  // Data mapping with transformations (same as echarts plugin)
  dataMapping?: Array<{
    sourceField: string;
    targetField: string;
    transformation?: {
      type: 'direct' | 'format' | 'custom';
      config?: any;
    };
  }>;
}

export default CardConfig;

