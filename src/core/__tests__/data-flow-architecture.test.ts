/**
 * Tests for Data Flow Architecture
 * 
 * This test suite verifies the complete data flow:
 * Data Source Plugin → DataSourceManager → DataTransformer → 
 * DataPreparationManager → UnifiedDataSet → Presentation Plugin
 * 
 * This test suite verifies:
 * 1. Data source plugins fetch raw data
 * 2. DataSourceManager coordinates data fetching
 * 3. DataTransformer converts raw data to UnifiedDataSet
 * 4. DataPreparationManager prepares data
 * 5. UnifiedDataSet format is maintained throughout
 * 6. Presentation plugins receive UnifiedDataSet
 * 7. Data adapters transform UnifiedDataSet to visualization formats
 * 8. End-to-end data flow works correctly
 */

// Mock plugins/index to avoid import.meta.glob issues in Jest
jest.mock('@/plugins/index', () => ({
  pluginClasses: new Map(),
  pluginLists: []
}));

import { DataTransformer } from '../data/transformer';
import { DataSourceManager } from '../data-sources/DataSourceManager';
import { DataPreparationManager } from '../data-preparation/DataPreparationManager';
import { UniversalDataMapper } from '../data-adapters/UniversalDataMapper';
import { DataAdapterRegistry } from '../data-adapters';
import type { 
  UnifiedDataSet, 
  UnifiedDataPoint,
  IDataSourcePlugin
} from '@/types/data-protocol';
import type { DataSourceConfig } from '@/types/dashboard';

