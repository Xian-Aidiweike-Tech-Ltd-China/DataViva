/**
 * Panel Plugin Theme Contribution
 * 
 * Provides default styling for the Panel plugin that works well with most themes.
 * Dashboard authors can override these in their dashboard JSON if needed.
 */

import type { ThemeConfig } from '@/types/dashboard';

const panelThemeContribution: Partial<ThemeConfig> = {
  commonStyles: {
    panel: {
      cardStyle: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: '12px',
        border: '1px solid rgba(0, 0, 0, 0.1)',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
        padding: '0',
        overflow: 'hidden'
      },
      headerStyle: {
        padding: '16px 20px',
        backgroundColor: 'rgba(0, 0, 0, 0.02)',
        borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
        fontSize: '16px',
        fontWeight: '600',
        color: '#333'
      },
      contentStyle: {
        padding: '20px',
        backgroundColor: 'transparent',
        color: '#666'
      }
    }
  }
};

export default panelThemeContribution;

