/**
 * Card Plugin Theme Contribution
 * 
 * Provides theme-specific styling for the Card plugin.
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

export default function getCardThemeContribution(themeId: string): Partial<ThemeConfig> {
  if (themeId === 'factory-dark') {
    return {
      commonStyles: {
        card: {
          cardStyle: {
            backgroundColor: 'transparent',
            borderRadius: '20px',
            padding: '20px',
            border: '2px solid rgba(59, 130, 246, 0.6)',
            boxShadow: '0 4px 12px rgba(59, 130, 246, 0.2)',
            transition: 'all 0.3s ease',
            height: '100%'
          },
          titleStyle: {
            fontSize: '14px',
            fontWeight: '500',
            color: 'rgba(255, 255, 255, 0.9)',
            marginBottom: '8px'
          },
          valueStyle: {
            fontSize: '28px',
            fontWeight: '700',
            color: 'rgba(59, 130, 246, 1)',
            lineHeight: '1.2'
          },
          subtitleStyle: {
            fontSize: '12px',
            color: 'rgba(255, 255, 255, 0.7)',
            marginTop: '4px'
          },
          descriptionStyle: {
            fontSize: '13px',
            color: 'rgba(255, 255, 255, 0.8)',
            marginTop: '8px',
            lineHeight: '1.5'
          },
          iconStyle: {
            fontSize: '36px',
            opacity: 0.9
          },
          hoverEffect: {
            transform: 'translateY(-2px)',
            boxShadow: '0 6px 16px rgba(59, 130, 246, 0.3)'
          }
        }
      }
    };
  }
  
  // Default styles for other themes
  return {
    commonStyles: {
      card: {
        cardStyle: {
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          border: '1px solid rgba(0, 0, 0, 0.1)',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
          padding: '24px',
          transition: 'all 0.3s ease'
        },
        titleStyle: {
          fontSize: '14px',
          fontWeight: '500',
          color: '#666',
          marginBottom: '8px'
        },
        valueStyle: {
          fontSize: '32px',
          fontWeight: '700',
          color: '#333',
          lineHeight: '1.2'
        },
        subtitleStyle: {
          fontSize: '12px',
          color: '#999',
          marginTop: '4px'
        },
        descriptionStyle: {
          fontSize: '13px',
          color: '#666',
          marginTop: '8px',
          lineHeight: '1.5'
        },
        iconStyle: {
          fontSize: '32px',
          opacity: 0.8
        },
        hoverEffect: {
          transform: 'translateY(-2px)',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
        }
      }
    }
  };
}

