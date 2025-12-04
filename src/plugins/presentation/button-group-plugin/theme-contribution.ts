/**
 * Button Group Plugin Theme Contribution
 * 
 * Provides theme-specific styling for the Button Group plugin.
 * This function is called with the current theme ID and returns appropriate styles.
 * Dashboard authors can override these in their dashboard JSON if needed.
 * 
 * Advantages:
 * - Type-safe (TypeScript)
 * - Can provide different styles for different themes
 * - Works in both dev and production builds
 * - Simple and straightforward
 */

import type { ThemeConfig } from '@/types/dashboard';

export default function getButtonGroupThemeContribution(__themeId: string): Partial<ThemeConfig> {
  // Default styles that work well with most themes
  return {
    commonStyles: {
      'button-group': {
        containerStyle: {
          display: 'flex',
          gap: '8px',
          padding: '0',
          backgroundColor: 'transparent'
        },
        buttonStyle: {
          padding: '8px 16px',
          borderRadius: '6px',
          border: '1px solid rgba(0, 0, 0, 0.2)',
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          color: '#333',
          fontSize: '14px',
          fontWeight: '500',
          cursor: 'pointer',
          transition: 'all 0.2s ease'
        },
        activeButtonStyle: {
          backgroundColor: '#3b82f6',
          color: '#fff',
          borderColor: '#3b82f6'
        },
        hoverButtonStyle: {
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderColor: '#3b82f6'
        },
        disabledButtonStyle: {
          opacity: 0.5,
          cursor: 'not-allowed'
        }
      }
    }
  };
}

