import type { ComputedRef } from 'vue';
import type { DashboardConfig, PageConfig } from '@/types/dashboard';
import { useDashboardStyles } from './useDashboardStyles';

/**
 * Composable for dashboard background management
 * 
 * Handles global and page-specific backgrounds, including decorative panels
 * 
 * @param dashboard - Computed reference to the dashboard configuration
 * @returns Background-related functions and event handlers
 */
export function useDashboardBackground(dashboard: ComputedRef<DashboardConfig | null>) {
  // Note: generateMultiLayerBackground is available but not used in background composable
  // It's used in header composable instead
  useDashboardStyles(dashboard);

  /**
   * Get global background style - persists across page switches
   * 
   * @returns CSS style object for global background
   */
  const getGlobalBackgroundStyle = () => {
    if (!dashboard.value?.globalBackground) return {};
    
    return {
      position: 'absolute' as const,
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      zIndex: 1, // Lowest z-index for global background
      pointerEvents: 'auto' as const,
    };
  };

  /**
   * Get page-specific background style - changes with page
   * 
   * @param page - Page configuration object
   * @returns CSS style object for page background
   */
  const getPageBackgroundStyle = (page: PageConfig | undefined) => {
    if (!page?.background) return {};
    
    return {
      position: 'absolute' as const,
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      zIndex: 2, // Higher than global background
      pointerEvents: 'auto' as const,
      ...page.background
    };
  };

  /**
   * Get decorative panel style based on positioning type
   * 
   * Supports both grid-based and absolute positioning
   * 
   * @param panel - Decorative panel configuration
   * @param isGlobal - Whether this is a global panel (affects z-index)
   * @returns CSS style object for decorative panel
   */
  const getDecorativePanelStyle = (panel: any, isGlobal: boolean) => {
    const style: Record<string, any> = {
      position: 'absolute' as const,
      pointerEvents: 'none' as const,
      zIndex: panel.styles?.zIndex || (isGlobal ? 1.5 : 2.5),
    };

    // Apply custom styles
    if (panel.styles) {
      if (panel.styles.backgroundColor) {
        style.backgroundColor = panel.styles.backgroundColor;
      }
      if (panel.styles.backgroundImage) {
        style.backgroundImage = panel.styles.backgroundImage;
      }
      if (panel.styles.backgroundGradient) {
        const grad = panel.styles.backgroundGradient;
        const colors = grad.colors.join(', ');
        if (grad.type === 'linear') {
          const angle = grad.angle || 0;
          style.backgroundImage = `linear-gradient(${angle}deg, ${colors})`;
        } else {
          const position = grad.position || 'center';
          style.backgroundImage = `radial-gradient(${position}, ${colors})`;
        }
      }
      if (panel.styles.border) {
        style.border = panel.styles.border;
      }
      if (panel.styles.borderRight) {
        style.borderRight = panel.styles.borderRight;
      }
      if (panel.styles.borderLeft) {
        style.borderLeft = panel.styles.borderLeft;
      }
      if (panel.styles.borderRadius) {
        style.borderRadius = panel.styles.borderRadius;
      }
      if (panel.styles.opacity !== undefined) {
        style.opacity = panel.styles.opacity;
      }
      if (panel.styles.backdropFilter) {
        style.backdropFilter = panel.styles.backdropFilter;
      }
      if (panel.styles.boxShadow) {
        style.boxShadow = panel.styles.boxShadow;
      }
      if (panel.styles.transform) {
        style.transform = panel.styles.transform;
      }
    }

    // Apply positioning
    if (panel.position.type === 'grid') {
      // Convert grid coordinates to absolute positioning
      const gridConfig = (dashboard.value as any)?.layout?.grid || {};
      const numColumns = typeof gridConfig.columns === 'number' ? gridConfig.columns : 12;
      const numRows = typeof gridConfig.rows === 'number' ? gridConfig.rows : 24;
      
      // Calculate column position and width
      if (panel.position.gridColumn) {
        const colStart = panel.position.gridColumn.start || 1;
        const colEnd = panel.position.gridColumn.end || (panel.position.gridColumn.start + (panel.position.gridColumn.span || 1));
        const colSpan = colEnd - colStart;
        
        // Calculate left position: (colStart - 1) / numColumns * 100%
        const leftPercent = ((colStart - 1) / numColumns) * 100;
        // Calculate width: colSpan / numColumns * 100%
        const widthPercent = (colSpan / numColumns) * 100;
        
        style.left = `${leftPercent}%`;
        style.width = `${widthPercent}%`;
      }
      
      // Calculate row position and height
      if (panel.position.gridRow) {
        const rowStart = panel.position.gridRow.start || 1;
        const rowEnd = panel.position.gridRow.end || numRows + 1; // Default to end of grid
        const rowSpan = rowEnd - rowStart;
        
        // Calculate top position: (rowStart - 1) / numRows * 100%
        const topPercent = ((rowStart - 1) / numRows) * 100;
        
        // If rowEnd extends to or beyond the last row, use bottom: 0 instead of height
        if (rowEnd >= numRows) {
          style.top = `${topPercent}%`;
          style.bottom = '0%';
        } else {
          // Calculate height: rowSpan / numRows * 100%
          const heightPercent = (rowSpan / numRows) * 100;
          style.top = `${topPercent}%`;
          style.height = `${heightPercent}%`;
        }
      }
    } else {
      // Absolute positioning
      if (panel.position.top !== undefined) style.top = panel.position.top;
      if (panel.position.left !== undefined) style.left = panel.position.left;
      if (panel.position.right !== undefined) style.right = panel.position.right;
      if (panel.position.bottom !== undefined) style.bottom = panel.position.bottom;
      if (panel.position.width !== undefined) style.width = panel.position.width;
      if (panel.position.height !== undefined) style.height = panel.position.height;
    }

    return style;
  };

  /**
   * Get decorative panel content HTML
   * 
   * @param panel - Decorative panel configuration
   * @returns HTML string for panel content
   */
  const getDecorativePanelContent = (panel: any): string => {
    if (!panel.content) return '';
    
    switch (panel.content.type) {
      case 'text':
        return panel.content.value || '';
      case 'icon':
        return panel.content.value || '';
      case 'image':
        return `<img src="${panel.content.value || ''}" alt="Decorative" style="width: 100%; height: 100%; object-fit: cover;" />`;
      case 'html':
        return panel.content.html || '';
      default:
        return '';
    }
  };

  /**
   * Handle global background plugin events
   * 
   * @param _event - Plugin event object
   */
  const handleGlobalBackgroundEvent = (_event: any) => {
    // Event handling can be extended here
    // Currently events are forwarded via eventBus in the component
  };

  /**
   * Handle page-specific background plugin events
   * 
   * @param _event - Plugin event object
   */
  const handlePageBackgroundEvent = (_event: any) => {
    // Event handling can be extended here
    // Currently events are forwarded via eventBus in the component
  };

  return {
    getGlobalBackgroundStyle,
    getPageBackgroundStyle,
    getDecorativePanelStyle,
    getDecorativePanelContent,
    handleGlobalBackgroundEvent,
    handlePageBackgroundEvent,
  };
}

