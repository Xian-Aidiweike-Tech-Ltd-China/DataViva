import type { NavigationConfig } from '@/types/dashboard';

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
    activeColor: undefined,
    textColor: undefined,
    activeTextColor: undefined,
    borderColor: undefined,
    activeBorderColor: undefined,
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
    activeColor: undefined,
    textColor: undefined,
    activeTextColor: undefined,
    borderColor: undefined,
    activeBorderColor: undefined,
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

