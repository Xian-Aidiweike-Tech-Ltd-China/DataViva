/**
 * ECharts Plugin Theme Contribution
 * 
 * This file defines theme contributions for the ECharts plugin.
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

export default function getEchartsThemeContribution(__themeId: string): Partial<ThemeConfig> {
  // Default styles that work well with most themes
  return {
    commonStyles: {
      echarts: {
        options: {
          // Default grid configuration
          grid: {
            containLabel: true,
            backgroundColor: 'transparent'
          },
          // Default tooltip styling
          tooltip: {
            trigger: 'axis',
            axisPointer: {
              type: 'shadow'
            },
            backgroundColor: 'rgba(50, 50, 50, 0.9)',
            borderColor: 'rgba(255, 255, 255, 0.2)',
            textStyle: {
              color: '#fff'
            }
          },
          // Default legend styling
          legend: {
            show: true,
            orient: 'horizontal',
            top: 'auto',
            left: 'auto'
          },
          // Default animation
          animation: {
            duration: 1000,
            easing: 'cubicOut',
            delay: 0
          }
        },
        // Default plugin-level settings
        theme: 'default',
        responsive: true,
        renderer: 'canvas'
      }
    }
  };
}

