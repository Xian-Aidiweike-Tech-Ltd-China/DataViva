/**
 * Unit tests for ConfigManager
 */

import { ConfigManager } from '../ConfigManager';

describe('ConfigManager', () => {
  describe('mergeWithDataSourceDefaults', () => {
    it('should merge plugin config with data source defaults', () => {
      const pluginConfig = {
        title: 'Test',
        dataSource: {
          dataMapping: {
            xField: 'time',
            yField: 'value'
          }
        }
      };
      
      const merged = ConfigManager.mergeWithDataSourceDefaults(pluginConfig);
      
      expect(merged.dataFormat).toBeDefined();
      expect(merged.dataFormat.xField).toBe('time');
      expect(merged.dataFormat.yField).toBe('value');
    });

    it('should preserve plugin config over data source defaults', () => {
      const pluginConfig = {
        dataFormat: { xField: 'custom' },
        dataSource: {
          dataMapping: { xField: 'default' }
        }
      };
      
      const merged = ConfigManager.mergeWithDataSourceDefaults(pluginConfig);
      
      expect(merged.dataFormat.xField).toBe('custom');
    });

    it('should handle missing data source config', () => {
      const pluginConfig = { title: 'Test' };
      const merged = ConfigManager.mergeWithDataSourceDefaults(pluginConfig);
      
      expect(merged).toEqual(pluginConfig);
    });
  });

  describe('mergeConfigWithStylePreservation', () => {
    it('should merge configs while preserving style keys', () => {
      const base = { 
        title: 'Base',
        customStyle: { color: 'red', fontSize: 14 } // Use non-panel-specific style
      };
      const override = {
        title: 'Override',
        customStyle: { color: 'blue' }
      };
      const styleKeys = ['customStyle'];
      
      const merged = ConfigManager.mergeConfigWithStylePreservation(
        base,
        override,
        styleKeys
      );
      
      expect(merged.title).toBe('Override');
      expect(merged.customStyle.color).toBe('blue');
      expect(merged.customStyle.fontSize).toBe(14); // Preserved from base
    });

    it('should handle missing style keys', () => {
      const base = { title: 'Base' };
      const override = { title: 'Override' };
      
      const merged = ConfigManager.mergeConfigWithStylePreservation(
        base,
        override,
        ['headerStyle']
      );
      
      expect(merged.title).toBe('Override');
    });
  });

  describe('mergeStyles', () => {
    it('should merge style objects', () => {
      const existing = { color: 'red', fontSize: 14 };
      const newStyles = { color: 'blue' };
      
      const merged = ConfigManager.mergeStyles(existing, newStyles);
      
      expect(merged.color).toBe('blue');
      expect(merged.fontSize).toBe(14);
    });

    it('should handle empty styles', () => {
      expect(ConfigManager.mergeStyles({}, {})).toEqual({});
      expect(ConfigManager.mergeStyles({ a: 1 }, {})).toEqual({ a: 1 });
      expect(ConfigManager.mergeStyles({}, { a: 1 })).toEqual({ a: 1 });
    });
  });

  describe('shouldPreserveConfig', () => {
    it('should return true for empty config', () => {
      expect(ConfigManager.shouldPreserveConfig({})).toBe(true);
      expect(ConfigManager.shouldPreserveConfig(undefined)).toBe(true);
      expect(ConfigManager.shouldPreserveConfig(null)).toBe(true);
    });

    it('should return false for non-empty config', () => {
      expect(ConfigManager.shouldPreserveConfig({ a: 1 })).toBe(false);
    });
  });
});

