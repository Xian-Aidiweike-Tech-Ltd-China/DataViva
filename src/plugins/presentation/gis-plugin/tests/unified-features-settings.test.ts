import { GIS_PLUGIN_SCHEMA, validateGISConfig } from '../src/schemas';

describe('Unified Cesium and Three.js Features Settings', () => {
  describe('Unified Material Settings', () => {
    test('should have ModelMaterialSettings definition', () => {
      expect(GIS_PLUGIN_SCHEMA.definitions.ModelMaterialSettings).toBeDefined();
      const materialSettings = GIS_PLUGIN_SCHEMA.definitions.ModelMaterialSettings;
      expect(materialSettings.type).toBe('object');
      expect(materialSettings.description).toContain('Unified material settings');
    });

    test('should have all common material properties', () => {
      const materialSettings = GIS_PLUGIN_SCHEMA.definitions.ModelMaterialSettings;
      const props = materialSettings.properties;

      // Common properties
      expect(props.color).toBeDefined();
      expect(props.opacity).toBeDefined();
      expect(props.metallic).toBeDefined();
      expect(props.roughness).toBeDefined();
      expect(props.emissive).toBeDefined();
      expect(props.emissiveIntensity).toBeDefined();
    });

    test('should have Three.js specific material properties', () => {
      const materialSettings = GIS_PLUGIN_SCHEMA.definitions.ModelMaterialSettings;
      const props = materialSettings.properties;

      expect(props.type).toBeDefined();
      expect(props.metalness).toBeDefined();
      expect(props.shininess).toBeDefined();
      expect(props.specular).toBeDefined();
      expect(props.side).toBeDefined();
      expect(props.wireframe).toBeDefined();
      expect(props.flatShading).toBeDefined();
      expect(props.map).toBeDefined();
      expect(props.normalMap).toBeDefined();
      expect(props.bumpMap).toBeDefined();
    });

    test('should use unified material in BaseModelTypeSettings', () => {
      const baseSettings = GIS_PLUGIN_SCHEMA.definitions.BaseModelTypeSettings;
      expect(baseSettings.properties.material).toBeDefined();
      expect(baseSettings.properties.material.$ref).toBe('#/definitions/ModelMaterialSettings');
    });

    test('should accept unified material settings for Cesium model', () => {
      const config = {
        entities: [
          {
            id: 'test-material-cesium',
            type: 'model',
            modelUrl: 'test.gltf',
            modelTypeSettings: {
              material: {
                color: '#ff0000',
                metallic: 0.8,
                roughness: 0.2,
                opacity: 0.9,
                emissive: '#00ff00',
                emissiveIntensity: 0.5
              }
            }
          }
        ]
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });

    test('should accept unified material settings for Three.js model', () => {
      const config = {
        entities: [
          {
            id: 'test-material-threejs',
            type: 'model',
            modelUrl: 'test.fbx',
            modelTypeSettings: {
              material: {
                type: 'standard',
                color: '#0000ff',
                metallic: 0.5,
                metalness: 0.5, // Three.js compatibility
                roughness: 0.5,
                opacity: 1.0,
                transparent: true,
                wireframe: false,
                map: 'texture.jpg',
                normalMap: 'normal.jpg'
              }
            }
          }
        ]
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });
  });

  describe('Unified Shadow Settings', () => {
    test('should have ModelShadowSettings definition', () => {
      expect(GIS_PLUGIN_SCHEMA.definitions.ModelShadowSettings).toBeDefined();
      const shadowSettings = GIS_PLUGIN_SCHEMA.definitions.ModelShadowSettings;
      expect(shadowSettings.type).toBe('object');
      expect(shadowSettings.description).toContain('Unified shadow settings');
    });

    test('should have all common shadow properties', () => {
      const shadowSettings = GIS_PLUGIN_SCHEMA.definitions.ModelShadowSettings;
      const props = shadowSettings.properties;

      expect(props.enabled).toBeDefined();
      expect(props.cast).toBeDefined();
      expect(props.receive).toBeDefined();
    });

    test('should have Cesium specific shadow properties', () => {
      const shadowSettings = GIS_PLUGIN_SCHEMA.definitions.ModelShadowSettings;
      const props = shadowSettings.properties;

      expect(props.mode).toBeDefined();
      expect(props.mode.enum).toEqual(['ENABLED', 'DISABLED', 'CAST_ONLY', 'RECEIVE_ONLY']);
    });

    test('should have Three.js specific shadow properties', () => {
      const shadowSettings = GIS_PLUGIN_SCHEMA.definitions.ModelShadowSettings;
      const props = shadowSettings.properties;

      expect(props.castShadow).toBeDefined();
      expect(props.receiveShadow).toBeDefined();
      expect(props.shadowBias).toBeDefined();
      expect(props.shadowNormalBias).toBeDefined();
      expect(props.shadowRadius).toBeDefined();
      expect(props.shadowMapSize).toBeDefined();
    });

    test('should use unified shadow in BaseModelTypeSettings', () => {
      const baseSettings = GIS_PLUGIN_SCHEMA.definitions.BaseModelTypeSettings;
      expect(baseSettings.properties.shadows).toBeDefined();
      expect(baseSettings.properties.shadows.$ref).toBe('#/definitions/ModelShadowSettings');
    });

    test('should accept unified shadow settings for Cesium model', () => {
      const config = {
        entities: [
          {
            id: 'test-shadow-cesium',
            type: 'model',
            modelUrl: 'test.gltf',
            modelTypeSettings: {
              shadows: {
                enabled: true,
                mode: 'ENABLED',
                cast: true,
                receive: true
              }
            }
          }
        ]
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });

    test('should accept unified shadow settings for Three.js model', () => {
      const config = {
        entities: [
          {
            id: 'test-shadow-threejs',
            type: 'model',
            modelUrl: 'test.fbx',
            modelTypeSettings: {
              shadows: {
                enabled: true,
                cast: true,
                receive: true,
                castShadow: true, // Three.js compatibility
                receiveShadow: true,
                shadowBias: 0.0001,
                shadowRadius: 5,
                shadowMapSize: 4096
              }
            }
          }
        ]
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });
  });

  describe('Unified Renderer Options', () => {
    test('should have RendererOptions definition', () => {
      expect(GIS_PLUGIN_SCHEMA.definitions.RendererOptions).toBeDefined();
      const rendererOptions = GIS_PLUGIN_SCHEMA.definitions.RendererOptions;
      expect(rendererOptions.type).toBe('object');
      expect(rendererOptions.description).toContain('Unified renderer options');
    });

    test('should have all renderer option properties', () => {
      const rendererOptions = GIS_PLUGIN_SCHEMA.definitions.RendererOptions;
      const props = rendererOptions.properties;

      expect(props.castShadow).toBeDefined();
      expect(props.receiveShadow).toBeDefined();
      expect(props.lineWidth).toBeDefined();
      expect(props.antialias).toBeDefined();
      expect(props.depthTest).toBeDefined();
      expect(props.depthWrite).toBeDefined();
      expect(props.transparent).toBeDefined();
      expect(props.alphaTest).toBeDefined();
      expect(props.side).toBeDefined();
      expect(props.wireframe).toBeDefined();
      expect(props.flatShading).toBeDefined();
    });

    test('should use unified rendererOptions in modelLoader', () => {
      const modelLoader = GIS_PLUGIN_SCHEMA.properties.modelLoader;
      expect(modelLoader.properties.rendererOptions).toBeDefined();
      expect(modelLoader.properties.rendererOptions.$ref).toBe('#/definitions/RendererOptions');
    });

    test('should use unified rendererOptions in geometryRenderer', () => {
      const geometryRenderer = GIS_PLUGIN_SCHEMA.properties.geometryRenderer;
      expect(geometryRenderer.properties.rendererOptions).toBeDefined();
      expect(geometryRenderer.properties.rendererOptions.$ref).toBe('#/definitions/RendererOptions');
    });

    test('should maintain backward compatibility with threejsOptions', () => {
      const modelLoader = GIS_PLUGIN_SCHEMA.properties.modelLoader;
      expect(modelLoader.properties.threejsOptions).toBeDefined();
      expect(modelLoader.properties.threejsOptions.$ref).toBe('#/definitions/RendererOptions');
      expect(modelLoader.properties.threejsOptions.description).toContain('[DEPRECATED]');
    });

    test('should accept unified rendererOptions in modelLoader', () => {
      const config = {
        modelLoader: {
          useHybrid: true,
          preferCesium: true,
          rendererOptions: {
            castShadow: true,
            receiveShadow: true,
            lineWidth: 3,
            antialias: true,
            depthTest: true
          }
        }
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });

    test('should accept unified rendererOptions in geometryRenderer', () => {
      const config = {
        geometryRenderer: {
          useHybrid: true,
          preferCesium: true,
          rendererOptions: {
            lineWidth: 4,
            antialias: true,
            depthTest: true,
            wireframe: false,
            flatShading: false
          }
        }
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });
  });

  describe('Entity Material Unification', () => {
    test('should use unified material in entity style', () => {
      const entity = GIS_PLUGIN_SCHEMA.definitions.Entity;
      const styleMaterial = entity.properties.style.properties.material;
      expect(styleMaterial.$ref).toBe('#/definitions/ModelMaterialSettings');
    });

    test('should accept unified material in entity style', () => {
      const config = {
        entities: [
          {
            id: 'test-entity-material',
            type: 'polygon',
            positions: [
              { longitude: 0, latitude: 0 },
              { longitude: 1, latitude: 0 },
              { longitude: 1, latitude: 1 },
              { longitude: 0, latitude: 1 }
            ],
            style: {
              material: {
                color: '#ff0000',
                metallic: 0.5,
                roughness: 0.5,
                opacity: 0.8
              }
            }
          }
        ]
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });
  });

  describe('Complete Unified Configuration', () => {
    test('should accept complete unified configuration for Cesium model', () => {
      const config = {
        entities: [
          {
            id: 'test-complete-cesium',
            type: 'model',
            modelUrl: 'test.gltf',
            modelTypeSettings: {
              material: {
                color: '#ff0000',
                metallic: 0.8,
                roughness: 0.2,
                opacity: 0.9,
                emissive: '#00ff00',
                emissiveIntensity: 0.5
              },
              animation: {
                enabled: true,
                loop: 'REPEAT',
                speed: 1.5,
                autoPlay: true,
                manualControl: true
              },
              shadows: {
                enabled: true,
                mode: 'ENABLED',
                cast: true,
                receive: true
              },
              performance: {
                lod: true,
                cullBackfaces: true
              }
            }
          }
        ]
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });

    test('should accept complete unified configuration for Three.js model', () => {
      const config = {
        entities: [
          {
            id: 'test-complete-threejs',
            type: 'model',
            modelUrl: 'test.fbx',
            modelTypeSettings: {
              material: {
                type: 'standard',
                color: '#0000ff',
                metallic: 0.5,
                roughness: 0.5,
                opacity: 1.0,
                transparent: true,
                map: 'texture.jpg',
                normalMap: 'normal.jpg'
              },
              animation: {
                enabled: true,
                loop: true,
                speed: 2.0,
                autoPlay: true,
                clipName: 'dance',
                loadAll: false,
                interpolation: 'smooth'
              },
              shadows: {
                enabled: true,
                cast: true,
                receive: true,
                shadowBias: 0.0001,
                shadowRadius: 5
              },
              performance: {
                lod: true,
                cullBackfaces: true
              }
            }
          }
        ]
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });
  });

  describe('Backward Compatibility', () => {
    test('should accept legacy threejsOptions in modelLoader', () => {
      const config = {
        modelLoader: {
          useHybrid: true,
          threejsOptions: {
            castShadow: true,
            receiveShadow: true
          }
        }
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });

    test('should accept legacy threejsOptions in geometryRenderer', () => {
      const config = {
        geometryRenderer: {
          useHybrid: true,
          threejsOptions: {
            lineWidth: 2,
            antialias: true
          }
        }
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });

    test('should accept both unified and legacy options (unified takes precedence)', () => {
      const config = {
        modelLoader: {
          useHybrid: true,
          rendererOptions: {
            castShadow: true,
            receiveShadow: true
          },
          threejsOptions: {
            castShadow: false,
            receiveShadow: false
          }
        }
      };

      const result = validateGISConfig(config);
      expect(result.valid).toBe(true);
    });
  });

  describe('All Model Types Support Unified Settings', () => {
    const modelTypes = [
      { type: 'gltf', url: 'test.gltf' },
      { type: 'glb', url: 'test.glb' },
      { type: 'fbx', url: 'test.fbx' },
      { type: 'dae', url: 'test.dae' },
      { type: 'obj', url: 'test.obj' }
    ];

    test.each(modelTypes)('should support unified material and shadows for $type', ({ type, url }) => {
      const config = {
        entities: [
          {
            id: `test-${type}-unified`,
            type: 'model',
            modelUrl: url,
            modelType: type,
            modelTypeSettings: {
              material: {
                color: '#ff0000',
                metallic: 0.5,
                roughness: 0.5,
                opacity: 1.0
              },
              shadows: {
                enabled: true,
                cast: true,
                receive: true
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