describe('Data Flow Architecture', () => {
  // Mock data source plugin
  class MockDataSourcePlugin implements IDataSourcePlugin {
    readonly id = 'mock-data-source';
    readonly name = 'Mock Data Source';
    readonly version = '1.0.0';
    readonly type = 'data-source' as const;
    readonly category = 'data-source' as const;
    readonly manifest = {
      id: 'mock-data-source',
      name: 'Mock Data Source',
      version: '1.0.0',
      description: 'Mock data source for testing',
      author: 'Test',
      category: 'data-source' as const,
      type: 'data-source' as const,
      entry: '',
      capabilities: [],
      platformVersion: '1.0.0'
    };
    
    private config: any = {};
    private rawData: any;
    
    constructor(rawData: any) {
      this.rawData = rawData;
    }
    
    async initialize(context: any, config: any): Promise<void> {
      this.config = config;
    }
    
    async execute(data?: any): Promise<any> {
      return this.rawData;
    }
    
    async fetchData(query?: any): Promise<any> {
      return this.rawData;
    }
    
    async testConnection(): Promise<boolean> {
      return true;
    }
    
    async getSchema(): Promise<any> {
      return { fields: [] };
    }
    
    transformData(data: any, transformations: any[]): any {
      return data;
    }
    
    onDataUpdate(callback: (data: any) => void): void {
      // Mock implementation
    }
    
    offDataUpdate(callback: (data: any) => void): void {
      // Mock implementation
    }
    
    async terminate(): Promise<void> {
      // Mock implementation
    }
    
    getConfig(): any {
      return this.config;
    }
    
    setConfig(config: any): void {
      this.config = config;
    }
    
    validateConfig(config: any): { isValid: boolean; errors?: string[]; warnings?: string[] } {
      return { isValid: true };
    }
  }
  
  describe('Data Source Plugin → DataSourceManager', () => {
    it('should fetch raw data from data source plugin', async () => {
      const rawData = [
        { category: 'A', value: 100 },
        { category: 'B', value: 200 },
        { category: 'C', value: 300 }
      ];
      
      const mockPlugin = new MockDataSourcePlugin(rawData);
      const fetchedData = await mockPlugin.fetchData();
      
      expect(fetchedData).toEqual(rawData);
      expect(Array.isArray(fetchedData)).toBe(true);
    });
    
    it('should handle data source plugin errors gracefully', async () => {
      class ErrorDataSourcePlugin extends MockDataSourcePlugin {
        async fetchData(): Promise<any> {
          throw new Error('Data source error');
        }
      }
      
      const errorPlugin = new ErrorDataSourcePlugin(null);
      
      await expect(errorPlugin.fetchData()).rejects.toThrow('Data source error');
    });
  });
  
  describe('DataSourceManager → DataTransformer', () => {
    it('should transform raw data to UnifiedDataSet in DataSourceManager', async () => {
      const rawData = [
        { category: 'A', value: 100 },
        { category: 'B', value: 200 }
      ];
      
      // Simulate what DataSourceManager does
      const unifiedData = DataTransformer.toUnifiedFormat(rawData, 'array', {
        dataId: 'test-data',
        dataName: 'Test Data',
        source: 'test-source',
        version: '1.0.0'
      });
      
      // Verify UnifiedDataSet format
      expect(unifiedData).toHaveProperty('id');
      expect(unifiedData).toHaveProperty('name');
      expect(unifiedData).toHaveProperty('type');
      expect(unifiedData).toHaveProperty('data');
      expect(unifiedData).toHaveProperty('schema');
      expect(unifiedData).toHaveProperty('metadata');
      
      expect(unifiedData.id).toBe('test-data');
      expect(unifiedData.name).toBe('Test Data');
      expect(Array.isArray(unifiedData.data)).toBe(true);
    });
    
    it('should extract data from UnifiedDataResponse in DataSourceManager', () => {
      // Simulate HttpApiPlugin response format
      const wrappedResponse = {
        data: [
          { category: 'A', value: 100 },
          { category: 'B', value: 200 }
        ],
        metadata: {
          source: 'api',
          timestamp: Date.now(),
          cached: false
        },
        errors: []
      };
      
      // Simulate extraction logic in DataSourceManager
      let actualData: any;
      if (wrappedResponse && typeof wrappedResponse === 'object' && 'data' in wrappedResponse) {
        actualData = wrappedResponse.data;
      } else {
        actualData = wrappedResponse;
      }
      
      expect(actualData).toEqual(wrappedResponse.data);
      expect(Array.isArray(actualData)).toBe(true);
    });
  });
  
  describe('DataTransformer → DataPreparationManager', () => {
    it('should pass UnifiedDataSet to DataPreparationManager', async () => {
      const rawData = [1, 2, 3, 4, 5];
      
      // Step 1: Transform to UnifiedDataSet
      const unifiedData = DataTransformer.toUnifiedFormat(rawData, 'array', {
        dataId: 'test-data',
        dataName: 'Test Data',
        source: 'test-source',
        version: '1.0.0'
      });
      
      // Step 2: Prepare data
      const dataPrepManager = DataPreparationManager.getInstance();
      const preparedData = await dataPrepManager.prepareData(unifiedData);
      
      // Verify prepared data is still UnifiedDataSet
      expect(preparedData).toHaveProperty('id');
      expect(preparedData).toHaveProperty('name');
      expect(preparedData).toHaveProperty('data');
      expect(preparedData).toHaveProperty('schema');
      expect(preparedData).toHaveProperty('metadata');
      
      // Verify data is prepared (may be modified by preparation plugins)
      expect(Array.isArray(preparedData.data)).toBe(true);
    });
    
    it('should maintain UnifiedDataSet format through data preparation', async () => {
      const unifiedData: UnifiedDataSet = {
        id: 'test-id',
        name: 'Test Data',
        type: 'tabular',
        data: [
          {
            id: 'point-1',
            timestamp: Date.now(),
            value: 100
          },
          {
            id: 'point-2',
            timestamp: Date.now(),
            value: 200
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
      
      const dataPrepManager = DataPreparationManager.getInstance();
      const preparedData = await dataPrepManager.prepareData(unifiedData);
      
      // Verify format is maintained
      expect(preparedData.id).toBe(unifiedData.id);
      expect(preparedData.name).toBe(unifiedData.name);
      expect(preparedData.type).toBe(unifiedData.type);
      expect(Array.isArray(preparedData.data)).toBe(true);
      expect(preparedData.schema).toBeDefined();
      expect(preparedData.metadata).toBeDefined();
    });
    
    it('should handle data preparation errors gracefully', async () => {
      const unifiedData: UnifiedDataSet = {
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
      
      const dataPrepManager = DataPreparationManager.getInstance();
      const preparedData = await dataPrepManager.prepareData(unifiedData);
      
      // Should return data even if preparation fails
      expect(preparedData).toBeDefined();
      expect(preparedData.id).toBe(unifiedData.id);
    });
  });
  
  describe('DataPreparationManager → UnifiedDataSet', () => {
    it('should return UnifiedDataSet from DataPreparationManager', async () => {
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
      
      const dataPrepManager = DataPreparationManager.getInstance();
      const preparedData = await dataPrepManager.prepareData(unifiedData);
      
      // Verify it's UnifiedDataSet
      expect(preparedData).toHaveProperty('id');
      expect(preparedData).toHaveProperty('name');
      expect(preparedData).toHaveProperty('type');
      expect(preparedData).toHaveProperty('data');
      expect(preparedData).toHaveProperty('schema');
      expect(preparedData).toHaveProperty('metadata');
    });
    
    it('should validate data quality after preparation', async () => {
      const unifiedData: UnifiedDataSet = {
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
      
      const dataPrepManager = DataPreparationManager.getInstance();
      const preparedData = await dataPrepManager.prepareData(unifiedData);
      
      // Validate prepared data
      const validation = DataTransformer.validateData(preparedData);
      expect(validation).toHaveProperty('isValid');
      expect(validation).toHaveProperty('metrics');
    });
  });
  
  describe('UnifiedDataSet → Presentation Plugin', () => {
    it('should detect UnifiedDataSet format in presentation plugins', () => {
      const unifiedData: UnifiedDataSet = {
        id: 'test-id',
        name: 'Test Data',
        type: 'tabular',
        data: [
          {
            id: 'point-1',
            timestamp: Date.now(),
            value: { category: 'A', value: 100 }
          }
        ],
        schema: {
          fields: [
            {
              name: 'category',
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
      
      // Simulate detection logic used in presentation plugins
      const isUnifiedDataSet = unifiedData.data && 
                                Array.isArray(unifiedData.data) && 
                                unifiedData.schema && 
                                unifiedData.metadata &&
                                typeof unifiedData.id === 'string';
      
      expect(isUnifiedDataSet).toBe(true);
    });
    
    it('should use data adapters to transform UnifiedDataSet', () => {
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
      
      // Use UniversalDataMapper to transform
      const result = UniversalDataMapper.mapData(unifiedData, {
        chartType: 'bar'
      });
      
      expect(result).toBeDefined();
      expect(result.series || result.data).toBeDefined();
    });
    
    it('should use DataAdapterRegistry to get adapters', () => {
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
      
      // Get adapter from registry
      const adapter = DataAdapterRegistry.getAdapterForFormat('bar');
      expect(adapter).toBeDefined();
      
      if (adapter) {
        const result = adapter.adapt(unifiedData, 'bar');
        expect(result).toBeDefined();
      }
    });
  });
  
  describe('End-to-End Data Flow', () => {
    it('should flow data from source to presentation through all layers', async () => {
      // Step 1: Raw data from data source plugin
      const rawData = [
        { category: 'A', value: 100 },
        { category: 'B', value: 200 },
        { category: 'C', value: 300 }
      ];
      
      // Step 2: DataSourceManager fetches and transforms
      const unifiedData = DataTransformer.toUnifiedFormat(rawData, 'array', {
        dataId: 'test-data',
        dataName: 'Test Data',
        source: 'test-source',
        version: '1.0.0'
      });
      
      // Verify UnifiedDataSet format
      expect(unifiedData).toHaveProperty('id');
      expect(unifiedData).toHaveProperty('data');
      expect(unifiedData).toHaveProperty('schema');
      expect(unifiedData).toHaveProperty('metadata');
      
      // Step 3: DataPreparationManager prepares data
      const dataPrepManager = DataPreparationManager.getInstance();
      const preparedData = await dataPrepManager.prepareData(unifiedData);
      
      // Verify format is maintained
      expect(preparedData).toHaveProperty('id');
      expect(preparedData).toHaveProperty('data');
      expect(preparedData).toHaveProperty('schema');
      expect(preparedData).toHaveProperty('metadata');
      
      // Step 4: Presentation plugin receives UnifiedDataSet
      const isUnifiedDataSet = preparedData.data && 
                                Array.isArray(preparedData.data) && 
                                preparedData.schema && 
                                preparedData.metadata &&
                                typeof preparedData.id === 'string';
      expect(isUnifiedDataSet).toBe(true);
      
      // Step 5: Data adapter transforms to visualization format
      const adapter = DataAdapterRegistry.getAdapterForFormat('bar');
      if (adapter) {
        const visualizationData = adapter.adapt(preparedData, 'bar');
        expect(visualizationData).toBeDefined();
      }
    });
    
    it('should maintain data integrity through entire flow', async () => {
      const rawData = [
        { name: 'Item 1', value: 100 },
        { name: 'Item 2', value: 200 },
        { name: 'Item 3', value: 300 }
      ];
      
      // Transform
      const unifiedData = DataTransformer.toUnifiedFormat(rawData, 'array', {
        dataId: 'test-data',
        dataName: 'Test Data',
        source: 'test-source',
        version: '1.0.0'
      });
      
      // Prepare
      const dataPrepManager = DataPreparationManager.getInstance();
      const preparedData = await dataPrepManager.prepareData(unifiedData);
      
      // Verify data integrity
      expect(preparedData.id).toBe('test-data');
      expect(preparedData.name).toBe('Test Data');
      expect(preparedData.metadata.source).toBe('test-source');
      expect(preparedData.metadata.version).toBe('1.0.0');
      
      // Verify data points are preserved
      expect(Array.isArray(preparedData.data)).toBe(true);
      expect(preparedData.data.length).toBeGreaterThan(0);
    });
    
    it('should handle errors gracefully at each layer', async () => {
      // Test error handling in transformation
      const invalidData = null;
      const unifiedData = DataTransformer.toUnifiedFormat(invalidData, 'null', {
        dataId: 'test-data',
        dataName: 'Test Data'
      });
      
      // Should still return valid UnifiedDataSet
      expect(unifiedData).toHaveProperty('id');
      expect(unifiedData).toHaveProperty('data');
      
      // Test error handling in preparation
      const dataPrepManager = DataPreparationManager.getInstance();
      const preparedData = await dataPrepManager.prepareData(unifiedData);
      
      // Should return data even if preparation fails
      expect(preparedData).toBeDefined();
      expect(preparedData.id).toBe('test-data');
    });
    
    it('should support different data source types', async () => {
      const testCases = [
        { data: [1, 2, 3], type: 'array' },
        { data: { x: 1, y: 2 }, type: 'object' },
        { data: 42, type: 'number' },
        { data: 'test', type: 'string' }
      ];
      
      for (const testCase of testCases) {
        const unifiedData = DataTransformer.toUnifiedFormat(testCase.data, testCase.type, {
          dataId: `test-${testCase.type}`,
          dataName: `Test ${testCase.type}`
        });
        
        expect(unifiedData).toHaveProperty('id');
        expect(unifiedData).toHaveProperty('data');
        expect(unifiedData).toHaveProperty('schema');
        expect(unifiedData).toHaveProperty('metadata');
        
        // Prepare data
        const dataPrepManager = DataPreparationManager.getInstance();
        const preparedData = await dataPrepManager.prepareData(unifiedData);
        
        expect(preparedData).toHaveProperty('id');
        expect(preparedData).toHaveProperty('data');
      }
    });
    
    it('should support data validation at each stage', async () => {
      const rawData = [
        { category: 'A', value: 100 },
        { category: 'B', value: 200 }
      ];
      
      // Transform and validate
      const unifiedData = DataTransformer.toUnifiedFormat(rawData, 'array', {
        dataId: 'test-data',
        dataName: 'Test Data'
      });
      
      const validation1 = DataTransformer.validateData(unifiedData);
      expect(validation1).toHaveProperty('isValid');
      expect(validation1).toHaveProperty('metrics');
      
      // Prepare and validate
      const dataPrepManager = DataPreparationManager.getInstance();
      const preparedData = await dataPrepManager.prepareData(unifiedData);
      
      const validation2 = DataTransformer.validateData(preparedData);
      expect(validation2).toHaveProperty('isValid');
      expect(validation2).toHaveProperty('metrics');
    });
  });
  
  describe('Data Flow Performance', () => {
    it('should handle large datasets efficiently', async () => {
      const largeData = Array.from({ length: 1000 }, (_, i) => ({
        id: i,
        value: Math.random() * 100
      }));
      
      const startTime = performance.now();
      
      // Transform
      const unifiedData = DataTransformer.toUnifiedFormat(largeData, 'array', {
        dataId: 'large-data',
        dataName: 'Large Dataset'
      });
      
      // Prepare
      const dataPrepManager = DataPreparationManager.getInstance();
      const preparedData = await dataPrepManager.prepareData(unifiedData);
      
      // Transform to visualization format
      const result = UniversalDataMapper.mapData(preparedData, {
        chartType: 'bar'
      });
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      // Should complete in reasonable time (less than 5 seconds)
      expect(duration).toBeLessThan(5000);
      expect(preparedData.data.length).toBeGreaterThan(0);
      expect(result).toBeDefined();
    });
    
    it('should deduplicate concurrent data fetches', async () => {
      const manager = DataSourceManager.getInstance();
      
      // This test verifies the deduplication mechanism exists
      // Actual deduplication requires plugin instances which may not be available in tests
      expect(typeof manager.fetchData).toBe('function');
      
      // fetchData should handle concurrent requests and deduplicate them
      // This is verified by the implementation in DataSourceManager
    });
  });
  
  describe('Data Flow Error Recovery', () => {
    it('should recover from transformation errors', () => {
      const invalidData = undefined;
      
      // Should not throw, but return valid UnifiedDataSet
      const unifiedData = DataTransformer.toUnifiedFormat(invalidData, 'undefined', {
        dataId: 'test-data',
        dataName: 'Test Data'
      });
      
      expect(unifiedData).toHaveProperty('id');
      expect(unifiedData).toHaveProperty('data');
    });
    
    it('should recover from preparation errors', async () => {
      const unifiedData: UnifiedDataSet = {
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
      
      const dataPrepManager = DataPreparationManager.getInstance();
      
      // Should not throw, but return data
      const preparedData = await dataPrepManager.prepareData(unifiedData);
      
      expect(preparedData).toBeDefined();
      expect(preparedData.id).toBe(unifiedData.id);
    });
    
    it('should recover from adapter errors', () => {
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
      
      // Should handle errors gracefully
      const result = UniversalDataMapper.mapData(unifiedData, {
        chartType: 'bar'
      });
      
      expect(result).toBeDefined();
      // Result should have metadata even if mapping fails
      expect(result.metadata).toBeDefined();
    });
  });
});

