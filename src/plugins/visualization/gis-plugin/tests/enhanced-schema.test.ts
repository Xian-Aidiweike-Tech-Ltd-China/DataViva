import { GIS_PLUGIN_SCHEMA, validateGISConfig } from '../src/schemas';

describe('Enhanced GIS Plugin Schema', () => {
  describe('Schema Structure', () => {
    test('should have proper schema structure', () => {
      expect(GIS_PLUGIN_SCHEMA.$schema).toBe('http://json-schema.org/draft-07/schema#');
      expect(GIS_PLUGIN_SCHEMA.title).toBe('GIS Plugin Configuration');
      expect(GIS_PLUGIN_SCHEMA.type).toBe('object');
    });

    test('should have coordinate system definitions', () => {
      expect(GIS_PLUGIN_SCHEMA.definitions.Coordinate).toBeDefined();
      expect(GIS_PLUGIN_SCHEMA.definitions.Entity).toBeDefined();
      expect(GIS_PLUGIN_SCHEMA.definitions.Camera).toBeDefined();
    });

    test('should have coordinate system properties', () => {
      const coordinateDef = GIS_PLUGIN_SCHEMA.definitions.Coordinate;
      expect(coordinateDef.properties.coordinateSystem).toBeDefined();
      expect(coordinateDef.properties.accuracy).toBeDefined();
      expect(coordinateDef.properties.source).toBeDefined();
    });
  });

  describe('Configuration Validation', () => {
    test('should validate valid configuration', () => {
      const validConfig = {
        initialView: {
          longitude: 116.4074,
          latitude: 39.9042,
          height: 10000,
          coordinateSystem: 'GCJ02'
        },
        coordinateSystem: {
          input: 'GCJ02',
          output: 'WGS84',
          autoDetect: false
        },
        entities: [
          {
            id: 'test-point',
            type: 'point',
            position: {
              longitude: 116.4074,
              latitude: 39.9042,
              coordinateSystem: 'GCJ02'
            }
          }
        ]
      };

      const result = validateGISConfig(validConfig);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should reject invalid longitude', () => {
      const invalidConfig = {
        entities: [
          {
            id: 'test-point',
            type: 'point',
            position: {
              longitude: 200, // Invalid longitude
              latitude: 39.9042
            }
          }
        ]
      };

      const result = validateGISConfig(invalidConfig);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Entity test-point position longitude must be between -180 and 180');
    });

    test('should reject invalid latitude', () => {
      const invalidConfig = {
        entities: [
          {
            id: 'test-point',
            type: 'point',
            position: {
              longitude: 116.4074,
              latitude: 100 // Invalid latitude
            }
          }
        ]
      };

      const result = validateGISConfig(invalidConfig);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Entity test-point position latitude must be between -90 and 90');
    });

    test('should reject invalid coordinate system', () => {
      const invalidConfig = {
        entities: [
          {
            id: 'test-point',
            type: 'point',
            position: {
              longitude: 116.4074,
              latitude: 39.9042,
              coordinateSystem: 'INVALID'
            }
          }
        ]
      };

      const result = validateGISConfig(invalidConfig);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Entity test-point position coordinateSystem must be one of: WGS84, GCJ02, BD09');
    });

    test('should reject entity without id', () => {
      const invalidConfig = {
        entities: [
          {
            type: 'point',
            position: {
              longitude: 116.4074,
              latitude: 39.9042
            }
          }
        ]
      };

      const result = validateGISConfig(invalidConfig);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Entity at index 0 must have an id');
    });

    test('should reject entity without type', () => {
      const invalidConfig = {
        entities: [
          {
            id: 'test-point',
            position: {
              longitude: 116.4074,
              latitude: 39.9042
            }
          }
        ]
      };

      const result = validateGISConfig(invalidConfig);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Entity test-point must have a type');
    });

    test('should reject model entity without modelUrl', () => {
      const invalidConfig = {
        entities: [
          {
            id: 'test-model',
            type: 'model',
            position: {
              longitude: 116.4074,
              latitude: 39.9042
            }
          }
        ]
      };

      const result = validateGISConfig(invalidConfig);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Model entity test-model must have a modelUrl');
    });

    test('should reject polyline with insufficient positions', () => {
      const invalidConfig = {
        entities: [
          {
            id: 'test-polyline',
            type: 'polyline',
            positions: [
              {
                longitude: 116.4074,
                latitude: 39.9042
              }
            ]
          }
        ]
      };

      const result = validateGISConfig(invalidConfig);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Polyline entity test-polyline must have at least 2 positions');
    });

    test('should reject polygon with insufficient positions', () => {
      const invalidConfig = {
        entities: [
          {
            id: 'test-polygon',
            type: 'polygon',
            positions: [
              {
                longitude: 116.4074,
                latitude: 39.9042
              },
              {
                longitude: 121.4737,
                latitude: 31.2304
              }
            ]
          }
        ]
      };

      const result = validateGISConfig(invalidConfig);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Polygon entity test-polygon must have at least 3 positions');
    });

    test('should warn about same input/output coordinate systems', () => {
      const config = {
        coordinateSystem: {
          input: 'WGS84',
          output: 'WGS84',
          autoDetect: false
        }
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Input and output coordinate systems should be different when autoDetect is false');
    });

    test('should validate positions array', () => {
      const config = {
        entities: [
          {
            id: 'test-polyline',
            type: 'polyline',
            positions: [
              {
                longitude: 116.4074,
                latitude: 39.9042,
                coordinateSystem: 'GCJ02'
              },
              {
                longitude: 200, // Invalid longitude
                latitude: 31.2304
              }
            ]
          }
        ]
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Entity test-polyline position 1 longitude must be between -180 and 180');
    });
  });

  describe('Coordinate System Features', () => {
    test('should support coordinate system specification', () => {
      const config = {
        entities: [
          {
            id: 'test-point',
            type: 'point',
            position: {
              longitude: 116.4074,
              latitude: 39.9042,
              coordinateSystem: 'GCJ02',
              accuracy: 5,
              source: 'amap'
            },
            properties: {
              coordinateSystem: 'GCJ02',
              accuracy: 5,
              source: 'amap'
            }
          }
        ]
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });

    test('should support height specification', () => {
      const config = {
        entities: [
          {
            id: 'test-point',
            type: 'point',
            position: {
              longitude: 116.4074,
              latitude: 39.9042,
              height: 100
            }
          }
        ]
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });

    test('should reject negative height', () => {
      const config = {
        entities: [
          {
            id: 'test-point',
            type: 'point',
            position: {
              longitude: 116.4074,
              latitude: 39.9042,
              height: -100
            }
          }
        ]
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Entity test-point position height must be a positive number');
    });
  });

  describe('Entity Properties', () => {
    test('should support comprehensive entity properties', () => {
      const config = {
        entities: [
          {
            id: 'test-entity',
            type: 'point',
            position: {
              longitude: 116.4074,
              latitude: 39.9042
            },
            properties: {
              name: 'Test Entity',
              description: 'A test entity',
              coordinateSystem: 'WGS84',
              accuracy: 5,
              source: 'gps',
              category: 'test',
              status: 'active',
              metadata: {
                custom: 'value'
              }
            },
            style: {
              color: '#ff0000',
              opacity: 0.8,
              size: 20
            },
            visibility: {
              show: true,
              distanceDisplayCondition: {
                near: 0,
                far: 100000
              }
            },
            interactions: {
              clickable: true,
              hoverable: true,
              selectable: true
            }
          }
        ]
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });
  });

  describe('Model Entity Validation', () => {
    test('should validate model entity with all properties', () => {
      const config = {
        entities: [
          {
            id: 'test-model',
            type: 'model',
            position: {
              longitude: 116.4074,
              latitude: 39.9042,
              height: 0
            },
            modelUrl: '/models/test.glb',
            scale: 1.5,
            rotation: {
              x: 0,
              y: 90,
              z: 0
            },
            properties: {
              name: 'Test Model',
              coordinateSystem: 'WGS84'
            },
            style: {
              material: {
                color: '#cccccc',
                metallic: 0.2,
                roughness: 0.8
              }
            }
          }
        ]
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });
  });
});
