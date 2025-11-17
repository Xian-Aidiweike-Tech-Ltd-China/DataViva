/**
 * Enhanced JSON Schema for GIS Plugin with Coordinate System Support
 */

export const GIS_PLUGIN_SCHEMA = {
  $schema: "http://json-schema.org/draft-07/schema#",
  title: "GIS Plugin Configuration",
  description: "Configuration schema for GIS plugin with coordinate system support",
  type: "object",
  properties: {
    // Cesium Ion access token
    accessToken: {
      type: "string",
      default: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJmYzcxMDM4Ni1lNGE3LTQ0MjEtOTI1ZC0zODFiYmY0OWQzNjAiLCJpZCI6MTI0OTQsInNjb3BlcyI6WyJhc3IiLCJnYyJdLCJpYXQiOjE1NjExMTA3Nzh9.S7j-y1rwwTxV9kmwdQSQCYRtppV29gj4Pchqp6MCo5A",
      description: "Cesium Ion access token for accessing Cesium Ion services (3D Tiles, terrain, imagery). Get your token from https://cesium.com/ion/"
    },

    // Global configuration
    initialView: {
      type: "object",
      description: "Initial camera view configuration",
      properties: {
        longitude: { 
          type: "number", 
          minimum: -180, 
          maximum: 180,
          default: 108.94234,
          description: "Longitude in decimal degrees (default: Xi'an Bell Tower)"
        },
        latitude: { 
          type: "number", 
          minimum: -90, 
          maximum: 90,
          default: 34.26101,
          description: "Latitude in decimal degrees (default: Xi'an Bell Tower)"
        },
        height: { 
          type: "number", 
          minimum: 0,
          default: 1500,
          description: "Height in meters"
        },
        coordinateSystem: {
          type: "string",
          enum: ["WGS84", "GCJ02", "BD09"],
          default: "WGS84",
          description: "Coordinate system for initial view position (default: WGS84)"
        },
        heading: {
          type: "number",
          minimum: 0,
          maximum: 360,
          default: 45,
          description: "Camera heading in degrees (0 = North)"
        },
        pitch: {
          type: "number",
          minimum: -90,
          maximum: 90,
          default: -30,
          description: "Camera pitch in degrees (-30 = looking down at 30-degree angle)"
        },
        range: {
          type: "number",
          minimum: 100,
          maximum: 10000,
          default: 1000,
          description: "Camera distance from target in meters"
        }
      },
      required: ["longitude", "latitude"]
    },

    // Coordinate system configuration
    // Supports simple string format (GCJ02 or BD09) or full object format for backward compatibility
    coordinateSystem: {
      oneOf: [
        {
          type: "string",
          enum: ["WGS84", "GCJ02", "BD09"],
          description: "Input coordinate system (output is always WGS84 for Cesium)"
        },
        {
      type: "object",
          description: "Global coordinate system configuration (backward compatibility)",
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
        }
      ]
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

    // Geometric figure renderer configuration
    geometryRenderer: {
      type: "object",
      description: "Geometric figure rendering configuration (points, polylines, polygons)",
      properties: {
        useHybrid: {
          type: "boolean",
          default: true,
          description: "Enable hybrid rendering (Cesium + Three.js for complex shapes)"
        },
        preferCesium: {
          type: "boolean",
          default: true,
          description: "Prefer Cesium for basic shapes, use Three.js for complex geometries (circles, ellipses, bezier curves, etc.)"
        },
        useThreeJSFor: {
          type: "array",
          items: {
            type: "string",
            enum: ["circle", "ellipse", "bezier", "spline", "arc", "rectangle", "custom"]
          },
          description: "List of shape types that should use Three.js renderer",
          default: ["circle", "ellipse", "bezier", "spline", "arc"]
        },
        threejsOptions: {
          type: "object",
          description: "Three.js specific options for geometric rendering",
          properties: {
            lineWidth: {
              type: "number",
              minimum: 1,
              default: 2,
              description: "Line width for Three.js rendered geometries"
            },
            antialias: {
              type: "boolean",
              default: true,
              description: "Enable antialiasing for Three.js geometries"
            },
            depthTest: {
              type: "boolean",
              default: true,
              description: "Enable depth testing"
            }
          }
        }
      }
    },

    // Masking configuration - Show only a specified area on the map
    masking: {
      type: "object",
      description: "Area masking configuration to show only a specified region. Useful for focusing on a specific area or hiding everything outside a boundary. Supports two types: 'clip' (clipping polygons that hide areas) and 'background' (stencil buffer with semi-transparent overlay outside the polygon).",
      properties: {
        enabled: {
          type: "boolean",
          default: false,
          description: "Enable/disable area masking. When true, the map will only show the area defined by the polygon. When false, masking is disabled and the entire map is visible."
        },
        type: {
          type: "string",
          enum: ["clip", "background"],
          default: "clip",
          description: "Masking type: 'clip' uses clipping polygons to hide areas outside the polygon (default, works in all Cesium versions). 'background' uses stencil buffer with invertClassification to create a semi-transparent overlay outside the polygon (requires Cesium 1.100+ and WebGL2). The background type keeps the inside area visible and dims everything outside with a customizable color and opacity."
        },
        polygon: {
          type: "array",
          description: "Array of coordinate points that define the polygon boundary. Each point must have longitude and latitude. The polygon should form a closed shape (minimum 3 points required). Coordinates are connected in order to form the boundary. Example: For a rectangular area, provide 4 corner points: [top-left, top-right, bottom-right, bottom-left].",
          items: {
            $ref: "#/definitions/Coordinate"
          },
          minItems: 3,
          examples: [
            [
              { "longitude": 108.93, "latitude": 34.25, "coordinateSystem": "WGS84" },
              { "longitude": 108.95, "latitude": 34.25, "coordinateSystem": "WGS84" },
              { "longitude": 108.95, "latitude": 34.27, "coordinateSystem": "WGS84" },
              { "longitude": 108.93, "latitude": 34.27, "coordinateSystem": "WGS84" }
            ]
          ]
        },
        inverse: {
          type: "boolean",
          default: true,
          description: "Controls which area is visible (only used with 'clip' type). When true (default): shows only the area INSIDE the polygon (masks everything outside). When false: shows only the area OUTSIDE the polygon (masks everything inside). Use true for focusing on a specific region, false for excluding a region."
        },
        edgeColor: {
          type: "string",
          default: "#ffffff",
          description: "Color of the boundary edge line that marks the clipping polygon (only used with 'clip' type). Accepts CSS color values (hex, rgb, named colors). Examples: '#ffffff' (white), '#00ff00' (green), 'rgb(255, 0, 0)' (red). The edge helps visualize the masked boundary.",
          examples: ["#ffffff", "#00ff00", "#ff0000", "rgb(255, 255, 255)", "white"]
        },
        edgeWidth: {
          type: "number",
          minimum: 0,
          default: 1.0,
          description: "Width of the boundary edge line in pixels (only used with 'clip' type). Controls how thick the clipping polygon border appears. Use 0 to hide the edge completely, or larger values (e.g., 2.0, 3.0) for more visible boundaries.",
          examples: [0, 1.0, 2.0, 3.0]
        },
        backgroundColor: {
          type: "string",
          default: "#000000",
          description: "Background color for the overlay outside the polygon (only used with 'background' type). Accepts CSS color values (hex, rgb, named colors). Examples: '#000000' (black), '#333333' (dark gray), 'rgb(0, 0, 0)' (black). This color is applied to areas outside the polygon with the specified alpha transparency.",
          examples: ["#000000", "#333333", "rgb(0, 0, 0)", "black"]
        },
        backgroundAlpha: {
          type: "number",
          minimum: 0,
          maximum: 1,
          default: 0.4,
          description: "Alpha transparency value for the background overlay (only used with 'background' type). Range: 0 (fully transparent) to 1 (fully opaque). Default is 0.4 (40% opacity). Higher values create a darker overlay, lower values create a lighter overlay.",
          examples: [0.2, 0.4, 0.6, 0.8]
        },
        extrudedHeight: {
          type: "number",
          description: "Optional extruded height for the polygon in background masking (only used with 'background' type). If specified, the polygon will be extruded to this height, creating a 3D mask. If not specified, the polygon will be flat at the height of the first coordinate point.",
          examples: [100, 500, 1000, 800]
        }
      },
      required: ["enabled", "polygon"],
      examples: [
        {
          "enabled": true,
          "type": "clip",
          "polygon": [
            { "longitude": 108.93, "latitude": 34.25 },
            { "longitude": 108.95, "latitude": 34.25 },
            { "longitude": 108.95, "latitude": 34.27 },
            { "longitude": 108.93, "latitude": 34.27 }
          ],
          "inverse": true,
          "edgeColor": "#ffffff",
          "edgeWidth": 1.0
        },
        {
          "enabled": true,
          "type": "background",
          "polygon": [
            { "longitude": 108.93, "latitude": 34.25 },
            { "longitude": 108.95, "latitude": 34.25 },
            { "longitude": 108.95, "latitude": 34.27 },
            { "longitude": 108.93, "latitude": 34.27 }
          ],
          "backgroundColor": "#000000",
          "backgroundAlpha": 0.4,
          "extrudedHeight": 800
        }
      ]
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
          enum: ["point", "polyline", "polygon", "model", "circle", "ellipse", "box", "cylinder", "corridor", "wall", "rectangle", "label", "billboard", "polylineVolume"],
          description: "Type of entity (following Cesium Sandcastle examples)"
        },
        renderer: {
          type: "string",
          enum: ["cesium", "threejs", "auto"],
          default: "auto",
          description: "Renderer to use for geometric figures (auto = use Cesium by default, Three.js for complex shapes or fallback). Only applies to point, polyline, and polygon types."
        },
        position: {
          oneOf: [
            { $ref: "#/definitions/Coordinate" },
            { $ref: "#/definitions/SampledPosition" }
          ],
          description: "Position of the entity (static coordinate or time-varying sampled property)"
        },
        positions: {
          type: "array",
          items: {
            $ref: "#/definitions/Coordinate"
          },
          description: "Array of positions for polylines and polygons"
        },
        sampledPosition: {
          $ref: "#/definitions/SampledPosition",
          description: "Time-varying position using sampled property (alternative to static position)"
        },
        modelUrl: {
          type: "string",
          format: "uri",
          description: "URL to 3D model file"
        },
        modelType: {
          type: "string",
          enum: ["gltf", "glb", "obj", "stl", "fbx", "dae", "ply", "3ds", "awd", "bvh", "gcode", "md2", "pmd", "pmx", "pdb", "prwm", "sea", "wrl", "x3d", "ifc"],
          description: "3D model format type (auto-detected from URL if not specified)"
        },
        modelTypeSettings: {
          oneOf: [
            { $ref: "#/definitions/ModelTypeSettings_gltf" },
            { $ref: "#/definitions/ModelTypeSettings_glb" },
            { $ref: "#/definitions/ModelTypeSettings_obj" },
            { $ref: "#/definitions/ModelTypeSettings_stl" },
            { $ref: "#/definitions/ModelTypeSettings_fbx" },
            { $ref: "#/definitions/ModelTypeSettings_dae" },
            { $ref: "#/definitions/ModelTypeSettings_ply" },
            { $ref: "#/definitions/ModelTypeSettings_3ds" },
            { $ref: "#/definitions/ModelTypeSettings_awd" },
            { $ref: "#/definitions/ModelTypeSettings_bvh" },
            { $ref: "#/definitions/ModelTypeSettings_gcode" },
            { $ref: "#/definitions/ModelTypeSettings_md2" },
            { $ref: "#/definitions/ModelTypeSettings_pmd" },
            { $ref: "#/definitions/ModelTypeSettings_pmx" },
            { $ref: "#/definitions/ModelTypeSettings_pdb" },
            { $ref: "#/definitions/ModelTypeSettings_prwm" },
            { $ref: "#/definitions/ModelTypeSettings_sea" },
            { $ref: "#/definitions/ModelTypeSettings_wrl" },
            { $ref: "#/definitions/ModelTypeSettings_x3d" },
            { $ref: "#/definitions/ModelTypeSettings_ifc" }
          ],
          description: "Format-specific settings for the 3D model"
        },
        scale: {
          oneOf: [
            {
          type: "number",
          minimum: 0,
          default: 1.0,
              description: "Static scale factor for the entity"
            },
            { $ref: "#/definitions/SampledScale" }
          ],
          description: "Scale of the entity (static number or time-varying sampled property)"
        },
        sampledScale: {
          $ref: "#/definitions/SampledScale",
          description: "Time-varying scale using sampled property (alternative to static scale)"
        },
        rotation: {
          oneOf: [
            {
          type: "object",
              description: "Static rotation angles in degrees",
          properties: {
            x: { type: "number", description: "Rotation around X-axis" },
            y: { type: "number", description: "Rotation around Y-axis" },
            z: { type: "number", description: "Rotation around Z-axis" }
          }
            },
            { $ref: "#/definitions/SampledRotation" }
          ],
          description: "Rotation of the entity (static angles or time-varying sampled property)"
        },
        sampledRotation: {
          $ref: "#/definitions/SampledRotation",
          description: "Time-varying rotation using sampled property (alternative to static rotation)"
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
        },
        // Animation properties
        path: {
          $ref: "#/definitions/PathAnimation",
          description: "Path animation configuration for moving entities along a path"
        },
        velocity: {
          $ref: "#/definitions/VelocityConfig",
          description: "Velocity vector visualization and orientation configuration"
        },
        timeVaryingMaterial: {
          $ref: "#/definitions/TimeVaryingMaterial",
          description: "Time-varying material properties (color, opacity changes over time)"
        },
        availability: {
          $ref: "#/definitions/EntityAvailability",
          description: "Time-based visibility (when entity is visible)"
        },
        parentId: {
          type: "string",
          description: "ID of parent entity for hierarchy relationships"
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
          enum: ["cesium-world-terrain", "arcgis-terrain", "ellipsoid", "custom"],
          default: "ellipsoid",
          description: "Terrain provider type"
        },
        url: {
          type: "string",
          format: "uri",
          description: "Custom terrain URL (required for custom, optional for arcgis-terrain)"
        },
        token: {
          type: "string",
          description: "Access token for ArcGIS terrain provider (optional)"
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
    },

    // Animation definitions
    SampledPosition: {
      type: "object",
      description: "Time-varying position using sampled property",
      properties: {
        type: {
          type: "string",
          enum: ["sampled"],
          default: "sampled",
          description: "Property type (must be 'sampled')"
        },
        samples: {
          type: "array",
          description: "Array of time-position samples",
          items: {
            type: "object",
            properties: {
              time: {
                type: "string",
                format: "date-time",
                description: "ISO 8601 time string (e.g., '2024-01-01T00:00:00Z')"
              },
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
                description: "Height in meters"
              },
              coordinateSystem: {
                type: "string",
                enum: ["WGS84", "GCJ02", "BD09"],
                description: "Coordinate system for this sample"
              }
            },
            required: ["time", "longitude", "latitude"]
          },
          minItems: 1
        },
        interpolationAlgorithm: {
          type: "string",
          enum: ["LINEAR", "LAGRANGE", "HERMITE"],
          default: "LINEAR",
          description: "Interpolation algorithm for between samples"
        },
        interpolationDegree: {
          type: "number",
          minimum: 1,
          maximum: 5,
          default: 1,
          description: "Interpolation degree (1 = linear, higher = smoother)"
        },
        extrapolationType: {
          type: "string",
          enum: ["NONE", "HOLD", "EXTRAPOLATE"],
          default: "HOLD",
          description: "How to handle times outside the sample range"
        }
      },
      required: ["type", "samples"]
    },

    SampledRotation: {
      type: "object",
      description: "Time-varying rotation using sampled property (quaternion)",
      properties: {
        type: {
          type: "string",
          enum: ["sampled"],
          default: "sampled",
          description: "Property type (must be 'sampled')"
        },
        samples: {
          type: "array",
          description: "Array of time-rotation samples",
          items: {
            type: "object",
            properties: {
              time: {
                type: "string",
                format: "date-time",
                description: "ISO 8601 time string"
              },
              x: {
                type: "number",
                description: "Quaternion X component"
              },
              y: {
                type: "number",
                description: "Quaternion Y component"
              },
              z: {
                type: "number",
                description: "Quaternion Z component"
              },
              w: {
                type: "number",
                description: "Quaternion W component"
              },
              // Alternative: Euler angles in degrees
              heading: {
                type: "number",
                description: "Heading in degrees (alternative to quaternion)"
              },
              pitch: {
                type: "number",
                description: "Pitch in degrees (alternative to quaternion)"
              },
              roll: {
                type: "number",
                description: "Roll in degrees (alternative to quaternion)"
              }
            },
            required: ["time"]
          },
          minItems: 1
        },
        interpolationAlgorithm: {
          type: "string",
          enum: ["LINEAR", "LAGRANGE", "HERMITE", "SPHERICAL_LINEAR"],
          default: "SPHERICAL_LINEAR",
          description: "Interpolation algorithm (SPHERICAL_LINEAR recommended for rotations)"
        }
      },
      required: ["type", "samples"]
    },

    SampledScale: {
      type: "object",
      description: "Time-varying scale using sampled property",
      properties: {
        type: {
          type: "string",
          enum: ["sampled"],
          default: "sampled",
          description: "Property type (must be 'sampled')"
        },
        samples: {
          type: "array",
          description: "Array of time-scale samples",
          items: {
            type: "object",
            properties: {
              time: {
                type: "string",
                format: "date-time",
                description: "ISO 8601 time string"
              },
              x: {
                type: "number",
                minimum: 0,
                description: "Scale X component (or uniform scale if y/z not provided)"
              },
              y: {
                type: "number",
                minimum: 0,
                description: "Scale Y component (optional)"
              },
              z: {
                type: "number",
                minimum: 0,
                description: "Scale Z component (optional)"
              }
            },
            required: ["time", "x"]
          },
          minItems: 1
        },
        interpolationAlgorithm: {
          type: "string",
          enum: ["LINEAR", "LAGRANGE", "HERMITE"],
          default: "LINEAR",
          description: "Interpolation algorithm"
        }
      },
      required: ["type", "samples"]
    },

    PathAnimation: {
      type: "object",
      description: "Path animation configuration for moving entities along a path",
      properties: {
        enabled: {
          type: "boolean",
          default: true,
          description: "Enable path animation"
        },
        positions: {
          type: "array",
          description: "Array of positions along the path",
          items: {
            $ref: "#/definitions/Coordinate"
          },
          minItems: 2
        },
        times: {
          type: "array",
          description: "Array of ISO 8601 time strings corresponding to positions",
          items: {
            type: "string",
            format: "date-time"
          },
          minItems: 2
        },
        showPath: {
          type: "boolean",
          default: true,
          description: "Show the path trail"
        },
        pathStyle: {
          type: "object",
          description: "Path visualization style",
          properties: {
            width: {
              type: "number",
              minimum: 1,
              default: 2,
              description: "Path line width"
            },
            color: {
              type: "string",
              default: "#ffff00",
              description: "Path color (CSS color)"
            },
            resolution: {
              type: "number",
              minimum: 1,
              default: 120,
              description: "Path resolution (number of points)"
            },
            leadTime: {
              type: "number",
              default: 0,
              description: "Lead time in seconds (show path ahead of entity)"
            },
            trailTime: {
              type: "number",
              default: 0,
              description: "Trail time in seconds (show path behind entity)"
            }
          }
        },
        velocityOrientation: {
          type: "boolean",
          default: false,
          description: "Orient entity based on velocity direction"
        }
      },
      required: ["positions", "times"]
    },

    VelocityConfig: {
      type: "object",
      description: "Velocity vector visualization and orientation configuration",
      properties: {
        show: {
          type: "boolean",
          default: false,
          description: "Show velocity vector visualization"
        },
        style: {
          type: "object",
          description: "Velocity vector style",
          properties: {
            color: {
              type: "string",
              default: "#00ffff",
              description: "Vector color (CSS color)"
            },
            length: {
              type: "number",
              minimum: 0,
              default: 100,
              description: "Vector length in meters"
            },
            width: {
              type: "number",
              minimum: 1,
              default: 2,
              description: "Vector line width"
            }
          }
        },
        useForOrientation: {
          type: "boolean",
          default: false,
          description: "Use velocity direction for entity orientation"
        },
        referenceFrame: {
          type: "string",
          enum: ["FIXED", "INERTIAL"],
          default: "FIXED",
          description: "Reference frame for velocity calculation"
        }
      }
    },

    TimeVaryingMaterial: {
      type: "object",
      description: "Time-varying material properties",
      properties: {
        type: {
          type: "string",
          enum: ["sampled", "interval"],
          default: "sampled",
          description: "Material variation type"
        },
        property: {
          type: "string",
          enum: ["color", "opacity", "emissive"],
          default: "color",
          description: "Material property to vary"
        },
        samples: {
          type: "array",
          description: "Array of time-value samples (for sampled type)",
          items: {
            type: "object",
            properties: {
              time: {
                type: "string",
                format: "date-time",
                description: "ISO 8601 time string"
              },
              value: {
                oneOf: [
                  {
                    type: "string",
                    description: "Color value (CSS color) for color/emissive property"
                  },
                  {
                    type: "number",
                    minimum: 0,
                    maximum: 1,
                    description: "Opacity value (0-1) for opacity property"
                  }
                ]
              }
            },
            required: ["time", "value"]
          },
          minItems: 1
        },
        intervals: {
          type: "array",
          description: "Array of time intervals with values (for interval type)",
          items: {
            type: "object",
            properties: {
              start: {
                type: "string",
                format: "date-time",
                description: "Interval start time"
              },
              stop: {
                type: "string",
                format: "date-time",
                description: "Interval stop time"
              },
              value: {
                oneOf: [
                  {
                    type: "string",
                    description: "Color value (CSS color)"
                  },
                  {
                    type: "number",
                    minimum: 0,
                    maximum: 1,
                    description: "Opacity value (0-1)"
                  }
                ]
              }
            },
            required: ["start", "stop", "value"]
          },
          minItems: 1
        }
      },
      required: ["type", "property"]
    },

    EntityAvailability: {
      type: "object",
      description: "Time-based visibility configuration",
      properties: {
        start: {
          type: "string",
          format: "date-time",
          description: "Entity becomes visible at this time (ISO 8601)"
        },
        stop: {
          type: "string",
          format: "date-time",
          description: "Entity becomes hidden at this time (ISO 8601)"
        }
      }
    },

    // Base model type settings (shared properties)
    BaseModelTypeSettings: {
      type: "object",
      description: "Base settings for all 3D model types (loader is automatically determined by plugin based on format)",
      properties: {
        material: {
          type: "object",
          description: "Material override settings",
          properties: {
            color: { type: "string", description: "Material color override" },
            metallic: { type: "number", minimum: 0, maximum: 1, default: 0.5 },
            roughness: { type: "number", minimum: 0, maximum: 1, default: 0.5 },
            opacity: { type: "number", minimum: 0, maximum: 1, default: 1.0 },
            emissive: { type: "string", description: "Emissive color" },
            emissiveIntensity: { type: "number", minimum: 0, default: 0 }
          }
        },
        animation: {
          type: "object",
          description: "Animation settings",
          properties: {
            enabled: { type: "boolean", default: true, description: "Enable animations" },
            loop: { type: "boolean", default: true, description: "Loop animations" },
            speed: { type: "number", minimum: 0, default: 1.0, description: "Animation playback speed" },
            startTime: { type: "number", default: 0, description: "Animation start time in seconds" }
          }
        },
        performance: {
          type: "object",
          description: "Performance optimization settings",
          properties: {
            simplify: { type: "boolean", default: false, description: "Simplify geometry" },
            lod: { type: "boolean", default: true, description: "Enable level-of-detail" },
            cullBackfaces: { type: "boolean", default: true, description: "Cull backfaces" },
            maxPixelSize: { type: "number", minimum: 0, description: "Maximum pixel size for rendering" }
          }
        },
        shadows: {
          type: "object",
          description: "Shadow settings",
          properties: {
            cast: { type: "boolean", default: false, description: "Cast shadows" },
            receive: { type: "boolean", default: false, description: "Receive shadows" }
          }
        }
      }
    },

    // glTF model settings (Cesium native)
    ModelTypeSettings_gltf: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "glTF (GL Transmission Format JSON) specific settings (uses Cesium loader automatically)",
          properties: {
            draco: {
              type: "object",
              description: "Draco compression settings",
              properties: {
                enabled: { type: "boolean", default: true, description: "Enable Draco decompression" },
                decoderPath: { type: "string", description: "Path to Draco decoder" }
              }
            },
            ktx2: {
              type: "object",
              description: "KTX2 texture compression settings",
              properties: {
                enabled: { type: "boolean", default: true, description: "Enable KTX2 textures" },
                transcoderPath: { type: "string", description: "Path to KTX2 transcoder" }
              }
            },
            basePath: { type: "string", description: "Base path for resolving relative URLs" },
            upAxis: {
              type: "string",
              enum: ["x", "y", "z"],
              default: "y",
              description: "Up axis orientation"
            },
            forwardAxis: {
              type: "string",
              enum: ["x", "y", "z"],
              default: "-z",
              description: "Forward axis orientation"
            }
          }
        }
      ]
    },

    // GLB model settings (Cesium native)
    ModelTypeSettings_glb: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "GLB (GL Transmission Format Binary) specific settings (uses Cesium loader automatically)",
          properties: {
            draco: {
              type: "object",
              description: "Draco compression settings",
              properties: {
                enabled: { type: "boolean", default: true },
                decoderPath: { type: "string" }
              }
            },
            ktx2: {
              type: "object",
              description: "KTX2 texture compression settings",
              properties: {
                enabled: { type: "boolean", default: true },
                transcoderPath: { type: "string" }
              }
            },
            basePath: { type: "string", description: "Base path for resolving relative URLs" },
            upAxis: { type: "string", enum: ["x", "y", "z"], default: "y" },
            forwardAxis: { type: "string", enum: ["x", "y", "z"], default: "-z" }
          }
        }
      ]
    },

    // OBJ model settings (Three.js)
    ModelTypeSettings_obj: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "Wavefront OBJ specific settings (uses Three.js loader automatically)",
          properties: {
            materials: {
              type: "object",
              description: "Material library settings",
              properties: {
                loadMaterials: { type: "boolean", default: true, description: "Load MTL materials" },
                materialPath: { type: "string", description: "Path to material library" }
              }
            },
            smoothShading: { type: "boolean", default: true, description: "Enable smooth shading" },
            texturePath: { type: "string", description: "Path to texture files" }
          }
        }
      ]
    },

    // STL model settings (Three.js)
    ModelTypeSettings_stl: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "STL (Stereolithography) specific settings (uses Three.js loader automatically)",
          properties: {
            binary: { type: "boolean", default: true, description: "Load as binary STL" },
            smoothShading: { type: "boolean", default: true, description: "Enable smooth shading" },
            generateNormals: { type: "boolean", default: true, description: "Generate normals if missing" }
          }
        }
      ]
    },

    // FBX model settings (Three.js - animation support)
    ModelTypeSettings_fbx: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "Autodesk FBX specific settings (uses Three.js loader automatically)",
          properties: {
            animations: {
              type: "object",
              description: "Animation settings",
              properties: {
                enabled: { type: "boolean", default: true },
                loadAll: { type: "boolean", default: true, description: "Load all animations" },
                selectedAnimation: { type: "string", description: "Specific animation name to load" }
              }
            },
            skeletons: {
              type: "object",
              description: "Skeleton settings",
              properties: {
                enabled: { type: "boolean", default: true },
                normalizeBones: { type: "boolean", default: true }
              }
            },
            cameras: { type: "boolean", default: false, description: "Load cameras" },
            lights: { type: "boolean", default: false, description: "Load lights" }
          }
        }
      ]
    },

    // COLLADA model settings (Three.js)
    ModelTypeSettings_dae: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "COLLADA specific settings (uses Three.js loader automatically)",
          properties: {
            animations: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: true },
                loadAll: { type: "boolean", default: true }
              }
            },
            upAxis: { type: "string", enum: ["x", "y", "z"], default: "y" }
          }
        }
      ]
    },

    // PLY model settings (Three.js)
    ModelTypeSettings_ply: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "PLY (Polygon File Format) specific settings (uses Three.js loader automatically)",
          properties: {
            binary: { type: "boolean", default: true, description: "Load as binary PLY" },
            colors: { type: "boolean", default: true, description: "Load vertex colors" },
            normals: { type: "boolean", default: true, description: "Load vertex normals" },
            uvs: { type: "boolean", default: true, description: "Load texture coordinates" }
          }
        }
      ]
    },

    // 3DS model settings (Three.js - legacy)
    ModelTypeSettings_3ds: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "3D Studio specific settings (uses Three.js loader automatically)",
          properties: {
            
            animations: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: true },
                loadAll: { type: "boolean", default: true }
              }
            },
            materials: { type: "boolean", default: true, description: "Load materials" }
          }
        }
      ]
    },

    // AWD model settings (Three.js)
    ModelTypeSettings_awd: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "Away3D format specific settings (uses Three.js loader automatically)",
          properties: {
            
            animations: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: true },
                loadAll: { type: "boolean", default: true }
              }
            },
            compression: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: true },
                method: { type: "string", enum: ["lzma", "deflate"], default: "lzma" }
              }
            }
          }
        }
      ]
    },

    // BVH model settings (Three.js - motion capture)
    ModelTypeSettings_bvh: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "BVH (Biovision Hierarchy) motion capture specific settings (uses Three.js loader automatically)",
          properties: {
            
            animation: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: true },
                loop: { type: "boolean", default: true },
                speed: { type: "number", minimum: 0, default: 1.0 },
                startFrame: { type: "number", minimum: 0, default: 0 },
                endFrame: { type: "number", minimum: 0 }
              }
            },
            skeleton: {
              type: "object",
              properties: {
                showBones: { type: "boolean", default: false },
                boneSize: { type: "number", minimum: 0, default: 1.0 }
              }
            }
          }
        }
      ]
    },

    // G-Code model settings (Three.js - 3D printing)
    ModelTypeSettings_gcode: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "G-Code 3D printing specific settings (uses Three.js loader automatically)",
          properties: {
            
            toolpath: {
              type: "object",
              description: "Toolpath visualization settings",
              properties: {
                showExtrusions: { type: "boolean", default: true },
                showMoves: { type: "boolean", default: false },
                colorExtrusions: { type: "string", default: "#00ff00" },
                colorMoves: { type: "string", default: "#ff0000" },
                lineWidth: { type: "number", minimum: 0, default: 1.0 }
              }
            },
            layers: {
              type: "object",
              properties: {
                showAll: { type: "boolean", default: true },
                selectedLayer: { type: "number", minimum: 0 }
              }
            }
          }
        }
      ]
    },

    // MD2 model settings (Three.js - legacy game format)
    ModelTypeSettings_md2: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "MD2 (Quake 2) specific settings (uses Three.js loader automatically)",
          properties: {
            
            animations: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: true },
                interpolation: { type: "string", enum: ["linear", "smooth"], default: "linear" }
              }
            },
            textures: { type: "boolean", default: true, description: "Load textures" }
          }
        }
      ]
    },

    // PMD model settings (Three.js - MikuMikuDance)
    ModelTypeSettings_pmd: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "PMD (MikuMikuDance) specific settings (uses Three.js loader automatically)",
          properties: {
            
            animations: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: true },
                loadAll: { type: "boolean", default: true }
              }
            },
            morphing: {
              type: "object",
              description: "Morphing settings",
              properties: {
                enabled: { type: "boolean", default: true },
                selectedMorphs: {
                  type: "array",
                  items: { type: "string" },
                  description: "Selected morph targets to apply"
                }
              }
            },
            physics: { type: "boolean", default: false, description: "Enable physics simulation" }
          }
        }
      ]
    },

    // PMX model settings (Three.js - MikuMikuDance extended)
    ModelTypeSettings_pmx: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "PMX (MikuMikuDance Extended) specific settings (uses Three.js loader automatically)",
          properties: {
            
            animations: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: true },
                loadAll: { type: "boolean", default: true }
              }
            },
            morphing: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: true },
                selectedMorphs: { type: "array", items: { type: "string" } }
              }
            },
            physics: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: false },
                gravity: { type: "number", default: -9.81 },
                iterations: { type: "number", minimum: 1, default: 10 }
              }
            }
          }
        }
      ]
    },

    // PDB model settings (Three.js - molecular structure)
    ModelTypeSettings_pdb: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "PDB (Protein Data Bank) molecular structure specific settings (uses Three.js loader automatically)",
          properties: {
            
            atoms: {
              type: "object",
              description: "Atom visualization settings",
              properties: {
                show: { type: "boolean", default: true },
                size: { type: "number", minimum: 0, default: 1.0 },
                colorBy: { type: "string", enum: ["element", "chain", "residue"], default: "element" }
              }
            },
            bonds: {
              type: "object",
              description: "Bond visualization settings",
              properties: {
                show: { type: "boolean", default: true },
                width: { type: "number", minimum: 0, default: 0.1 },
                color: { type: "string", default: "#cccccc" }
              }
            },
            chains: {
              type: "object",
              properties: {
                show: { type: "boolean", default: true },
                selectedChains: { type: "array", items: { type: "string" } }
              }
            }
          }
        }
      ]
    },

    // PRWM model settings (Three.js - progressive mesh)
    ModelTypeSettings_prwm: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "PRWM (Progressive Web Mesh) specific settings (uses Three.js loader automatically)",
          properties: {
            
            compression: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: true },
                level: { type: "number", minimum: 0, maximum: 9, default: 6 }
              }
            },
            progressive: {
              type: "object",
              description: "Progressive loading settings",
              properties: {
                enabled: { type: "boolean", default: true },
                targetQuality: { type: "number", minimum: 0, maximum: 1, default: 1.0 }
              }
            }
          }
        }
      ]
    },

    // SEA3D model settings (Three.js)
    ModelTypeSettings_sea: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "SEA3D specific settings (uses Three.js loader automatically)",
          properties: {
            
            animations: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: true },
                loadAll: { type: "boolean", default: true }
              }
            },
            compression: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: true },
                method: { type: "string", enum: ["lzma", "deflate"], default: "lzma" }
              }
            }
          }
        }
      ]
    },

    // VRML model settings (Three.js - legacy)
    ModelTypeSettings_wrl: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "VRML (Virtual Reality Modeling Language) specific settings (uses Three.js loader automatically)",
          properties: {
            
            interactivity: {
              type: "object",
              description: "VRML interactivity features",
              properties: {
                enabled: { type: "boolean", default: false },
                sensors: { type: "boolean", default: false },
                scripts: { type: "boolean", default: false }
              }
            },
            animations: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: true },
                loadAll: { type: "boolean", default: true }
              }
            }
          }
        }
      ]
    },

    // X3D model settings (Three.js)
    ModelTypeSettings_x3d: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "X3D (Extensible 3D Graphics) specific settings (uses Three.js loader automatically)",
          properties: {
            
            interactivity: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: false },
                sensors: { type: "boolean", default: false },
                scripts: { type: "boolean", default: false }
              }
            },
            animations: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: true },
                loadAll: { type: "boolean", default: true }
              }
            },
            physics: {
              type: "object",
              properties: {
                enabled: { type: "boolean", default: false },
                gravity: { type: "number", default: -9.81 }
              }
            }
          }
        }
      ]
    },

    // IFC model settings (Three.js - BIM)
    ModelTypeSettings_ifc: {
      allOf: [
        { $ref: "#/definitions/BaseModelTypeSettings" },
        {
          type: "object",
          description: "IFC (Industry Foundation Classes) BIM specific settings (uses Three.js loader automatically)",
          properties: {
            
            bim: {
              type: "object",
              description: "BIM-specific settings",
              properties: {
                loadMetadata: { type: "boolean", default: true, description: "Load IFC metadata" },
                loadProperties: { type: "boolean", default: true, description: "Load element properties" },
                loadGeometry: { type: "boolean", default: true, description: "Load geometry" },
                coordinateSystem: {
                  type: "string",
                  enum: ["local", "project", "global"],
                  default: "project",
                  description: "Coordinate system for BIM data"
                }
              }
            },
            categories: {
              type: "object",
              description: "Category filtering",
              properties: {
                enabled: { type: "boolean", default: false },
                include: { type: "array", items: { type: "string" } },
                exclude: { type: "array", items: { type: "string" } }
              }
            },
            performance: {
              type: "object",
              properties: {
                simplify: { type: "boolean", default: false },
                lod: { type: "boolean", default: true },
                occlusionCulling: { type: "boolean", default: true }
              }
            }
          }
        }
      ]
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

      // Validate model type settings if provided
      if (entity.type === 'model' && entity.modelTypeSettings) {
        const modelType = entity.modelType || detectModelTypeFromUrl(entity.modelUrl);
        if (modelType) {
          const modelSettingsValidation = validateModelTypeSettings(modelType, entity.modelTypeSettings);
          if (!modelSettingsValidation.valid) {
            errors.push(...modelSettingsValidation.errors.map(err => `Entity ${entity.id}: ${err}`));
          }
        }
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

/**
 * Detect model type from URL extension
 * @param url - The model URL
 * @returns Detected model type or null
 */
function detectModelTypeFromUrl(url: string): string | null {
  if (!url) return null;
  const extension = url.toLowerCase().split('.').pop();
  const supportedTypes = ["gltf", "glb", "obj", "stl", "fbx", "dae", "ply", "3ds", "awd", "bvh", "gcode", "md2", "pmd", "pmx", "pdb", "prwm", "sea", "wrl", "x3d", "ifc"];
  return supportedTypes.includes(extension || '') ? extension || null : null;
}

/**
 * Default Cesium Ion access token (from schema default)
 */
export const DEFAULT_ACCESS_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJmYzcxMDM4Ni1lNGE3LTQ0MjEtOTI1ZC0zODFiYmY0OWQzNjAiLCJpZCI6MTI0OTQsInNjb3BlcyI6WyJhc3IiLCJnYyJdLCJpYXQiOjE1NjExMTA3Nzh9.S7j-y1rwwTxV9kmwdQSQCYRtppV29gj4Pchqp6MCo5A";

/**
 * Default configuration for GIS Plugin
 */
export const DEFAULT_GIS_PLUGIN_CONFIG = {
  accessToken: DEFAULT_ACCESS_TOKEN,
  initialView: {
    longitude: 108.94234,
    latitude: 34.26101,
    height: 1500,
    coordinateSystem: "WGS84",
    heading: 45,
    pitch: -30,
    range: 1000
  },
  coordinateSystem: "WGS84", // Default is WGS84 (no transformation needed)
  modelLoader: {
    useHybrid: true,
    preferCesium: true,
    threejsOptions: {
      castShadow: false,
      receiveShadow: false
    }
  },
  geometryRenderer: {
    useHybrid: true,
    preferCesium: true,
    useThreeJSFor: ["circle", "ellipse", "bezier", "spline", "arc"],
    threejsOptions: {
      lineWidth: 2,
      antialias: true,
      depthTest: true
    }
  },
  entities: [],
  supportedFormats: ["gltf", "glb", "obj", "stl", "fbx", "dae", "ply", "3ds", "awd", "bvh", "gcode", "md2", "pmd", "pmx", "pdb", "prwm", "sea", "wrl", "x3d", "ifc"]
};

/**
 * Default model type settings for each format
 */
export const DEFAULT_MODEL_TYPE_SETTINGS: Record<string, any> = {
  gltf: {
    draco: { enabled: true },
    ktx2: { enabled: true },
    upAxis: "y",
    forwardAxis: "-z",
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: true, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  glb: {
    draco: { enabled: true },
    ktx2: { enabled: true },
    upAxis: "y",
    forwardAxis: "-z",
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: true, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  obj: {
    materials: { loadMaterials: true },
    smoothShading: true,
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: false, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  stl: {
    binary: true,
    smoothShading: true,
    generateNormals: true,
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: false, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  fbx: {
    animations: { enabled: true, loadAll: true },
    skeletons: { enabled: true, normalizeBones: true },
    cameras: false,
    lights: false,
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: true, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  dae: {
    animations: { enabled: true, loadAll: true },
    upAxis: "y",
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: true, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  ply: {
    binary: true,
    colors: true,
    normals: true,
    uvs: true,
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: false, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  "3ds": {
    animations: { enabled: true, loadAll: true },
    materials: true,
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: true, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  awd: {
    animations: { enabled: true, loadAll: true },
    compression: { enabled: true, method: "lzma" },
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: true, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  bvh: {
    animation: { enabled: true, loop: true, speed: 1.0, startFrame: 0 },
    skeleton: { showBones: false, boneSize: 1.0 },
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  gcode: {
    toolpath: { showExtrusions: true, showMoves: false, colorExtrusions: "#00ff00", colorMoves: "#ff0000", lineWidth: 1.0 },
    layers: { showAll: true },
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: false, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  md2: {
    animations: { enabled: true, interpolation: "linear" },
    textures: true,
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: true, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  pmd: {
    animations: { enabled: true, loadAll: true },
    morphing: { enabled: true, selectedMorphs: [] },
    physics: false,
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: true, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  pmx: {
    animations: { enabled: true, loadAll: true },
    morphing: { enabled: true, selectedMorphs: [] },
    physics: { enabled: false, gravity: -9.81, iterations: 10 },
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: true, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  pdb: {
    atoms: { show: true, size: 1.0, colorBy: "element" },
    bonds: { show: true, width: 0.1, color: "#cccccc" },
    chains: { show: true, selectedChains: [] },
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: false, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  prwm: {
    compression: { enabled: true, level: 6 },
    progressive: { enabled: true, targetQuality: 1.0 },
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: false, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  sea: {
    animations: { enabled: true, loadAll: true },
    compression: { enabled: true, method: "lzma" },
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: true, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  wrl: {
    interactivity: { enabled: false, sensors: false, scripts: false },
    animations: { enabled: true, loadAll: true },
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: true, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  x3d: {
    interactivity: { enabled: false, sensors: false, scripts: false },
    animations: { enabled: true, loadAll: true },
    physics: { enabled: false, gravity: -9.81 },
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: true, loop: true, speed: 1.0, startTime: 0 },
    performance: { simplify: false, lod: true, cullBackfaces: true },
    shadows: { cast: false, receive: false }
  },
  ifc: {
    bim: { loadMetadata: true, loadProperties: true, loadGeometry: true, coordinateSystem: "project" },
    categories: { enabled: false, include: [], exclude: [] },
    performance: { simplify: false, lod: true, occlusionCulling: true },
    material: { metallic: 0.5, roughness: 0.5, opacity: 1.0 },
    animation: { enabled: false, loop: true, speed: 1.0, startTime: 0 },
    shadows: { cast: false, receive: false }
  }
};

/**
 * Get default settings for a specific model type
 * @param modelType - The model type (e.g., 'gltf', 'obj', 'fbx')
 * @returns Default settings object for the model type
 */
export function getDefaultModelTypeSettings(modelType: string): any {
  return DEFAULT_MODEL_TYPE_SETTINGS[modelType.toLowerCase()] || DEFAULT_MODEL_TYPE_SETTINGS.gltf;
}

/**
 * Validate model type settings
 * @param modelType - The model type
 * @param settings - The settings to validate
 * @returns Validation result with errors if any
 */
export function validateModelTypeSettings(modelType: string, settings: any): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const supportedTypes = ["gltf", "glb", "obj", "stl", "fbx", "dae", "ply", "3ds", "awd", "bvh", "gcode", "md2", "pmd", "pmx", "pdb", "prwm", "sea", "wrl", "x3d", "ifc"];

  if (!supportedTypes.includes(modelType.toLowerCase())) {
    errors.push(`Unsupported model type: ${modelType}`);
    return { valid: false, errors };
  }

  // Note: Loader is automatically determined by the plugin based on model format
  // No need to validate loader in user settings

  // Validate animation settings
  if (settings && settings.animation) {
    if (typeof settings.animation.speed === "number" && settings.animation.speed < 0) {
      errors.push("Animation speed must be non-negative");
    }
    if (typeof settings.animation.startTime === "number" && settings.animation.startTime < 0) {
      errors.push("Animation start time must be non-negative");
    }
  }

  // Validate material settings
  if (settings && settings.material) {
    if (settings.material.metallic !== undefined && (settings.material.metallic < 0 || settings.material.metallic > 1)) {
      errors.push("Material metallic value must be between 0 and 1");
    }
    if (settings.material.roughness !== undefined && (settings.material.roughness < 0 || settings.material.roughness > 1)) {
      errors.push("Material roughness value must be between 0 and 1");
    }
    if (settings.material.opacity !== undefined && (settings.material.opacity < 0 || settings.material.opacity > 1)) {
      errors.push("Material opacity value must be between 0 and 1");
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

// Export schema for use in other files
export default GIS_PLUGIN_SCHEMA;
