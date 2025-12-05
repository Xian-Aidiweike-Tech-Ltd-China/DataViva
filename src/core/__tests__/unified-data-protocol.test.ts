/**
 * Tests for Unified Data Protocol Architecture
 * 
 * Unified Data Protocol means that all data conforms to UnifiedDataSet format,
 * with automatic transformations from any source format, consistent validation
 * and quality checking, and type safety throughout the data pipeline.
 * 
 * This test suite verifies:
 * 1. All data conforms to UnifiedDataSet format
 * 2. Automatic transformations from any source format
 * 3. Consistent validation and quality checking
 * 4. Type safety throughout the data pipeline
 * 5. Data transformation consistency
 * 6. Data validation consistency
 * 7. Data adapters use unified data protocol
 * 8. Data source managers use unified data protocol
 */

// Mock plugins/index to avoid import.meta.glob issues in Jest
jest.mock('@/plugins/index', () => ({
  pluginClasses: new Map(),
  pluginLists: []
}));

import { DataTransformer } from '../data/transformer';
import { TransformationRegistry } from '../data/transformation-registry';
import { DataSourceManager } from '../data-sources/DataSourceManager';
import { DataPreparationManager } from '../data-preparation/DataPreparationManager';
import { UniversalDataMapper } from '../data-adapters/UniversalDataMapper';
import type { 
  UnifiedDataSet, 
  UnifiedDataPoint,
  DataValidationResult,
  DataQualityMetrics
} from '@/types/data-protocol';

