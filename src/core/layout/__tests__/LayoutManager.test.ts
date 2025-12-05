/**
 * Layout Manager Tests
 * 
 * Tests for the core layout management service.
 */

import { LayoutManager, layoutManager } from '../LayoutManager';
import type { GridLayoutConfig, FlexLayoutConfig, AbsoluteLayoutConfig } from '../types/layout-types';
import type { UnifiedPosition } from '@/types/dashboard';

describe('LayoutManager', () => {
  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = LayoutManager.getInstance();
      const instance2 = LayoutManager.getInstance();
      expect(instance1).toBe(instance2);
    });

    it('should export a singleton instance', () => {
      expect(layoutManager).toBeInstanceOf(LayoutManager);
      expect(layoutManager).toBe(LayoutManager.getInstance());
    });
  });

  describe('Grid Layout', () => {
    it('should calculate grid layout styles', () => {
      const config: GridLayoutConfig = {
        type: 'grid',
        columns: 12,
        gap: 8
      };

      const result = layoutManager.calculateGridLayout(config);

      expect(result.styles.display).toBe('grid');
      expect(result.styles.gridTemplateColumns).toBe('repeat(12, 1fr)');
      expect(result.styles.gap).toBe('8px');
      expect(result.metadata?.layoutType).toBe('grid');
    });

    it('should calculate grid item styles from position', () => {
      const position = {
        gridColumn: { start: 1, span: 3 },
        gridRow: { start: 1, span: 2 }
      };

      const styles = layoutManager.calculateGridItemStyles(position);

      expect(styles.gridColumn).toBe('span 3');
      expect(styles.gridRowStart).toBe(1);
      expect(styles.gridRow).toBe('span 2');
    });

    it('should handle legacy x,y,w,h positioning', () => {
      const position = {
        x: 2,
        y: 3,
        w: 4,
        h: 2
      };

      const styles = layoutManager.calculateGridItemStyles(position, 12);

      expect(styles.gridColumnStart).toBe(3); // x + 1 (1-indexed)
      expect(styles.gridColumnEnd).toBe(7); // x + w + 1
      expect(styles.gridRowStart).toBe(4); // y + 1
      expect(styles.gridRowEnd).toBe(6); // y + h + 1
    });
  });

  describe('Flex Layout', () => {
    it('should calculate flex layout styles', () => {
      const config: FlexLayoutConfig = {
        type: 'flex',
        direction: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 16
      };

      const result = layoutManager.calculateFlexLayout(config);

      expect(result.styles.display).toBe('flex');
      expect(result.styles.flexDirection).toBe('row');
      expect(result.styles.justifyContent).toBe('space-between');
      expect(result.styles.alignItems).toBe('center');
      expect(result.styles.gap).toBe('16px');
      expect(result.metadata?.layoutType).toBe('flex');
    });
  });

  describe('Absolute Layout', () => {
    it('should calculate absolute layout styles', () => {
      const config: AbsoluteLayoutConfig = {
        type: 'absolute',
        position: 'absolute'
      };

      const result = layoutManager.calculateAbsoluteLayout(config);

      expect(result.styles.position).toBe('absolute');
      expect(result.metadata?.layoutType).toBe('absolute');
    });
  });

  describe('Position Conversion', () => {
    it('should convert UnifiedPosition with grid positioning', () => {
      const position: UnifiedPosition = {
        gridColumn: { start: 1, span: 4 },
        gridRow: { start: 2, span: 3 },
        zIndex: 10
      };

      const styles = layoutManager.convertPosition(position);

      expect(styles.gridColumn).toBe('span 4');
      expect(styles.gridRowStart).toBe(2);
      expect(styles.gridRow).toBe('span 3');
      expect(styles.zIndex).toBe(10);
    });

    it('should convert UnifiedPosition with pixel positioning', () => {
      const position: UnifiedPosition = {
        top: 100,
        left: 200,
        width: 300,
        height: 400,
        zIndex: 5
      };

      const styles = layoutManager.convertPosition(position);

      expect(styles.position).toBe('absolute');
      expect(styles.top).toBe('100px');
      expect(styles.left).toBe('200px');
      expect(styles.width).toBe('300px');
      expect(styles.height).toBe('400px');
      expect(styles.zIndex).toBe(5);
    });

    it('should handle string values for pixel positioning', () => {
      const position: UnifiedPosition = {
        top: '10%',
        left: '20%',
        width: '50%',
        height: 'auto'
      };

      const styles = layoutManager.convertPosition(position);

      expect(styles.top).toBe('10%');
      expect(styles.left).toBe('20%');
      expect(styles.width).toBe('50%');
      expect(styles.height).toBe('auto');
    });
  });

  describe('Layout Validation', () => {
    it('should validate grid layout config', () => {
      const validConfig: GridLayoutConfig = {
        type: 'grid',
        columns: 12,
        gap: 8
      };

      const result = layoutManager.validateLayoutConfig(validConfig);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject invalid grid columns', () => {
      const invalidConfig: GridLayoutConfig = {
        type: 'grid',
        columns: 0, // Invalid
        gap: 8
      };

      const result = layoutManager.validateLayoutConfig(invalidConfig);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should validate flex layout config', () => {
      const validConfig: FlexLayoutConfig = {
        type: 'flex',
        direction: 'row',
        justifyContent: 'center'
      };

      const result = layoutManager.validateLayoutConfig(validConfig);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject invalid flex direction', () => {
      const invalidConfig: FlexLayoutConfig = {
        type: 'flex',
        direction: 'invalid' as any,
        justifyContent: 'center'
      };

      const result = layoutManager.validateLayoutConfig(invalidConfig);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('Responsive Layout', () => {
    it('should get current breakpoint', () => {
      const breakpoint = layoutManager.getCurrentBreakpoint(1024);
      expect(['xs', 'sm', 'md', 'lg', 'xl', 'xxl']).toContain(breakpoint);
    });

    it('should calculate responsive layout adjustments', () => {
      const config: GridLayoutConfig = {
        type: 'grid',
        columns: 12,
        gap: 8
      };

      const adjustment = layoutManager.calculateResponsiveLayout(1024, config);

      expect(adjustment).toHaveProperty('breakpoint');
      expect(adjustment).toHaveProperty('styles');
      expect(adjustment).toHaveProperty('adjustments');
    });

    it('should get responsive grid columns', () => {
      const columns = layoutManager.getResponsiveGridColumns('lg', 12);
      expect(columns).toBeGreaterThan(0);
    });
  });

  describe('Generic Layout Calculation', () => {
    it('should calculate layout based on config type', () => {
      const gridConfig: GridLayoutConfig = {
        type: 'grid',
        columns: 12,
        gap: 8
      };

      const result = layoutManager.calculateLayout(gridConfig);

      expect(result.styles.display).toBe('grid');
      expect(result.metadata?.layoutType).toBe('grid');
    });
  });
});

