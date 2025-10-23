/**
 * Enhanced JSON Schema for GIS Plugin with Coordinate System Support
 */

export const GIS_PLUGIN_SCHEMA = {
  $schema: "http://json-schema.org/draft-07/schema#",
  title: "GIS Plugin Configuration",
  description: "Configuration schema for GIS plugin with coordinate system support",
  type: "object",
  properties: {
    // Global configuration
    initialView: {
      type: "object",
      description: "Initial camera view configuration",
      properties: {
        longitude: { 
          type: "number", 
          minimum: -180, 
          maximum: 180,
          default: 108.95,
          description: "Longitude in decimal degrees (default: Xi'an Bell Tower)"
        },
        latitude: { 
          type: "number", 
          minimum: -90, 
          maximum: 90,
          default: 34.26,
          description: "Latitude in decimal degrees (default: Xi'an Bell Tower)"
        },
        height: { 
          type: "number", 
          minimum: 0,
          default: 1000,
          description: "Height in meters"
        },
        coordinateSystem: {
          type: "string",
          enum: ["WGS84", "GCJ02", "BD09"],
          default: "GCJ02",
          description: "Coordinate system for initial view position (default: GCJ02 for China)"
        },
        heading: {
          type: "number",
          minimum: 0,
          maximum: 360,
          default: 0,
          description: "Camera heading in degrees (0 = North)"
        },
        pitch: {
          type: "number",
          minimum: -90,
          maximum: 90,
          default: -45,
          description: "Camera pitch in degrees (-45 = looking down at 45-degree angle)"
        },
        range: {
          type: "number",
          minimum: 100,
          maximum: 10000,
          default: 1500,
          description: "Camera distance from target in meters"
        }
      },
      required: ["longitude", "latitude"]
    },

    // Coordinate system configuration
    coordinateSystem: {
      type: "object",
      description: "Global coordinate system configuration",
      properties: {
        input: { 
          type: "string", 
          enum: ["WGS84", "GCJ02", "BD09"],
          default: "GCJ02",
          description: "Input coordinate system for all entities (default: GCJ02 for China)"
        },
        output: { 
          type: "string", 
          enum: ["WGS84", "GCJ02", "BD09"],
          default: "WGS84",
          description: "Output coordinate system for rendering (Cesium uses WGS84)"
        },
        autoDetect: { 
          type: "boolean", 
          default: true,
          description: "Automatically detect input coordinate system"
        },
        transformOptions: {
          type: "object",
          description: "Transformation options",
          properties: {
            precision: { 
              type: "number", 
              minimum: 0,
              maximum: 10,
              default: 6,
              description: "Decimal places for output coordinates"
            },
            validateInput: { 
              type: "boolean", 
              default: true,
              description: "Validate input coordinates"
            },
            validateOutput: { 
              type: "boolean", 
              default: true,
              description: "Validate output coordinates"
            }
          }
        }
      }
    },

    // Model loader configuration
    modelLoader: {
      type: "object",
      description: "3D model loading configuration",
      properties: {
        useHybrid: { 
          type: "boolean", 
          default: true,
          description: "Enable hybrid model loading (Cesium + Three.js)"
        },
        preferCesium: { 
          type: "boolean", 
          default: true,
          description: "Prefer Cesium for supported formats"
        },
        threejsOptions: {
          type: "object",
          description: "Three.js specific options",
          properties: {
            castShadow: { 
              type: "boolean", 
              default: false,
              description: "Enable shadow casting"
            },
            receiveShadow: { 
              type: "boolean", 
              default: false,
              description: "Enable shadow receiving"
            }
          }
        }
      }
    },

    // Entities array
    entities: {
      type: "array",
      description: "3D entities to display on the map",
      items: {
        $ref: "#/definitions/Entity"
      }
    },

    // Supported formats
    supportedFormats: {
      type: "array",
      description: "Supported 3D model formats",
      items: {
        type: "string",
        enum: ["gltf", "glb", "obj", "stl", "fbx", "dae", "ply", "3ds", "awd", "bvh", "gcode", "md2", "pmd", "pmx", "pdb", "prwm", "sea", "wrl", "x3d", "ifc"]
      },
      default: ["gltf", "glb", "obj", "stl", "fbx", "dae", "ply", "3ds", "awd", "bvh", "gcode", "md2", "pmd", "pmx", "pdb", "prwm", "sea", "wrl", "x3d", "ifc"]
    }
  },

  definitions: {
    // Coordinate definition
    Coordinate: {
      type: "object",
      description: "Geographic coordinate",
      properties: {
        longitude: { 
          type: "number", 
          minimum: -180, 
          maximum: 180,
          description: "Longitude in decimal degrees"
        },
        latitude: { 
          type: "number", 
          minimum: -90, 
          maximum: 90,
          description: "Latitude in decimal degrees"
        },
        height: { 
          type: "number",
          description: "Height in meters (optional)"
        },
        coordinateSystem: {
          type: "string",
          enum: ["WGS84", "GCJ02", "BD09"],
          description: "Coordinate system for this position (overrides global setting)"
        },
        accuracy: {
          type: "number",
          minimum: 0,
          description: "Expected accuracy in meters"
        },
        source: {
          type: "string",
          description: "Source of coordinates (e.g., 'gps', 'baidu', 'google')"
        }
      },
      required: ["longitude", "latitude"]
    },

    // Entity definition
    Entity: {
      type: "object",
      description: "3D entity on the map",
      properties: {
        id: {
          type: "string",
          description: "Unique identifier for the entity"
        },
        type: {
          type: "string",
          enum: ["point", "polyline", "polygon", "model"],
          description: "Type of entity"
        },
        position: {
          $ref: "#/definitions/Coordinate",
          description: "Position of the entity"
        },
        positions: {
          type: "array",
          items: {
            $ref: "#/definitions/Coordinate"
          },
          description: "Array of positions for polylines and polygons"
        },
        modelUrl: {
          type: "string",
          format: "uri",
          description: "URL to 3D model file"
        },
        scale: {
          type: "number",
          minimum: 0,
          default: 1.0,
          description: "Scale factor for the entity"
        },
        rotation: {
          type: "object",
          description: "Rotation angles in degrees",
          properties: {
            x: { type: "number", description: "Rotation around X-axis" },
            y: { type: "number", description: "Rotation around Y-axis" },
            z: { type: "number", description: "Rotation around Z-axis" }
          }
        },
        properties: {
          type: "object",
          description: "Custom properties for the entity",
          properties: {
            name: { type: "string", description: "Display name" },
            description: { type: "string", description: "Description" },
            coordinateSystem: {
              type: "string",
              enum: ["WGS84", "GCJ02", "BD09"],
              description: "Coordinate system used for this entity"
            },
            accuracy: {
              type: "number",
              minimum: 0,
              description: "Expected accuracy in meters"
            },
            source: {
              type: "string",
              description: "Source of coordinates"
            },
            category: { type: "string", description: "Category" },
            status: { type: "string", description: "Status" },
            metadata: {
              type: "object",
              description: "Additional metadata"
            }
          }
        },
        style: {
          type: "object",
          description: "Visual style properties",
          properties: {
            color: { type: "string", description: "Color in CSS format" },
            opacity: { type: "number", minimum: 0, maximum: 1, description: "Opacity" },
            size: { type: "number", minimum: 0, description: "Size" },
            width: { type: "number", minimum: 0, description: "Width for lines" },
            material: {
              type: "object",
              description: "Material properties",
              properties: {
                color: { type: "string", description: "Material color" },
                metallic: { type: "number", minimum: 0, maximum: 1 },
                roughness: { type: "number", minimum: 0, maximum: 1 }
              }
            }
          }
        },
        visibility: {
          type: "object",
          description: "Visibility settings",
          properties: {
            show: { type: "boolean", default: true, description: "Show entity" },
            distanceDisplayCondition: {
              type: "object",
              description: "Distance-based visibility",
              properties: {
                near: { type: "number", minimum: 0, description: "Near distance" },
                far: { type: "number", minimum: 0, description: "Far distance" }
              }
            }
          }
        },
        interactions: {
          type: "object",
          description: "Interaction settings",
          properties: {
            clickable: { type: "boolean", default: true, description: "Entity is clickable" },
            hoverable: { type: "boolean", default: true, description: "Entity shows hover effects" },
            selectable: { type: "boolean", default: true, description: "Entity can be selected" }
          }
        }
      },
      required: ["id", "type"]
    },

    // Camera configuration
    Camera: {
      type: "object",
      description: "Camera configuration",
      properties: {
        position: {
          $ref: "#/definitions/Coordinate",
          description: "Camera position"
        },
        heading: {
          type: "number",
          description: "Camera heading in degrees"
        },
        pitch: {
          type: "number",
          description: "Camera pitch in degrees"
        },
        roll: {
          type: "number",
          description: "Camera roll in degrees"
        }
      }
    },

    // Terrain configuration
    Terrain: {
      type: "object",
      description: "Terrain configuration",
      properties: {
        provider: {
          type: "string",
          enum: ["cesium-world-terrain", "ellipsoid", "custom"],
          default: "ellipsoid",
          description: "Terrain provider type"
        },
        url: {
          type: "string",
          format: "uri",
          description: "Custom terrain URL"
        },
        requestVertexNormals: {
          type: "boolean",
          default: true,
          description: "Request vertex normals"
        },
        requestWaterMask: {
          type: "boolean",
          default: true,
          description: "Request water mask"
        }
      }
    }
  },

  // Validation rules
  if: {
    properties: {
      coordinateSystem: {
        properties: {
          autoDetect: { const: true }
        }
      }
    }
  },
  then: {
    properties: {
      coordinateSystem: {
        properties: {
          input: { 
            description: "Input coordinate system is ignored when autoDetect is true"
          }
        }
      }
    }
  },

  // Additional validation
  additionalProperties: false
};

