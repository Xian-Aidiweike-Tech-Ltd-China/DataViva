/**
 * ECharts Plugin Theme Contribution
 * 
 * This file defines theme contributions for the ECharts plugin.
 * These theme configurations are automatically merged with built-in themes
 * when a theme is applied to a dashboard.
 * 
 * Plugin theme contributions are merged after built-in themes but before
 * dashboard JSON overrides, allowing plugins to provide sensible defaults
 * while still allowing dashboard authors to override them.
 * 
 * Priority: Built-in Theme < Plugin Contributions < Dashboard JSON
 */

import type { ThemeConfig } from '@/types/dashboard';

/**
 * Theme contribution for ECharts plugin
 * 
 * This provides default ECharts styling that works well with most themes.
 * Dashboard authors can override these in their dashboard JSON if needed.
 */
const echartsThemeContribution: Partial<ThemeConfig> = {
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

export default echartsThemeContribution;

