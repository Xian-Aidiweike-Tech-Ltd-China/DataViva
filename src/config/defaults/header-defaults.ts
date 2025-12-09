import type { HeaderConfig } from '@/types/dashboard';

/**
 * Default header configuration values
 * 
 * These defaults are used as the base layer when no theme or dashboard-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme
 * 3. Default values (lowest priority, this file)
 */
export const headerDefaults: HeaderConfig = {
  showTitle: true, // Default: show title (can be overridden by theme or dashboard config)
  showDescription: false, // Default: hide description (can be overridden by theme or dashboard config)
  showLogo: true, // Default: show logo (can be overridden by theme or dashboard config)
  width: undefined, // Default: auto width (based on content)
  height: undefined, // Default: auto height (based on content)
  zIndex: 20, // Default z-index for header layering
  position: undefined, // Default: no specific positioning (spans all columns)
  gridColumns: 12,
  gridRows: 1, // Only used for internal grid layout when header uses grid, not for header height
  gap: '8px',
  padding: '16px 20px',
  background: 'transparent',
  backdropFilter: undefined,
  borderBottom: undefined,
  borderImage: undefined,
  boxShadow: undefined,
  borderRadius: undefined,
  border: undefined,
  titleStyle: {
    fontSize: '24px',
    fontWeight: 600,
    color: '#2d3748', // Deep dark color (matches --color-text-primary)
    textAlign: 'left',
    margin: '0',
    lineHeight: '1.5',
    fontFamily: 'inherit',
    textShadow: undefined,
    letterSpacing: undefined,
  },
  descriptionStyle: {
    fontSize: '14px',
    fontWeight: 400,
    color: '#4a5568', // Dark gray color (matches --color-text-secondary)
    textAlign: 'left',
    margin: '4px 0 0 0',
    lineHeight: '1.5',
    fontFamily: 'inherit',
    opacity: 0.9,
  },
  titleAlignment: {
    horizontal: 'left',
    vertical: 'top',
  },
  logo: {
    src: '',
    alt: 'Logo',
    width: undefined,
    height: undefined,
    position: 'left',
    style: {
      width: undefined,
      height: 'auto',
      maxWidth: undefined,
      maxHeight: '100%',
      objectFit: 'contain',
      margin: undefined,
      padding: undefined,
      opacity: 1,
      filter: undefined,
      transform: undefined,
    },
  },
  titlePosition: undefined,
  descriptionPosition: undefined,
  children: undefined,
  // Default sections configuration (used when sections structure is defined)
  sections: {
    left: {
      layout: 'flex',
      flexDirection: 'row',
      justifyContent: 'flex-start',
      alignItems: 'center',
    },
    center: {
      layout: 'flex',
      flexDirection: 'column',
      justifyContent: 'flex-start',
      alignItems: 'flex-start',
    },
    right: {
      layout: 'flex',
      flexDirection: 'row',
      justifyContent: 'flex-end',
      alignItems: 'center',
    },
  },
};

