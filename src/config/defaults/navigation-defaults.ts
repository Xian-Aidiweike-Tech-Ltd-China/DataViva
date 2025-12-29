import type { NavigationConfig } from '@/types/dashboard';

export const navigationDefaultPaddingByPosition: Record<string, string> = {
  top: '8px',
  bottom: '8px',
  'top-center': '8px',
  'bottom-center': '8px',
  'top-left': '8px',
  'top-right': '8px',
  'bottom-left': '8px',
  'bottom-right': '8px',
  left: '12px',
  right: '12px',
  'left-center': '12px',
  'right-center': '12px',
};

/**
 * Default navigation configuration values
 * 
 * These defaults are used as the base layer when no theme or dashboard-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme
 * 3. Default values (lowest priority, this file)
 */
export const navigationDefaults: Partial<NavigationConfig> = {
  type: 'buttons',
  position: 'top',
  defaultPage: '',
  persistState: false,
  animation: undefined,
  alignment: {
    horizontal: 'center',
    vertical: 'center',
    gap: '8px',
    wrap: false,
  },
  customButtons: undefined,
  customContent: undefined,
  buttonStyle: {
    size: 'small',
    type: 'default',
    variant: 'default',
    shape: 'square',
    color: undefined,
    // Make active state visible by default
    activeColor: 'rgba(24, 160, 88, 0.12)',
    textColor: '#1a202c',
    activeTextColor: '#18a058',
    borderColor: undefined,
    activeBorderColor: '#18a058',
    padding: '8px 16px',
    fontSize: '14px',
    fontWeight: 400,
    borderRadius: '4px',
    boxShadow: undefined,
    activeBoxShadow: undefined,
    hover: undefined,
  },
  tabStyle: {
    type: 'line',
    size: 'medium',
    color: undefined,
    // Make active tab visible by default
    activeColor: 'transparent',
    textColor: '#1a202c',
    activeTextColor: '#18a058',
    borderColor: undefined,
    activeBorderColor: '#18a058',
    padding: undefined,
    fontSize: undefined,
    fontWeight: undefined,
    borderRadius: undefined,
  },
  background: 'transparent',
  border: undefined,
  padding: undefined,
  // Ensure navigation height defaults to auto (not 100%) and width fits content
  styles: {
    height: 'auto',
    width: 'fit-content'
  },
};

