/**
 * View Switcher Plugin Theme Contribution
 * 
 * Provides theme-specific styling for the View Switcher plugin.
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

export default function getViewSwitcherThemeContribution(themeId: string): Partial<ThemeConfig> {
  if (themeId === 'factory-dark') {
    return {
      commonStyles: {
        'view-switcher': {
          containerStyle: {
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            padding: '0',
            backgroundColor: 'transparent'
          },
          buttonGroupStyle: {
            display: 'flex',
            gap: '8px',
            padding: '8px',
            backgroundColor: 'rgba(0, 0, 0, 0.05)',
            borderRadius: '8px'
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
          viewContainerStyle: {
            padding: '0',
            backgroundColor: 'transparent',
            minHeight: '200px'
          },
          animationStyle: {
            duration: 300,
            easing: 'ease-in-out'
          }
        }
      }
    };
  }

  return {
    commonStyles: {
      'view-switcher': {
        containerStyle: {
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          padding: '0',
          backgroundColor: 'transparent'
        },
        buttonGroupStyle: {
          display: 'flex',
          gap: '8px',
          padding: '8px',
          backgroundColor: 'rgba(0, 0, 0, 0.05)',
          borderRadius: '8px'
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
        viewContainerStyle: {
          padding: '0',
          backgroundColor: 'transparent',
          minHeight: '200px'
        },
        animationStyle: {
          duration: 300,
          easing: 'ease-in-out'
        }
      }
    }
  };
}
