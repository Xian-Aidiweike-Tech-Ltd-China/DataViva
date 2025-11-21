/**
 * Modal Plugin Theme Contribution
 * 
 * Provides default styling for the Modal plugin that works well with most themes.
 * Dashboard authors can override these in their dashboard JSON if needed.
 */

import type { ThemeConfig } from '@/types/dashboard';

const modalThemeContribution: Partial<ThemeConfig> = {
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

export default modalThemeContribution;

