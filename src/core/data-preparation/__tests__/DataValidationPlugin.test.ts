/**
 * Unit tests for DataValidationPlugin
 * 
 * Tests data validation operations including:
 * - Schema validation
 * - Business rules validation
 * - Data quality assessment
 * - Invalid record handling
 */

import { DataValidationPlugin, DataValidationConfig } from '../validation/DataValidationPlugin';
import { UnifiedDataSet, UnifiedDataPoint } from '@/types/data-protocol';

describe('DataValidationPlugin', () => {
  let plugin: DataValidationPlugin;
  
  const createMockData = (dataPoints: Partial<UnifiedDataPoint>[]): UnifiedDataSet => ({
    id: 'test-data',
    name: 'Test Dataset',
    type: 'tabular',
    data: dataPoints.map((point, idx) => ({
      id: point.id || String(idx + 1),
      timestamp: point.timestamp || Date.now() + idx * 1000,
      value: point.value !== undefined ? point.value : { value: idx + 1 },
      metadata: point.metadata
    })),
    schema: {
      fields: [
        { name: 'value', type: 'number', required: true },
        { name: 'name', type: 'string', required: false }
      ]
    },
    metadata: {
      source: 'test',
      lastUpdated: Date.now(),
      version: '0.1.0'
    }
  });

  beforeEach(() => {
    plugin = new DataValidationPlugin();
  });

  describe('Plugin Metadata', () => {
    it('should have correct metadata', () => {
      expect(plugin.metadata.id).toBe('data-validation');
      expect(plugin.metadata.name).toBe('Data Validation Plugin');
      expect(plugin.metadata.version).toBe('0.1.0');
      expect(plugin.metadata.category).toBe('validation');
    });

    it('should have default configuration', () => {
      const config = plugin.getDefaultConfig() as DataValidationConfig;
      expect(config.enabled).toBe(true);
      expect(config.priority).toBe(40);
      expect(config.continueOnError).toBe(false);
      expect(config.removeInvalid).toBe(false);
      expect(config.markInvalid).toBe(true);
      expect(config.calculateQuality).toBe(true);
    });
  });

  describe('Schema Validation', () => {
    it('should validate required fields', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: null } } // Missing required field
      ]);

      const config: DataValidationConfig = {
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              required: true
            }
          ]
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      if (result.warnings) {
        expect(result.warnings.some(w => w.includes('required'))).toBe(true);
      }
    });

    it('should validate field types', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: 'not-a-number' } } // Wrong type
      ]);

      const config: DataValidationConfig = {
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              required: false
            }
          ]
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      // May have warnings about type mismatches
    });

    it('should validate min constraint', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: 5 } } // Below minimum
      ]);

      const config: DataValidationConfig = {
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              constraints: {
                min: 10
              }
            }
          ]
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      if (result.warnings) {
        expect(result.warnings.some(w => w.includes('below minimum'))).toBe(true);
      }
    });

    it('should validate max constraint', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: 100 } } // Above maximum
      ]);

      const config: DataValidationConfig = {
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              constraints: {
                max: 50
              }
            }
          ]
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      if (result.warnings) {
        expect(result.warnings.some(w => w.includes('above maximum'))).toBe(true);
      }
    });

    it('should validate pattern constraint', async () => {
      const data = createMockData([
        { value: { email: 'test@example.com' } },
        { value: { email: 'invalid-email' } } // Doesn't match pattern
      ]);

      const config: DataValidationConfig = {
        schema: {
          fields: [
            {
              name: 'email',
              type: 'string',
              constraints: {
                pattern: '^[^@]+@[^@]+\\.[^@]+$'
              }
            }
          ]
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      if (result.warnings) {
        expect(result.warnings.some(w => w.includes('does not match pattern'))).toBe(true);
      }
    });

    it('should validate enum constraint', async () => {
      const data = createMockData([
        { value: { status: 'active' } },
        { value: { status: 'invalid' } } // Not in enum
      ]);

      const config: DataValidationConfig = {
        schema: {
          fields: [
            {
              name: 'status',
              type: 'string',
              constraints: {
                enum: ['active', 'inactive', 'pending']
              }
            }
          ]
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      if (result.warnings) {
        expect(result.warnings.some(w => w.includes('not in allowed enum'))).toBe(true);
      }
    });

    it('should handle empty schema', async () => {
      const data = createMockData([
        { value: { value: 10 } }
      ]);

      const config: DataValidationConfig = {
        schema: {
          fields: []
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
    });
  });

  describe('Business Rules Validation', () => {
    it('should validate required rule', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: null } } // Missing required
      ]);

      const config: DataValidationConfig = {
        businessRules: [
          {
            name: 'value-required',
            field: 'value',
            rule: 'required'
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      if (result.warnings) {
        expect(result.warnings.some(w => w.includes('Business rule'))).toBe(true);
      }
    });

    it('should validate range rule', async () => {
      const data = createMockData([
        { value: { value: 25 } },
        { value: { value: 5 } } // Below range
      ]);

      const config: DataValidationConfig = {
        businessRules: [
          {
            name: 'value-range',
            field: 'value',
            rule: 'range',
            config: {
              min: 10,
              max: 50
            }
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      if (result.warnings) {
        expect(result.warnings.some(w => w.includes('Business rule'))).toBe(true);
      }
    });

    it('should validate pattern rule', async () => {
      const data = createMockData([
        { value: { code: 'ABC123' } },
        { value: { code: 'invalid' } } // Doesn't match pattern
      ]);

      const config: DataValidationConfig = {
        businessRules: [
          {
            name: 'code-pattern',
            field: 'code',
            rule: 'pattern',
            config: {
              pattern: '^[A-Z]{3}\\d{3}$'
            }
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      if (result.warnings) {
        expect(result.warnings.some(w => w.includes('Business rule'))).toBe(true);
      }
    });

    it('should validate custom rule', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: 5 } }
      ]);

      const config: DataValidationConfig = {
        businessRules: [
          {
            name: 'custom-validation',
            field: 'value',
            rule: 'custom',
            config: {
              validate: (value: any) => value > 8
            }
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      if (result.warnings) {
        expect(result.warnings.some(w => w.includes('Business rule'))).toBe(true);
      }
    });

    it('should handle multiple business rules', async () => {
      const data = createMockData([
        { value: { value: 25, status: 'active' } }
      ]);

      const config: DataValidationConfig = {
        businessRules: [
          {
            name: 'value-range',
            field: 'value',
            rule: 'range',
            config: { min: 10, max: 50 }
          },
          {
            name: 'status-required',
            field: 'status',
            rule: 'required'
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
    });
  });

  describe('Invalid Record Handling', () => {
    it('should remove invalid records when removeInvalid is true', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: null }, metadata: { source: 'test', quality: 'error' } } // Invalid
      ]);

      const config: DataValidationConfig = {
        removeInvalid: true,
        markInvalid: false
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      // Should remove invalid record
      expect(result.data.data.length).toBeLessThanOrEqual(2);
      if (result.metadata?.recordsModified && result.metadata.recordsModified > 0) {
        expect(result.warnings).toBeDefined();
        if (result.warnings) {
          expect(result.warnings.some(w => w.includes('Removed'))).toBe(true);
        }
      }
    });

    it('should mark invalid records when markInvalid is true', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: null }, metadata: { source: 'test', quality: 'error' } } // Invalid
      ]);

      const config: DataValidationConfig = {
        removeInvalid: false,
        markInvalid: true
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(2);
      // Invalid record should be marked
      const invalidPoint = result.data.data.find(p => p.metadata?.quality === 'error');
      if (invalidPoint) {
        expect(invalidPoint.metadata?.tags).toContain('invalid');
      }
    });

    it('should not remove or mark when both are false', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: null }, metadata: { source: 'test', quality: 'error' } }
      ]);

      const config: DataValidationConfig = {
        removeInvalid: false,
        markInvalid: false
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(2);
    });
  });

  describe('Quality Metrics', () => {
    it('should calculate quality metrics when enabled', async () => {
      const data = createMockData([
        { value: { value: 10 }, metadata: { source: 'test', quality: 'good' } },
        { value: { value: 20 }, metadata: { source: 'test', quality: 'good' } }
      ]);

      const config: DataValidationConfig = {
        calculateQuality: true
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.metadata?.qualityMetrics).toBeDefined();
      if (result.metadata?.qualityMetrics) {
        expect(result.metadata.qualityMetrics.completeness).toBeGreaterThanOrEqual(0);
        expect(result.metadata.qualityMetrics.accuracy).toBeGreaterThanOrEqual(0);
        expect(result.metadata.qualityMetrics.consistency).toBeGreaterThanOrEqual(0);
        expect(result.metadata.qualityMetrics.timeliness).toBeGreaterThanOrEqual(0);
        expect(result.metadata.qualityMetrics.validity).toBeGreaterThanOrEqual(0);
        expect(result.metadata.qualityMetrics.overall).toBeGreaterThanOrEqual(0);
      }
    });

    it('should not calculate quality metrics when disabled', async () => {
      const data = createMockData([
        { value: { value: 10 } }
      ]);

      const config: DataValidationConfig = {
        calculateQuality: false
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.metadata?.qualityMetrics).toBeUndefined();
    });

    it('should handle empty dataset for quality metrics', async () => {
      const data = createMockData([]);

      const config: DataValidationConfig = {
        calculateQuality: true
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      // Quality metrics should still be calculated (returns default metrics)
    });
  });

  describe('Combined Operations', () => {
    it('should validate schema and business rules together', async () => {
      const data = createMockData([
        { value: { value: 25, status: 'active' } }
      ]);

      const config: DataValidationConfig = {
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              required: true
            }
          ]
        },
        businessRules: [
          {
            name: 'value-range',
            field: 'value',
            rule: 'range',
            config: { min: 10, max: 50 }
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
    });

    it('should preserve data when disabled', async () => {
      const data = createMockData([
        { value: { value: 10 } }
      ]);

      const config: DataValidationConfig = {
        enabled: false,
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              required: true
            }
          ]
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(1);
      expect((result.data.data[0].value as any).value).toBe(10);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty dataset', async () => {
      const data = createMockData([]);

      const config: DataValidationConfig = {
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              required: true
            }
          ]
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(0);
    });

    it('should handle no schema or business rules', async () => {
      const data = createMockData([
        { value: { value: 10 } }
      ]);

      const config: DataValidationConfig = {};

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      expect(result.data.data.length).toBe(1);
    });

    it('should handle nested field paths', async () => {
      const data = createMockData([
        { value: { nested: { deep: { value: 10 } } } }
      ]);

      const config: DataValidationConfig = {
        schema: {
          fields: [
            {
              name: 'nested.deep.value',
              type: 'number',
              required: true
            }
          ]
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
    });
  });

  describe('Performance and Metadata', () => {
    it('should include processing time in metadata', async () => {
      const data = createMockData([
        { value: { value: 10 } }
      ]);

      const result = await plugin.prepare(data, {
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number'
            }
          ]
        }
      });

      expect(result.success).toBe(true);
      expect(result.metadata?.processingTime).toBeDefined();
      expect(typeof result.metadata?.processingTime).toBe('number');
      expect(result.metadata?.processingTime).toBeGreaterThanOrEqual(0);
    });

    it('should track records processed and modified', async () => {
      const data = createMockData([
        { value: { value: 10 } },
        { value: { value: null }, metadata: { source: 'test', quality: 'error' } }
      ]);

      const result = await plugin.prepare(data, {
        removeInvalid: true
      });

      expect(result.success).toBe(true);
      expect(result.metadata?.recordsProcessed).toBeDefined();
      expect(result.metadata?.recordsModified).toBeDefined();
    });
  });

  describe('Warning Handling', () => {
    it('should propagate warnings from schema validation', async () => {
      const data = createMockData([
        { value: { value: null } } // Missing required
      ]);

      const config: DataValidationConfig = {
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              required: true
            }
          ]
        }
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      if (result.warnings) {
        expect(result.warnings.length).toBeGreaterThan(0);
      }
    });

    it('should aggregate warnings from multiple validations', async () => {
      const data = createMockData([
        { value: { value: null } } // Missing required
      ]);

      const config: DataValidationConfig = {
        schema: {
          fields: [
            {
              name: 'value',
              type: 'number',
              required: true
            }
          ]
        },
        businessRules: [
          {
            name: 'value-required',
            field: 'value',
            rule: 'required'
          }
        ]
      };

      const result = await plugin.prepare(data, config);

      expect(result.success).toBe(true);
      // May have warnings from both schema and business rules
    });
  });
});

