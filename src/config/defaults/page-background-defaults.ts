import type { BackgroundConfig } from '@/types/dashboard';

/**
 * Default page-specific background layer configuration values
 * 
 * These defaults are used as the base layer when no theme or page-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (page.background) (highest priority)
 * 2. Built-in theme (theme.commonStyles.pageBackground)
 * 3. Default values (lowest priority, this file)
 * 
 * Note: Page background overlays global background, so it has a higher z-index (2)
 */
export const pageBackgroundDefaults: Partial<BackgroundConfig> = {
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
    zIndex: 2, // Higher than global background (which is 1)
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

