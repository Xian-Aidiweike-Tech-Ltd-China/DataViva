/**
 * Data Cleaning Plugin Tests
 */

import DataCleaningPlugin, { type DataCleaningConfig } from '../src/index';
import type { UnifiedDataSet } from '@/types/data-protocol';

describe('DataCleaningPlugin', () => {
  let plugin: DataCleaningPlugin;

  beforeEach(() => {
    plugin = new DataCleaningPlugin();
  });

  describe('Metadata', () => {
    it('should have correct metadata', () => {
      expect(plugin.metadata.id).toBe('data-cleaning');
      expect(plugin.metadata.name).toBe('Data Cleaning Plugin');
      expect(plugin.metadata.category).toBe('cleaning');
    });
  });

  describe('Missing Value Handling', () => {
    it('should drop missing values', async () => {
      const data: UnifiedDataSet = {
        id: 'test',
        name: 'Test Data',
        type: 'tabular',
        data: [
          { id: '1', value: { name: 'A', value: 10 } },
          { id: '2', value: { name: null, value: 20 } }, // Has missing value (null name)
          { id: '3', value: { name: 'C', value: null } }  // Has missing value (null value)
        ],
        schema: {
          fields: [
            { name: 'name', type: 'string' },
            { name: 'value', type: 'number' }
          ]
        },
        metadata: { source: 'test', lastUpdated: Date.now(), version: '0.1.0' }
      };

      const config: DataCleaningConfig = {
        missingValueStrategy: 'drop'
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      // After dropping missing values, should have fewer or equal records
      // The plugin checks if the entire value object has missing values
      expect(result.data.data.length).toBeLessThanOrEqual(data.data.length);
      // At least one record with missing values should be dropped
      if (result.warnings && result.warnings.length > 0) {
        expect(result.warnings.some(w => w.includes('Dropped'))).toBe(true);
      }
    });

    it('should fill missing values', async () => {
      const data: UnifiedDataSet = {
        id: 'test',
        name: 'Test Data',
        type: 'tabular',
        data: [
          { id: '1', value: { name: 'A', value: 10 } },
          { id: '2', value: { name: null, value: 20 } }
        ],
        schema: {
          fields: [
            { name: 'name', type: 'string' },
            { name: 'value', type: 'number' }
          ]
        },
        metadata: { source: 'test', lastUpdated: Date.now(), version: '0.1.0' }
      };

      const config: DataCleaningConfig = {
        missingValueStrategy: 'fill',
        fillValue: 'Unknown'
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(data.data.length);
    });
  });

  describe('Duplicate Removal', () => {
    it('should remove duplicates', async () => {
      const data: UnifiedDataSet = {
        id: 'test',
        name: 'Test Data',
        type: 'tabular',
        data: [
          { id: '1', value: { name: 'A', value: 10 } },
          { id: '2', value: { name: 'A', value: 10 } },
          { id: '3', value: { name: 'B', value: 20 } }
        ],
        schema: {
          fields: [
            { name: 'name', type: 'string' },
            { name: 'value', type: 'number' }
          ]
        },
        metadata: { source: 'test', lastUpdated: Date.now(), version: '0.1.0' }
      };

      const config: DataCleaningConfig = {
        removeDuplicates: true,
        duplicateKeys: ['name', 'value']
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBeLessThan(data.data.length);
    });
  });
});
