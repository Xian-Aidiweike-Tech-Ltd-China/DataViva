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

export default function getTableThemeContribution(themeId: string): Partial<ThemeConfig> {
  if (themeId === 'factory-dark') {
    return {
      commonStyles: {
        table: {
          // DataTable.vue consumes these keys (either top-level or under styles)
          styles: {
            bordered: false,
            striped: true,
            size: 'small',
            loading: false
          },
          // Container + table background
          cardStyle: {
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
            borderRadius: '8px',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            overflow: 'hidden'
          },
          backgroundColor: 'transparent',
          stripedBackgroundColor: 'rgba(255, 255, 255, 0.08)',
          hoverBackgroundColor: 'rgba(255, 255, 255, 0.06)',
          // Scrollbar CSS variables are only applied when these are present
          scrollbarTrackColor: 'rgba(255, 255, 255, 0.10)',
          scrollbarThumbColor: 'rgba(255, 255, 255, 0.28)',
          scrollbarThumbHoverColor: 'rgba(255, 255, 255, 0.45)',
          // Header + row styling (used by customContainerStyle)
          headerStyle: {
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
            color: 'rgba(255, 255, 255, 0.92)',
            fontSize: '14px',
            fontWeight: '600',
            padding: '12px 16px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.12)'
          },
          rowStyle: {
            color: 'rgba(255, 255, 255, 0.86)',
            fontSize: '13px',
            backgroundColor: 'transparent'
          }
        }
      }
    };
  }

  return {
    commonStyles: {
      table: {
        // DataTable.vue consumes these keys (either top-level or under styles)
        styles: {
          bordered: false,
          striped: true,
          size: 'small',
          loading: false
        },
        // Container + table background
        cardStyle: {
          backgroundColor: 'rgba(255, 255, 255, 0.06)',
          borderRadius: '8px',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          overflow: 'hidden'
        },
        backgroundColor: 'transparent',
        stripedBackgroundColor: 'rgba(255, 255, 255, 0.08)',
        hoverBackgroundColor: 'rgba(255, 255, 255, 0.06)',
        // Scrollbar CSS variables are only applied when these are present
        scrollbarTrackColor: 'rgba(255, 255, 255, 0.10)',
        scrollbarThumbColor: 'rgba(255, 255, 255, 0.28)',
        scrollbarThumbHoverColor: 'rgba(255, 255, 255, 0.45)',
        // Header + row styling (used by customContainerStyle)
        headerStyle: {
          backgroundColor: 'rgba(255, 255, 255, 0.06)',
          color: 'rgba(255, 255, 255, 0.92)',
          fontSize: '14px',
          fontWeight: '600',
          padding: '12px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.12)'
        },
        rowStyle: {
          color: 'rgba(255, 255, 255, 0.86)',
          fontSize: '13px',
          backgroundColor: 'transparent'
        }
      }
    }
  };
}
