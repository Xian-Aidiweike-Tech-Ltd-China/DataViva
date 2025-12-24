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

export default function getButtonGroupThemeContribution(themeId: string): Partial<ThemeConfig> {
  if (themeId === 'factory-dark') {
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
            padding: '12px 24px',
            fontSize: '16px',
            fontWeight: '600',
            letterSpacing: '0.5px',
            borderRadius: '4px',
            border: '2px solid transparent',
            borderImage: 'linear-gradient(90deg, rgba(59, 130, 246, 0.5) 0%, rgba(139, 92, 246, 0.3) 50%, transparent 100%) 1',
            textColor: 'rgba(255, 255, 255, 0.9)',
            backgroundColor: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, rgba(139, 92, 246, 0.12) 40%, rgba(99, 102, 241, 0.08) 70%, transparent 100%)',
            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, rgba(139, 92, 246, 0.12) 40%, rgba(99, 102, 241, 0.08) 70%, transparent 100%)',
            backdropFilter: 'blur(20px) saturate(200%)',
            activeColor: 'rgba(59, 130, 246, 0.15)',
            activeTextColor: '#ffffff',
            activeBorderColor: 'rgba(59, 130, 246, 0.5)',
            hoverColor: 'rgba(59, 130, 246, 0.1)',
            hoverTextColor: '#ffffff',
            hoverBorderColor: 'rgba(59, 130, 246, 0.8)',
            transition: 'all 0.2s'
          }
        }
      }
    };
  }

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
