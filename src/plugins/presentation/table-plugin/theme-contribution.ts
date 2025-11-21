/**
 * Table Plugin Theme Contribution
 * 
 * Provides default styling for the Table plugin that works well with most themes.
 * Dashboard authors can override these in their dashboard JSON if needed.
 */

import type { ThemeConfig } from '@/types/dashboard';

const tableThemeContribution: Partial<ThemeConfig> = {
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

export default tableThemeContribution;

