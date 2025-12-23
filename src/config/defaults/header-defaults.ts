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
  showTitle: true,
  showDescription: true,
  showLogo: true,
  position: {
    type: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: 80,
    zIndex: 20,
  },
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
    width: 120, // Default logo width
    height: 40, // Default logo height
    position: 'left',
    style: {
      width: 120, // Default logo width in style
      height: 40, // Default logo height in style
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
  titleSection: 'center', // Default: title in center section
  descriptionSection: 'center', // Default: description in center section
  logoSection: 'left', // Default: logo in left section
  children: undefined,
};

/**
 * Additional header default values used internally
 * These are not part of HeaderConfig but are used as fallback values
 */
export const headerInternalDefaults = {
  /** Default z-index for header container */
  zIndex: 20,
  
  /** Default gap for header sections (left, center, right) */
  sectionGap: '4px',
  
  /** Default grid columns for header sections when using grid layout */
  sectionGridColumns: 12,
  
  /** Default grid rows for header sections when using grid layout */
  sectionGridRows: 1,
  
  /** Default gap for header sections when using grid layout */
  sectionGridGap: '8px',
  
  /** Default padding-right for logo container */
  logoPaddingRight: '16px',
} as const;

