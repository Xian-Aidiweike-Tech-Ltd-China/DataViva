/**
 * View Switcher Plugin Theme Contribution
 * 
 * Provides default styling for the View Switcher plugin that works well with most themes.
 * Dashboard authors can override these in their dashboard JSON if needed.
 */

import type { ThemeConfig } from '@/types/dashboard';

const viewSwitcherThemeContribution: Partial<ThemeConfig> = {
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

export default viewSwitcherThemeContribution;

