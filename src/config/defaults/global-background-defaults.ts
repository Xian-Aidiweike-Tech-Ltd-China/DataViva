import type { BackgroundConfig } from '@/types/dashboard';

/**
 * Default global background layer configuration values
 * 
 * These defaults are used as the base layer when no theme or dashboard-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme
 * 3. Default values (lowest priority, this file)
 */
export const globalBackgroundDefaults: Partial<BackgroundConfig> = {
  type: 'solid',
  pluginId: undefined,
  version: undefined,
  config: undefined,
  styles: undefined,
  decorativePanels: undefined,
  containerStyle: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: undefined,
    bottom: undefined,
    width: '100%',
    height: '100%',
    zIndex: 1, // Lowest z-index for global background
    pointerEvents: 'auto',
    opacity: 1,
    backgroundColor: 'transparent',
    backgroundImage: undefined,
    backgroundSize: undefined,
    backgroundPosition: undefined,
    backgroundRepeat: undefined,
    backgroundAttachment: undefined,
    overflow: undefined,
  },
};

