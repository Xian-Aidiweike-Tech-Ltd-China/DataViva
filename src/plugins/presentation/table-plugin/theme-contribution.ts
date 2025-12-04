/**
 * Table Plugin Theme Contribution
 * 
 * Provides theme-specific styling for the Table plugin.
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

export default function getTableThemeContribution(__themeId: string): Partial<ThemeConfig> {
  // Default styles that work well with most themes
  return {
    commonStyles: {
      table: {
        cardStyle: {
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '8px',
          border: '1px solid rgba(0, 0, 0, 0.1)',
          overflow: 'hidden'
        },
        headerStyle: {
          backgroundColor: 'rgba(0, 0, 0, 0.05)',
          color: '#333',
          fontSize: '14px',
          fontWeight: '600',
          padding: '12px 16px',
          borderBottom: '2px solid rgba(0, 0, 0, 0.1)'
        },
        contentStyle: {
          backgroundColor: 'transparent'
        },
        rowStyle: {
          borderBottom: '1px solid rgba(0, 0, 0, 0.05)'
        },
        cellStyle: {
          padding: '12px 16px',
          fontSize: '14px',
          color: '#666'
        },
        hoverRowStyle: {
          backgroundColor: 'rgba(0, 0, 0, 0.02)'
        }
      }
    }
  };
}

