/**
 * Navigation Plugin Type Definitions
 */

export interface NavigationPluginConfig {
  // Navigation type
  type: 'buttons' | 'tabs' | 'sidebar' | 'breadcrumb';
  
  // Pages to navigate between
  pages: Array<{
    id: string;
    title: string;
    icon?: string;
    disabled?: boolean;
  }>;
  
  // Layout configuration
  direction?: 'row' | 'column';
  alignment?: {
    horizontal?: 'left' | 'center' | 'right' | 'space-between' | 'space-around' | 'space-evenly';
    vertical?: 'top' | 'center' | 'bottom' | 'stretch';
  };
  gap?: string;
  wrap?: boolean;
  
  // Styling
  containerStyle?: string;
  
  // Button style
  buttonStyle?: {
    base?: {
      padding?: string;
      fontSize?: string;
      borderRadius?: string;
      border?: string;
      backgroundColor?: string;
      color?: string;
    };
    active?: {
      backgroundColor?: string;
      color?: string;
      borderColor?: string;
    };
  };
  
  // Tab style
  tabStyle?: {
    base?: {
      padding?: string;
      fontSize?: string;
      color?: string;
    };
    active?: {
      color?: string;
      borderColor?: string;
    };
  };
  
  // Sidebar style
  sidebarStyle?: {
    base?: {
      padding?: string;
      fontSize?: string;
      borderRadius?: string;
      color?: string;
    };
    active?: {
      backgroundColor?: string;
      color?: string;
    };
  };
  
  // Breadcrumb style
  breadcrumbStyle?: {
    color?: string;
    activeColor?: string;
    separatorColor?: string;
  };
  
  // Callbacks
  onPageChange?: (pageId: string) => void;
}

export default NavigationPluginConfig;

