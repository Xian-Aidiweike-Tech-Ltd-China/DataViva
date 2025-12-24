/**
 * Modal Plugin Theme Contribution
 * 
 * Provides theme-specific styling for the Modal plugin.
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

export default function getModalThemeContribution(themeId: string): Partial<ThemeConfig> {
  if (themeId === 'factory-dark') {
    return {
      commonStyles: {
        modal: {
          containerStyle: {
            backgroundColor: 'rgba(255, 255, 255, 0.98)',
            borderRadius: '12px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)',
            border: '1px solid rgba(0, 0, 0, 0.1)',
            overflow: 'hidden'
          },
          headerStyle: {
            padding: '20px 24px',
            borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
            backgroundColor: 'rgba(0, 0, 0, 0.02)',
            fontSize: '18px',
            fontWeight: '600',
            color: '#333'
          },
          contentStyle: {
            padding: '24px',
            backgroundColor: 'transparent',
            color: '#666',
            overflow: 'auto'
          },
          footerStyle: {
            padding: '16px 24px',
            borderTop: '1px solid rgba(0, 0, 0, 0.1)',
            backgroundColor: 'rgba(0, 0, 0, 0.02)'
          },
          backdropStyle: {
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)'
          }
        }
      }
    };
  }

  return {
    commonStyles: {
      modal: {
        containerStyle: {
          backgroundColor: 'rgba(255, 255, 255, 0.98)',
          borderRadius: '12px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)',
          border: '1px solid rgba(0, 0, 0, 0.1)',
          overflow: 'hidden'
        },
        headerStyle: {
          padding: '20px 24px',
          borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
          backgroundColor: 'rgba(0, 0, 0, 0.02)',
          fontSize: '18px',
          fontWeight: '600',
          color: '#333'
        },
        contentStyle: {
          padding: '24px',
          backgroundColor: 'transparent',
          color: '#666',
          overflow: 'auto'
        },
        footerStyle: {
          padding: '16px 24px',
          borderTop: '1px solid rgba(0, 0, 0, 0.1)',
          backgroundColor: 'rgba(0, 0, 0, 0.02)'
        },
        backdropStyle: {
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(4px)'
        }
      }
    }
  };
}