// Export validation functions
export const validateGISConfig = (config: any): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  // Validate coordinate systems
  if (config.coordinateSystem) {
    const { input, output, autoDetect } = config.coordinateSystem;
    
    if (!autoDetect && input === output) {
      errors.push("Input and output coordinate systems should be different when autoDetect is false");
    }
  }

  // Validate entities
  if (config.entities && Array.isArray(config.entities)) {
    config.entities.forEach((entity: any, index: number) => {
      if (!entity.id) {
        errors.push(`Entity at index ${index} must have an id`);
      }
      
      if (!entity.type) {
        errors.push(`Entity ${entity.id} must have a type`);
      }

      if (entity.type === 'model' && !entity.modelUrl) {
        errors.push(`Model entity ${entity.id} must have a modelUrl`);
      }

      if (entity.type === 'polyline' && (!entity.positions || entity.positions.length < 2)) {
        errors.push(`Polyline entity ${entity.id} must have at least 2 positions`);
      }

      if (entity.type === 'polygon' && (!entity.positions || entity.positions.length < 3)) {
        errors.push(`Polygon entity ${entity.id} must have at least 3 positions`);
      }

      // Validate coordinates
      if (entity.position) {
        const coordErrors = validateCoordinate(entity.position, `Entity ${entity.id} position`);
        errors.push(...coordErrors);
      }

      if (entity.positions) {
        entity.positions.forEach((pos: any, posIndex: number) => {
          const coordErrors = validateCoordinate(pos, `Entity ${entity.id} position ${posIndex}`);
          errors.push(...coordErrors);
        });
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors
  };
};

const validateCoordinate = (coord: any, context: string): string[] => {
  const errors: string[] = [];

  if (typeof coord.longitude !== 'number' || coord.longitude < -180 || coord.longitude > 180) {
    errors.push(`${context} longitude must be between -180 and 180`);
  }

  if (typeof coord.latitude !== 'number' || coord.latitude < -90 || coord.latitude > 90) {
    errors.push(`${context} latitude must be between -90 and 90`);
  }

  if (coord.height !== undefined && (typeof coord.height !== 'number' || coord.height < 0)) {
    errors.push(`${context} height must be a positive number`);
  }

  if (coord.coordinateSystem && !['WGS84', 'GCJ02', 'BD09'].includes(coord.coordinateSystem)) {
    errors.push(`${context} coordinateSystem must be one of: WGS84, GCJ02, BD09`);
  }

  return errors;
};

// Export schema for use in other files
export default GIS_PLUGIN_SCHEMA;
