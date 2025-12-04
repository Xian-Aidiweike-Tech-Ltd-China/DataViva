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
  // Default styles that work well with most themes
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