describe('Unified Data Protocol', () => {
  describe('UnifiedDataSet Format Compliance', () => {
    it('should ensure all transformed data conforms to UnifiedDataSet format', () => {
      const rawData = [1, 2, 3, 4, 5];
      const result = DataTransformer.toUnifiedFormat(rawData, 'array');
      
      // Check required fields
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name');
      expect(result).toHaveProperty('type');
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('schema');
      expect(result).toHaveProperty('metadata');
      
      // Check field types
      expect(typeof result.id).toBe('string');
      expect(typeof result.name).toBe('string');
      expect(['time-series', 'categorical', 'geospatial', 'tabular', 'mixed']).toContain(result.type);
      expect(Array.isArray(result.data)).toBe(true);
      expect(typeof result.schema).toBe('object');
      expect(typeof result.metadata).toBe('object');
    });
    
    it('should ensure all data points conform to UnifiedDataPoint format', () => {
      const rawData = [{ x: 1, y: 2 }, { x: 3, y: 4 }];
      const result = DataTransformer.toUnifiedFormat(rawData, 'array');
      
      result.data.forEach((point: UnifiedDataPoint) => {
        expect(point).toHaveProperty('id');
        expect(point).toHaveProperty('timestamp');
        expect(point).toHaveProperty('value');
        
        expect(typeof point.id).toBe('string');
        expect(typeof point.timestamp).toBe('number');
        expect(['number', 'string', 'object'].includes(typeof point.value) || Array.isArray(point.value)).toBe(true);
      });
    });
    
    it('should ensure schema fields have correct structure', () => {
      const rawData = [{ name: 'A', value: 100 }, { name: 'B', value: 200 }];
      const result = DataTransformer.toUnifiedFormat(rawData, 'array');
      
      expect(Array.isArray(result.schema.fields)).toBe(true);
      
      result.schema.fields.forEach((field: any) => {
        expect(field).toHaveProperty('name');
        expect(field).toHaveProperty('type');
        expect(field).toHaveProperty('required');
        
        expect(typeof field.name).toBe('string');
        expect(['number', 'string', 'boolean', 'date', 'object', 'array']).toContain(field.type);
        expect(typeof field.required).toBe('boolean');
      });
    });
    
    it('should ensure metadata has correct structure', () => {
      const rawData = [1, 2, 3];
      const result = DataTransformer.toUnifiedFormat(rawData, 'array', {
        dataId: 'test-id',
        dataName: 'Test Data',
        source: 'test-source',
        version: '1.0.0'
      });
      
      expect(result.metadata).toHaveProperty('source');
      expect(result.metadata).toHaveProperty('lastUpdated');
      expect(result.metadata).toHaveProperty('version');
      
      expect(typeof result.metadata.source).toBe('string');
      expect(typeof result.metadata.lastUpdated).toBe('number');
      expect(typeof result.metadata.version).toBe('string');
    });
  });
  
  describe('Automatic Transformation from Any Source Format', () => {
    it('should transform array data to unified format', () => {
      const rawData = [1, 2, 3, 4, 5];
      const result = DataTransformer.toUnifiedFormat(rawData, 'array');
      
      expect(result.data.length).toBe(5);
      expect(result.data[0].value).toBe(1);
      expect(result.type).toBeDefined();
    });
    
    it('should transform object data to unified format', () => {
      const rawData = { x: 1, y: 2, z: 3 };
      const result = DataTransformer.toUnifiedFormat(rawData, 'object');
      
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.type).toBeDefined();
    });
    
    it('should transform number data to unified format', () => {
      const rawData = 42;
      const result = DataTransformer.toUnifiedFormat(rawData, 'number');
      
      expect(result.data.length).toBe(1);
      expect(result.data[0].value).toBe(42);
      expect(result.type).toBe('categorical');
    });
    
    it('should transform string data to unified format', () => {
      const rawData = 'test string';
      const result = DataTransformer.toUnifiedFormat(rawData, 'string');
      
      expect(result.data.length).toBe(1);
      expect(result.data[0].value).toBe('test string');
      expect(result.type).toBe('categorical');
    });
    
    it('should transform boolean data to unified format', () => {
      const rawData = true;
      const result = DataTransformer.toUnifiedFormat(rawData, 'boolean');
      
      expect(result.data.length).toBe(1);
      expect(result.data[0].value).toBe(true);
      expect(result.type).toBe('categorical');
    });
    
    it('should transform null/undefined data to unified format', () => {
      const nullResult = DataTransformer.toUnifiedFormat(null, 'null');
      // null/undefined may be transformed to a single data point or empty array
      expect(Array.isArray(nullResult.data)).toBe(true);
      expect(nullResult).toHaveProperty('id');
      expect(nullResult).toHaveProperty('name');
      expect(nullResult).toHaveProperty('schema');
      expect(nullResult).toHaveProperty('metadata');
      
      const undefinedResult = DataTransformer.toUnifiedFormat(undefined, 'undefined');
      // null/undefined may be transformed to a single data point or empty array
      expect(Array.isArray(undefinedResult.data)).toBe(true);
      expect(undefinedResult).toHaveProperty('id');
      expect(undefinedResult).toHaveProperty('name');
      expect(undefinedResult).toHaveProperty('schema');
      expect(undefinedResult).toHaveProperty('metadata');
    });
    
    it('should transform complex nested structures to unified format', () => {
      const rawData = {
        metadata: { source: 'api' },
        results: {
          data: [
            { x: 1, y: 2, series: 'A' },
            { x: 2, y: 4, series: 'B' }
          ]
        }
      };
      
      const result = DataTransformer.toUnifiedFormat(rawData, 'object');
      
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.type).toBeDefined();
    });
    
    it('should handle unknown source types with default transformation', () => {
      const rawData = { custom: 'data' };
      const result = DataTransformer.toUnifiedFormat(rawData, 'unknown-type');
      
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name');
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('schema');
      expect(result).toHaveProperty('metadata');
    });
  });
  
  describe('Consistent Validation and Quality Checking', () => {
    it('should validate data consistently', () => {
      const validData: UnifiedDataSet = {
        id: 'test-id',
        name: 'Test Data',
        type: 'tabular',
        data: [
          {
            id: 'point-1',
            timestamp: Date.now(),
            value: 100
          }
        ],
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              required: true
            }
          ]
        },
        metadata: {
          source: 'test',
          lastUpdated: Date.now(),
          version: '1.0.0'
        }
      };
      
      const result = DataTransformer.validateData(validData);
      
      expect(result).toHaveProperty('isValid');
      expect(result).toHaveProperty('errors');
      expect(result).toHaveProperty('warnings');
      expect(result).toHaveProperty('metrics');
      
      expect(typeof result.isValid).toBe('boolean');
      expect(Array.isArray(result.errors)).toBe(true);
      expect(Array.isArray(result.warnings)).toBe(true);
      expect(typeof result.metrics).toBe('object');
    });
    
    it('should calculate quality metrics consistently', () => {
      const data: UnifiedDataSet = {
        id: 'test-id',
        name: 'Test Data',
        type: 'tabular',
        data: [
          {
            id: 'point-1',
            timestamp: Date.now(),
            value: 100,
            metadata: {
              source: 'test',
              quality: 'good'
            }
          },
          {
            id: 'point-2',
            timestamp: Date.now(),
            value: 200,
            metadata: {
              source: 'test',
              quality: 'good'
            }
          }
        ],
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              required: true
            }
          ]
        },
        metadata: {
          source: 'test',
          lastUpdated: Date.now(),
          version: '1.0.0'
        }
      };
      
      const result = DataTransformer.validateData(data);
      
      expect(result.metrics).toHaveProperty('completeness');
      expect(result.metrics).toHaveProperty('accuracy');
      expect(result.metrics).toHaveProperty('consistency');
      expect(result.metrics).toHaveProperty('timeliness');
      expect(result.metrics).toHaveProperty('validity');
      expect(result.metrics).toHaveProperty('overall');
      
      // All metrics should be between 0 and 1
      Object.values(result.metrics).forEach(metric => {
        expect(metric).toBeGreaterThanOrEqual(0);
        expect(metric).toBeLessThanOrEqual(1);
      });
    });
    
    it('should detect validation errors consistently', () => {
      const invalidData: UnifiedDataSet = {
        id: '', // Empty ID should cause error
        name: 'Test Data',
        type: 'tabular',
        data: [],
        schema: {
          fields: []
        },
        metadata: {
          source: 'test',
          lastUpdated: Date.now(),
          version: '1.0.0'
        }
      };
      
      const result = DataTransformer.validateData(invalidData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
    
    it('should detect validation warnings consistently', () => {
      const dataWithNulls: UnifiedDataSet = {
        id: 'test-id',
        name: 'Test Data',
        type: 'tabular',
        data: [
          {
            id: 'point-1',
            timestamp: Date.now(),
            value: null as any
          }
        ],
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              required: true
            }
          ]
        },
        metadata: {
          source: 'test',
          lastUpdated: Date.now(),
          version: '1.0.0'
        }
      };
      
      const result = DataTransformer.validateData(dataWithNulls);
      
      expect(result.warnings.length).toBeGreaterThan(0);
    });
  });
  
  describe('Type Safety Throughout Data Pipeline', () => {
    it('should maintain type safety in UnifiedDataSet', () => {
      const rawData = [1, 2, 3];
      const result = DataTransformer.toUnifiedFormat(rawData, 'array');
      
      // TypeScript should enforce these types
      const dataSet: UnifiedDataSet = result;
      expect(dataSet).toBeDefined();
      
      // Check type safety of data points
      dataSet.data.forEach((point: UnifiedDataPoint) => {
        expect(typeof point.id).toBe('string');
        expect(typeof point.timestamp).toBe('number');
      });
    });
    
    it('should maintain type safety in validation results', () => {
      const data: UnifiedDataSet = {
        id: 'test-id',
        name: 'Test Data',
        type: 'tabular',
        data: [],
        schema: {
          fields: []
        },
        metadata: {
          source: 'test',
          lastUpdated: Date.now(),
          version: '1.0.0'
        }
      };
      
      const result: DataValidationResult = DataTransformer.validateData(data);
      
      expect(typeof result.isValid).toBe('boolean');
      expect(Array.isArray(result.errors)).toBe(true);
      expect(Array.isArray(result.warnings)).toBe(true);
      expect(typeof result.metrics).toBe('object');
    });
    
    it('should maintain type safety in quality metrics', () => {
      const data: UnifiedDataSet = {
        id: 'test-id',
        name: 'Test Data',
        type: 'tabular',
        data: [
          {
            id: 'point-1',
            timestamp: Date.now(),
            value: 100
          }
        ],
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              required: true
            }
          ]
        },
        metadata: {
          source: 'test',
          lastUpdated: Date.now(),
          version: '1.0.0'
        }
      };
      
      const result = DataTransformer.validateData(data);
      const metrics: DataQualityMetrics = result.metrics;
      
      expect(typeof metrics.completeness).toBe('number');
      expect(typeof metrics.accuracy).toBe('number');
      expect(typeof metrics.consistency).toBe('number');
      expect(typeof metrics.timeliness).toBe('number');
      expect(typeof metrics.validity).toBe('number');
      expect(typeof metrics.overall).toBe('number');
    });
  });
  
  describe('Data Transformation Consistency', () => {
    it('should transform same data consistently', () => {
      const rawData = [1, 2, 3];
      
      const result1 = DataTransformer.toUnifiedFormat(rawData, 'array');
      const result2 = DataTransformer.toUnifiedFormat(rawData, 'array');
      
      // Results should have same structure
      expect(result1.id).toBeDefined();
      expect(result2.id).toBeDefined();
      expect(result1.data.length).toBe(result2.data.length);
      expect(result1.schema.fields.length).toBe(result2.schema.fields.length);
    });
    
    it('should transform data with same options consistently', () => {
      const rawData = [1, 2, 3];
      const options = {
        dataId: 'test-id',
        dataName: 'Test Data',
        source: 'test-source',
        version: '1.0.0'
      };
      
      const result1 = DataTransformer.toUnifiedFormat(rawData, 'array', options);
      const result2 = DataTransformer.toUnifiedFormat(rawData, 'array', options);
      
      expect(result1.id).toBe(result2.id);
      expect(result1.name).toBe(result2.name);
      expect(result1.metadata.source).toBe(result2.metadata.source);
      expect(result1.metadata.version).toBe(result2.metadata.version);
    });
    
    it('should handle transformation registration consistently', () => {
      const transformation = {
        id: 'test-transform',
        name: 'Test Transformation',
        description: 'Test',
        inputType: 'test',
        outputType: 'unified',
        transform: (data: any) => {
          return DataTransformer.toUnifiedFormat(data, 'array');
        }
      };
      
      DataTransformer.registerTransformation(transformation);
      
      const available = DataTransformer.getAvailableTransformations();
      expect(available.some(t => t.id === 'test-transform')).toBe(true);
      
      // Clean up
      DataTransformer.removeTransformation('test-transform');
    });
  });
  
  describe('Data Validation Consistency', () => {
    it('should validate same data consistently', () => {
      const data: UnifiedDataSet = {
        id: 'test-id',
        name: 'Test Data',
        type: 'tabular',
        data: [
          {
            id: 'point-1',
            timestamp: Date.now(),
            value: 100
          }
        ],
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              required: true
            }
          ]
        },
        metadata: {
          source: 'test',
          lastUpdated: Date.now(),
          version: '1.0.0'
        }
      };
      
      const result1 = DataTransformer.validateData(data);
      const result2 = DataTransformer.validateData(data);
      
      expect(result1.isValid).toBe(result2.isValid);
      expect(result1.errors.length).toBe(result2.errors.length);
      expect(result1.warnings.length).toBe(result2.warnings.length);
    });
    
    it('should calculate quality metrics consistently', () => {
      const data: UnifiedDataSet = {
        id: 'test-id',
        name: 'Test Data',
        type: 'tabular',
        data: [
          {
            id: 'point-1',
            timestamp: Date.now(),
            value: 100,
            metadata: {
              source: 'test',
              quality: 'good'
            }
          }
        ],
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              required: true
            }
          ]
        },
        metadata: {
          source: 'test',
          lastUpdated: Date.now(),
          version: '1.0.0'
        }
      };
      
      const result1 = DataTransformer.validateData(data);
      const result2 = DataTransformer.validateData(data);
      
      expect(result1.metrics.completeness).toBe(result2.metrics.completeness);
      expect(result1.metrics.accuracy).toBe(result2.metrics.accuracy);
      expect(result1.metrics.consistency).toBe(result2.metrics.consistency);
    });
  });
  
  describe('Data Adapters Use Unified Data Protocol', () => {
    it('should accept UnifiedDataSet in data adapters', () => {
      const unifiedData: UnifiedDataSet = {
        id: 'test-id',
        name: 'Test Data',
        type: 'tabular',
        data: [
          {
            id: 'point-1',
            timestamp: Date.now(),
            value: { x: 1, y: 2 }
          }
        ],
        schema: {
          fields: [
            {
              name: 'x',
              type: 'number',
              required: true
            },
            {
              name: 'y',
              type: 'number',
              required: true
            }
          ]
        },
        metadata: {
          source: 'test',
          lastUpdated: Date.now(),
          version: '1.0.0'
        }
      };
      
      // UniversalDataMapper should accept UnifiedDataSet
      const result = UniversalDataMapper.mapData(unifiedData, { chartType: 'bar' });
      
      expect(result).toBeDefined();
      expect(result.data || result.series).toBeDefined();
    });
    
    it('should transform UnifiedDataSet to visualization formats', () => {
      const unifiedData: UnifiedDataSet = {
        id: 'test-id',
        name: 'Test Data',
        type: 'tabular',
        data: [
          {
            id: 'point-1',
            timestamp: Date.now(),
            value: { name: 'A', value: 100 }
          },
          {
            id: 'point-2',
            timestamp: Date.now(),
            value: { name: 'B', value: 200 }
          }
        ],
        schema: {
          fields: [
            {
              name: 'name',
              type: 'string',
              required: true
            },
            {
              name: 'value',
              type: 'number',
              required: true
            }
          ]
        },
        metadata: {
          source: 'test',
          lastUpdated: Date.now(),
          version: '1.0.0'
        }
      };
      
      const result = UniversalDataMapper.mapData(unifiedData, { chartType: 'bar' });
      
      expect(result).toBeDefined();
      expect(result.series || result.data).toBeDefined();
    });
  });
  
  describe('Data Source Managers Use Unified Data Protocol', () => {
    it('should return UnifiedDataSet from DataSourceManager', async () => {
      const manager = DataSourceManager.getInstance();
      
      // Note: This test verifies the interface, not actual data fetching
      // Actual data fetching requires plugin instances which may not be available in tests
      expect(typeof manager.fetchData).toBe('function');
      
      // fetchData should return Promise<UnifiedDataSet>
      // We can't test actual fetching without mocking plugins, but we verify the interface
    });
    
    it('should use UnifiedDataSet in DataPreparationManager', async () => {
      const manager = DataPreparationManager.getInstance();
      
      const unifiedData: UnifiedDataSet = {
        id: 'test-id',
        name: 'Test Data',
        type: 'tabular',
        data: [
          {
            id: 'point-1',
            timestamp: Date.now(),
            value: 100
          }
        ],
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              required: true
            }
          ]
        },
        metadata: {
          source: 'test',
          lastUpdated: Date.now(),
          version: '1.0.0'
        }
      };
      
      // prepareData should accept and return UnifiedDataSet
      const result = await manager.prepareData(unifiedData);
      
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name');
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('schema');
      expect(result).toHaveProperty('metadata');
    });
  });
  
  describe('Transformation Registry Integration', () => {
    it('should register and apply custom transformations', () => {
      TransformationRegistry.register('test-transform', (value) => {
        return value * 2;
      }, {
        name: 'Test Transform',
        description: 'Doubles the value'
      });
      
      expect(TransformationRegistry.has('test-transform')).toBe(true);
      
      const result = TransformationRegistry.apply('test-transform', 5);
      expect(result).toBe(10);
      
      // Clean up
      TransformationRegistry.unregister('test-transform');
    });
    
    it('should maintain transformation metadata', () => {
      TransformationRegistry.register('test-transform', (value) => value, {
        name: 'Test Transform',
        description: 'Test',
        version: '1.0.0'
      });
      
      const metadata = TransformationRegistry.getMetadata('test-transform');
      expect(metadata).toBeDefined();
      expect(metadata?.name).toBe('Test Transform');
      expect(metadata?.description).toBe('Test');
      expect(metadata?.version).toBe('1.0.0');
      
      // Clean up
      TransformationRegistry.unregister('test-transform');
    });
  });
  
  describe('End-to-End Data Flow', () => {
    it('should maintain unified format through entire pipeline', async () => {
      // 1. Transform raw data to unified format
      const rawData = [1, 2, 3, 4, 5];
      const unifiedData = DataTransformer.toUnifiedFormat(rawData, 'array', {
        dataId: 'test-id',
        dataName: 'Test Data',
        source: 'test-source',
        version: '1.0.0'
      });
      
      // 2. Validate unified data
      const validation = DataTransformer.validateData(unifiedData);
      expect(validation.isValid).toBe(true);
      
      // 3. Prepare data (should maintain unified format)
      const dataPrepManager = DataPreparationManager.getInstance();
      const preparedData = await dataPrepManager.prepareData(unifiedData);
      
      expect(preparedData).toHaveProperty('id');
      expect(preparedData).toHaveProperty('name');
      expect(preparedData).toHaveProperty('data');
      expect(preparedData).toHaveProperty('schema');
      expect(preparedData).toHaveProperty('metadata');
      
      // 4. Map to visualization format (should accept unified format)
      const mappedData = UniversalDataMapper.mapData(preparedData, { chartType: 'bar' });
      
      expect(mappedData).toBeDefined();
    });
    
    it('should handle data transformation errors gracefully', () => {
      // Transform invalid data
      const invalidData = null;
      const result = DataTransformer.toUnifiedFormat(invalidData, 'null');
      
      // Should return valid UnifiedDataSet even for invalid input
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name');
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('schema');
      expect(result).toHaveProperty('metadata');
    });
  });
});

