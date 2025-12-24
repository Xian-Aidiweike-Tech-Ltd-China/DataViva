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

export default function getEchartsThemeContribution(themeId: string): Partial<ThemeConfig> {
  const chartBase: any = {
    options: {
      grid: {
        containLabel: true,
        backgroundColor: 'transparent'
      },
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
      legend: {
        show: true,
        orient: 'horizontal',
        top: 'auto',
        left: 'auto'
      }
    },
    theme: 'default',
    responsive: true,
    renderer: 'canvas'
  };

  if (themeId === 'factory-dark') {
    chartBase.options = {
      ...chartBase.options,
      yAxis: {
        splitLine: {
          show: true,
          lineStyle: {
            color: 'rgba(226, 232, 240, 0.12)',
            width: 1
          }
        }
      }
    };
  }

  return {
    commonStyles: {
      chart: chartBase
    }
  };
}

