/**
 * Enhanced JSON Schema for GIS Plugin with Coordinate System Support
 */

// Import DEFAULT_ACCESS_TOKEN from plugin defaults
import { DEFAULT_ACCESS_TOKEN } from '../config/defaults';
export { DEFAULT_ACCESS_TOKEN };

export const GIS_PLUGIN_SCHEMA = {
  $schema: "http://json-schema.org/draft-07/schema#",
  title: "GIS Plugin Configuration",
  description: "Configuration schema for GIS plugin with coordinate system support",
  type: "object",
  properties: {
    // Cesium Ion access token
    accessToken: {
      type: "string",
      default: DEFAULT_ACCESS_TOKEN,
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
          $ref: "#/definitions/RendererOptions",
          description: "[DEPRECATED] Use 'rendererOptions' property instead. Three.js specific options. Kept for backward compatibility."
        },
        rendererOptions: {
          $ref: "#/definitions/RendererOptions",
          description: "Unified renderer options for hybrid rendering. Consolidates Three.js specific options that can be applied when using Three.js renderer for models."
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
          $ref: "#/definitions/RendererOptions",
          description: "[DEPRECATED] Use 'rendererOptions' property instead. Three.js specific options for geometric rendering. Kept for backward compatibility."
        },
        rendererOptions: {
          $ref: "#/definitions/RendererOptions",
          description: "Unified renderer options for hybrid rendering. Consolidates Three.js specific options that can be applied when using Three.js renderer for geometries."
        }
      }
    },

    // Masking configuration - Show only a specified area on the map
    masking: {
      type: "object",
      description: "Area masking configuration to show only a specified region. Useful for focusing on a specific area or hiding everything outside a boundary. Supports two types: 'clip' (clipping polygons that hide areas outside, default) and 'inverse' (inverse polygon overlay that tints everything outside the specified polygon).",
      properties: {
        enabled: {
          type: "boolean",
          default: false,
          description: "Enable/disable area masking. When true, the map will only show the area defined by the polygon. When false, masking is disabled and the entire map is visible."
        },
        type: {
          type: "string",
          enum: ["clip", "inverse"],
          default: "clip",
          description: "Masking type: 'clip' uses clipping polygons to hide areas outside the polygon (default, works in all Cesium versions). 'inverse' renders an inverse polygon (outer boundary minus inner polygon) similar to CZML background mapping, tinting everything outside the specified polygon."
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
        outerBoundary: {
          type: "array",
          description: "Optional outer boundary coordinates (only used when type === 'inverse'). When provided, the inverse mask will use this boundary as the outside polygon; otherwise, a default world-sized boundary is used. Useful when you want the mask to cover only a subset of the globe while still excluding the inner polygon.",
          items: {
            $ref: "#/definitions/Coordinate"
          },
          minItems: 3
        },
        edgeColor: {
          type: "string",
          default: "#ffffff",
          description: "Color of the boundary edge line that marks the clipping polygon (used with 'clip' type). Accepts CSS color values (hex, rgb, named colors). Examples: '#ffffff' (white), '#00ff00' (green), 'rgb(255, 0, 0)' (red). The edge helps visualize the masked boundary when clip masking is used.",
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
          description: "Background color for the overlay outside the polygon (used with 'inverse' type). Accepts CSS color values (hex, rgb, named colors). Examples: '#000000' (black), '#333333' (dark gray), 'rgb(0, 0, 0)' (black). This color is applied to areas outside the polygon with the specified alpha transparency.",
          examples: ["#000000", "#333333", "rgb(0, 0, 0)", "black"]
        },
        backgroundAlpha: {
          type: "number",
          minimum: 0,
          maximum: 1,
          default: 0.4,
          description: "Alpha transparency value for the background overlay (used with 'inverse' type). Range: 0 (fully transparent) to 1 (fully opaque). Default is 0.4 (40% opacity). Higher values create a darker overlay, lower values create a lighter overlay.",
          examples: [0.2, 0.4, 0.6, 0.8]
        },
        cameraConstraints: {
          type: "object",
          description: "Optional camera constraint configuration applied when masking.type === 'inverse'. Allows fine-tuning zoom range and the permitted camera movement rectangle around the mask.",
          properties: {
            minZoomScale: {
              type: "number",
              minimum: 0,
              default: 0.1,
              description: "Scale factor (relative to mask size) for the minimum zoom distance. Smaller values allow zooming closer. Default 0.1 (~15x zoom in)."
            },
            maxZoomScale: {
              type: "number",
              minimum: 0,
              default: 25,
              description: "Scale factor (relative to mask size) for the maximum zoom distance. Larger values allow zooming farther away. Default 25 (~25x polygon size)."
            },
            movementScale: {
              type: "number",
              minimum: 0,
              default: 1.7,
              description: "Scale factor used to shrink the allowed camera rectangle. Values > 1 tighten the allowed movement area; default 1.7 keeps the mask hole centered."
            }
          }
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
          "type": "inverse",
          "polygon": [
            { "longitude": -115.0, "latitude": 37.0 },
            { "longitude": -115.0, "latitude": 32.0 },
            { "longitude": -107.0, "latitude": 33.0 },
            { "longitude": -102.0, "latitude": 31.0 },
            { "longitude": -102.0, "latitude": 35.0 }
          ],
          "backgroundColor": "#000000",
          "backgroundAlpha": 0.45,
          "edgeColor": "#ff00ff",
          "edgeWidth": 2.0,
          "cameraConstraints": {
            "minZoomScale": 0.05,
            "maxZoomScale": 15,
            "movementScale": 2.0
          }
        }
      ]
    },

    // Clock configuration for time-based animations
    clock: {
      $ref: "#/definitions/ClockConfig",
      description: "Cesium clock configuration for time-based animations, entity availability, and time-varying properties. Controls the timeline and animation playback."
    },

    // Terrain configuration
    terrain: {
      $ref: "#/definitions/Terrain",
      description: "Terrain provider configuration. Controls the terrain rendering (elevation data, terrain provider type, etc.)."
    },

    // Camera configuration
    camera: {
      type: "object",
      description: "Camera position and orientation configuration",
      properties: {
        position: {
          type: "object",
          description: "Camera position",
          properties: {
            lng: { type: "number", minimum: -180, maximum: 180, description: "Longitude in decimal degrees" },
            lat: { type: "number", minimum: -90, maximum: 90, description: "Latitude in decimal degrees" },
            height: { type: "number", minimum: 0, description: "Height in meters" }
          },
          required: ["lng", "lat", "height"]
        },
        heading: { type: "number", minimum: 0, maximum: 360, description: "Camera heading in degrees (0 = North)" },
        pitch: { type: "number", minimum: -90, maximum: 90, description: "Camera pitch in degrees" },
        roll: { type: "number", description: "Camera roll in degrees" },
        range: { type: "number", minimum: 0, description: "Camera distance from target in meters" }
      }
    },

    // Viewer UI controls
    scene3DOnly: {
      type: "boolean",
      default: false,
      description: "Force 3D scene mode only (disable 2D and Columbus View)"
    },
    baseLayerPicker: {
      type: "boolean",
      default: false,
      description: "Show base layer picker widget"
    },
    geocoder: {
      type: "boolean",
      default: false,
      description: "Show geocoder widget"
    },
    homeButton: {
      type: "boolean",
      default: false,
      description: "Show home button widget"
    },
    sceneModePicker: {
      type: "boolean",
      default: false,
      description: "Show scene mode picker widget (2D/3D/Columbus View)"
    },
    selectionIndicator: {
      type: "boolean",
      default: false,
      description: "Show selection indicator widget"
    },
    timeline: {
      type: "boolean",
      default: false,
      description: "Show timeline widget (for time-based animations)"
    },
    navigationHelpButton: {
      type: "boolean",
      default: false,
      description: "Show navigation help button widget"
    },
    animation: {
      type: "boolean",
      default: false,
      description: "Show animation widget (play/pause controls)"
    },
    shouldAnimate: {
      type: "boolean",
      default: true,
      description: "Whether animations should start automatically"
    },
    fullscreenButton: {
      type: "boolean",
      default: false,
      description: "Show fullscreen button widget"
    },
    baseLayer: {
      type: "string",
      enum: ["bing", "mapbox", "openstreetmap", "arcgis", "custom"],
      description: "Base imagery layer type"
    },

    // 3D Tiles configuration
    tilesets: {
      type: "array",
      description: "3D Tiles tilesets to load and display",
      items: {
        $ref: "#/definitions/Tileset3DConfig"
      }
    },

    // Data sources configuration
    dataSources: {
      type: "array",
      description: "Data sources to load (CZML, GeoJSON, KML, TopoJSON, etc.)",
      items: {
        $ref: "#/definitions/DataSourceConfig"
      }
    },

    // Post-processing effects
    postProcessing: {
      type: "array",
      description: "Post-processing effects to apply (bloom, ambient occlusion, etc.)",
      items: {
        $ref: "#/definitions/PostProcessingConfig"
      }
    },

    // Lighting configuration
    lighting: {
      $ref: "#/definitions/LightingConfig",
      description: "Lighting configuration including directional lighting and Image-Based Lighting (IBL)"
    },

    // Fog configuration
    fog: {
      $ref: "#/definitions/FogConfig",
      description: "Fog effect configuration for atmospheric rendering"
    },

    // Atmosphere configuration
    atmosphere: {
      $ref: "#/definitions/AtmosphereConfig",
      description: "Atmosphere rendering configuration (ground atmosphere, brightness, hue, saturation, etc.)"
    },

    // Shadows configuration
    shadows: {
      oneOf: [
        {
          type: "boolean",
          description: "Enable/disable shadows globally"
        },
        {
          type: "object",
          description: "Detailed shadow configuration",
          properties: {
            enabled: { type: "boolean", default: true, description: "Enable shadows" },
            cast: { type: "boolean", default: false, description: "Cast shadows" },
            receive: { type: "boolean", default: false, description: "Receive shadows" },
            softShadows: { type: "boolean", default: false, description: "Enable soft shadows" },
            size: { type: "number", minimum: 512, default: 2048, description: "Shadow map size" }
          }
        }
      ]
    },

    // I3S (Indexed 3D Scene Layers) configuration
    i3sProviders: {
      type: "array",
      description: "I3S providers for ArcGIS Scene Layers",
      items: {
        $ref: "#/definitions/I3SConfig"
      }
    },

    // Particle systems configuration
    particleSystems: {
      type: "array",
      description: "Particle systems (fireworks, tails, weather effects, etc.)",
      items: {
        $ref: "#/definitions/ParticleSystemConfig"
      }
    },

    // Inspector configuration
    inspector: {
      $ref: "#/definitions/InspectorConfig",
      description: "Cesium Inspector configuration for debugging and performance monitoring"
    },

    // HTML overlays configuration
    htmlOverlays: {
      type: "array",
      description: "HTML/CSS overlays positioned on the globe",
      items: {
        $ref: "#/definitions/HTMLOverlayConfig"
      }
    },

    // Custom geocoder configuration
    customGeocoder: {
      type: "object",
      description: "Custom geocoder service configuration (Nominatim, Mapbox, Google, Pelias, etc.)",
      properties: {
        type: {
          type: "string",
          enum: ["nominatim", "mapbox", "google", "pelias", "custom"],
          description: "Geocoder service type"
        },
        url: {
          type: "string",
          format: "uri",
          description: "Custom geocoder service URL (required for custom type)"
        },
        apiKey: {
          type: "string",
          description: "API key for geocoder service (required for Mapbox, Google)"
        },
        placeholder: {
          type: "string",
          default: "Search for a place...",
          description: "Placeholder text for geocoder input"
        }
      },
      required: ["type"]
    },

    // Entity clamping configuration
    entityClamping: {
      $ref: "#/definitions/EntityClampingConfig",
      description: "Entity clamping configuration (clamp entities to terrain or 3D Tiles)"
    },

    // Terrain clipping planes
    terrainClippingPlanes: {
      type: "array",
      description: "Clipping planes for terrain",
      items: {
        $ref: "#/definitions/ClippingPlaneConfig"
      }
    },

    // Scene transition configuration
    sceneTransition: {
      $ref: "#/definitions/SceneTransitionConfig",
      description: "Scene transition configuration (smooth morphing between 2D/3D/Columbus View)"
    },

    // Multi-viewport configuration
    viewports: {
      type: "array",
      description: "Multiple viewport configuration for split-screen views",
      items: {
        $ref: "#/definitions/ViewportConfig"
      }
    },

    // Custom primitives configuration
    customPrimitives: {
      type: "array",
      description: "Custom primitives beyond standard entities",
      items: {
        $ref: "#/definitions/CustomPrimitiveConfig"
      }
    },

    // Entity clustering configuration
    clustering: {
      $ref: "#/definitions/ClusteringConfig",
      description: "Entity clustering configuration for performance optimization"
    },

    // Imagery adjustments
    imageryAdjustments: {
      type: "array",
      description: "Imagery layer adjustments (brightness, contrast, saturation, gamma, hue)",
      items: {
        type: "object",
        properties: {
          layerId: {
            type: "string",
            description: "ID of the imagery layer to adjust (optional, applies to all layers if not specified)"
          },
          adjustment: {
            $ref: "#/definitions/ImageryAdjustmentConfig"
          }
        },
        required: ["adjustment"]
      }
    },

    // Coordinate axes display
    showCoordinateAxes: {
      type: "boolean",
      default: false,
      description: "Show coordinate axes (East-North-Up frame) on the globe"
    },
    coordinateAxes: {
      $ref: "#/definitions/CoordinateAxesConfig",
      description: "Coordinate axes configuration (origin, length, labels, etc.)"
    },

    // Marker visibility
    showInitialViewMarker: {
      type: "boolean",
      default: false,
      description: "Show a marker at the initial view position"
    },
    showLookAtMarker: {
      type: "boolean",
      default: false,
      description: "Show a marker at the camera look-at position"
    },
    trackedEntityId: {
      type: "string",
      description: "ID of an entity to track (sets viewer.trackedEntity when found)"
    },

    // Entities array
    entities: {
      type: "array",
      description: "3D entities to display on the map",
      items: {
        $ref: "#/definitions/Entity"
      }
    },

    // Unified animations configuration (camera, models, geometries)
    animations: {
      type: "array",
      description: "Unified animations for camera, models, and geometries. Supports auto-start and event-driven animations.",
      items: {
        $ref: "#/definitions/UnifiedAnimationConfig"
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
              $ref: "#/definitions/ModelMaterialSettings",
              description: "Unified material settings for entity styling. Supports both Cesium and Three.js material capabilities. The plugin automatically applies the appropriate settings based on the renderer."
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
        manualAnimation: {
          $ref: "#/definitions/ManualAnimation",
          description: "Manually controlled animation settings for Cesium model entities (GLTF/GLB). Allows animations to run independently of Cesium clock."
        },
        velocity: {
          $ref: "#/definitions/VelocityConfig",
          description: "Velocity vector visualization and orientation configuration"
        },
        timeVaryingMaterial: {
          $ref: "#/definitions/TimeVaryingMaterial",
          description: "Time-varying material properties (color, opacity changes over time)"
        },
        animations: {
          type: "array",
          description: "Unified animations for this entity (models, geometries). Supports built-in, procedural, keyframe, path, and sampled animations.",
          items: {
            $ref: "#/definitions/UnifiedAnimationConfig"
          }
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

    ClockConfig: {
      type: "object",
      description: "Cesium clock configuration for time-based animations and time-varying properties. Controls the timeline, animation playback speed, and time range.",
      properties: {
        startTime: {
          type: "string",
          format: "date-time",
          description: "Start time for the clock in ISO 8601 format (e.g., '2024-01-01T00:00:00Z'). Defines when the timeline begins."
        },
        stopTime: {
          type: "string",
          format: "date-time",
          description: "Stop time for the clock in ISO 8601 format (e.g., '2024-12-31T23:59:59Z'). Defines when the timeline ends."
        },
        currentTime: {
          type: "string",
          format: "date-time",
          description: "Current time position in ISO 8601 format. Sets the initial time when the viewer loads."
        },
        clockRange: {
          type: "string",
          enum: ["LOOP_STOP", "CLAMPED", "UNBOUNDED"],
          default: "LOOP_STOP",
          description: "Clock range behavior. LOOP_STOP: loop between startTime and stopTime. CLAMPED: stop at boundaries. UNBOUNDED: continue beyond boundaries."
        },
        clockStep: {
          type: "string",
          enum: ["SYSTEM_CLOCK_MULTIPLIER", "TICK_DEPENDENT"],
          default: "SYSTEM_CLOCK_MULTIPLIER",
          description: "Clock step mode. SYSTEM_CLOCK_MULTIPLIER: advance based on system time. TICK_DEPENDENT: advance each frame."
        },
        multiplier: {
          type: "number",
          default: 1.0,
          description: "Time speed multiplier. 1.0 = real-time, 2.0 = 2x speed, 0.5 = half speed, 0 = paused."
        },
        shouldAnimate: {
          type: "boolean",
          default: true,
          description: "Whether the clock should animate automatically. When false, clock is paused and must be advanced manually. Note: Manual animations can still run independently when shouldAnimate is false."
        }
      }
    },

    // Unified animation settings for all 3D models (Cesium and Three.js)
    ModelAnimationSettings: {
      type: "object",
      description: "Unified animation settings for all 3D model types. Supports both Cesium (GLTF/GLB) and Three.js (FBX, DAE, 3DS, etc.) animation capabilities. The plugin automatically applies the appropriate settings based on the model format.",
      properties: {
        // Common animation properties (work for both Cesium and Three.js)
        enabled: {
          type: "boolean",
          default: true,
          description: "Enable animations. When true, animations will be loaded and can be played. Applies to both Cesium and Three.js models."
        },
        loop: {
          oneOf: [
            {
              type: "boolean",
              description: "Loop animations (for Three.js models). When true, animations repeat continuously. When false, animations play once and stop."
            },
            {
              type: "string",
              enum: ["NONE", "REPEAT", "MIRRORED_REPEAT"],
              description: "Loop mode for Cesium models. NONE: play once and stop. REPEAT: loop continuously. MIRRORED_REPEAT: ping-pong (forward then backward)."
            }
          ],
          default: true,
          description: "Animation loop mode. Boolean for Three.js models, string enum for Cesium models."
        },
        speed: {
          type: "number",
          minimum: 0,
          default: 1.0,
          description: "Animation playback speed multiplier. 1.0 = normal speed, 2.0 = 2x speed, 0.5 = half speed. Works for both Cesium and Three.js models. For Cesium manual animations, this is also called 'speedup'."
        },
        autoPlay: {
          type: "boolean",
          default: true,
          description: "Automatically play animation when model loads. When false, animation must be started manually. Works for both Cesium and Three.js models. For Cesium manual animations, this is also called 'autoStart'."
        },
        animationName: {
          type: "string",
          description: "Name of specific animation clip to play. For Cesium models, controls which animation to use. For Three.js models, this is also called 'clipName' or 'selectedAnimation'."
        },
        clipIndex: {
          type: "number",
          minimum: 0,
          description: "Index of animation clip to play (0-based). Only used for Three.js models when loadAll is true. Default: 0 (first animation)."
        },
        reverse: {
          type: "boolean",
          default: false,
          description: "Play animation in reverse. When true, animation plays backward. Primarily for Cesium models, but can be applied to Three.js models."
        },
        
        // Three.js specific properties
        loadAll: {
          type: "boolean",
          default: true,
          description: "Load all animations from the model (Three.js only). When false, only the selected animation will be loaded. Ignored for Cesium models."
        },
        selectedAnimation: {
          type: "string",
          description: "Name of specific animation to load (Three.js only, only used when loadAll is false). If not specified and loadAll is false, the first animation will be loaded. Ignored for Cesium models."
        },
        clipName: {
          type: "string",
          description: "Name of specific animation clip to play (Three.js only). Overrides clipIndex if specified. Ignored for Cesium models."
        },
        timeScale: {
          type: "number",
          minimum: 0,
          default: 1.0,
          description: "Time scale for animation (Three.js only, same as speed, for compatibility with Three.js AnimationMixer). Ignored for Cesium models."
        },
        startTime: {
          type: "number",
          minimum: 0,
          default: 0,
          description: "Animation start time offset in seconds (Three.js only). Animation will start from this time position. Ignored for Cesium models."
        },
        startFrame: {
          type: "number",
          minimum: 0,
          description: "Animation start frame (Three.js only, for frame-based animations like BVH, MD2). Overrides startTime if specified. Ignored for Cesium models."
        },
        endFrame: {
          type: "number",
          minimum: 0,
          description: "Animation end frame (Three.js only, for frame-based animations). If not specified, uses the animation's total frame count. Ignored for Cesium models."
        },
        interpolation: {
          type: "string",
          enum: ["linear", "smooth", "step"],
          default: "linear",
          description: "Interpolation method for animation keyframes (Three.js only). linear: linear interpolation. smooth: smooth interpolation. step: step interpolation (no interpolation). Ignored for Cesium models."
        },
        blendMode: {
          type: "string",
          enum: ["normal", "additive", "multiply"],
          default: "normal",
          description: "Animation blending mode when multiple animations are active (Three.js only). normal: standard blending. additive: additive blending. multiply: multiplicative blending. Ignored for Cesium models."
        },
        weight: {
          type: "number",
          minimum: 0,
          maximum: 1,
          default: 1.0,
          description: "Animation weight (0-1) (Three.js only). Controls the influence of this animation when blended with others. 1.0 = full influence, 0.0 = no influence. Ignored for Cesium models."
        },
        
        // Cesium manual animation specific properties
        manualControl: {
          type: "boolean",
          default: false,
          description: "Enable manual animation control for Cesium models (GLTF/GLB). When true, animations are controlled manually via start/stop/seek methods, independent of Cesium clock. Ignored for Three.js models."
        },
        updateInterval: {
          type: "number",
          minimum: 1,
          default: 16,
          description: "Update interval in milliseconds for manual animation control (Cesium only). Lower values = smoother animation but higher CPU usage. Default 16ms (~60fps). Ignored for Three.js models."
        }
      }
    },

    // Legacy: ThreeJSAnimationSettings (kept for backward compatibility)
    ThreeJSAnimationSettings: {
      type: "object",
      description: "[DEPRECATED] Use ModelAnimationSettings instead. Comprehensive Three.js animation settings for models loaded via Three.js (FBX, DAE, 3DS, etc.). Controls animation loading, playback, and behavior.",
      properties: {
        enabled: {
          type: "boolean",
          default: true,
          description: "Enable animations. When true, animations will be loaded and can be played."
        },
        loadAll: {
          type: "boolean",
          default: true,
          description: "Load all animations from the model. When false, only the selected animation will be loaded."
        },
        selectedAnimation: {
          type: "string",
          description: "Name of specific animation to load (only used when loadAll is false). If not specified and loadAll is false, the first animation will be loaded."
        },
        clipIndex: {
          type: "number",
          minimum: 0,
          description: "Index of animation clip to play (0-based). Only used when loadAll is true. Default: 0 (first animation)."
        },
        clipName: {
          type: "string",
          description: "Name of specific animation clip to play. Overrides clipIndex if specified."
        },
        loop: {
          type: "boolean",
          default: true,
          description: "Loop animations. When true, animations will repeat continuously. When false, animations play once and stop."
        },
        speed: {
          type: "number",
          minimum: 0,
          default: 1.0,
          description: "Animation playback speed multiplier. 1.0 = normal speed, 2.0 = 2x speed, 0.5 = half speed."
        },
        timeScale: {
          type: "number",
          minimum: 0,
          default: 1.0,
          description: "Time scale for animation (same as speed, for compatibility with Three.js AnimationMixer)."
        },
        startTime: {
          type: "number",
          minimum: 0,
          default: 0,
          description: "Animation start time offset in seconds. Animation will start from this time position."
        },
        startFrame: {
          type: "number",
          minimum: 0,
          description: "Animation start frame (for frame-based animations like BVH, MD2). Overrides startTime if specified."
        },
        endFrame: {
          type: "number",
          minimum: 0,
          description: "Animation end frame (for frame-based animations). If not specified, uses the animation's total frame count."
        },
        interpolation: {
          type: "string",
          enum: ["linear", "smooth", "step"],
          default: "linear",
          description: "Interpolation method for animation keyframes. linear: linear interpolation. smooth: smooth interpolation. step: step interpolation (no interpolation)."
        },
        autoPlay: {
          type: "boolean",
          default: true,
          description: "Automatically play animation when model loads. When false, animation must be started manually."
        },
        blendMode: {
          type: "string",
          enum: ["normal", "additive", "multiply"],
          default: "normal",
          description: "Animation blending mode when multiple animations are active. normal: standard blending. additive: additive blending. multiply: multiplicative blending."
        },
        weight: {
          type: "number",
          minimum: 0,
          maximum: 1,
          default: 1.0,
          description: "Animation weight (0-1). Controls the influence of this animation when blended with others. 1.0 = full influence, 0.0 = no influence."
        }
      }
    },

    // Legacy: ManualAnimation (kept for backward compatibility)
    ManualAnimation: {
      type: "object",
      description: "[DEPRECATED] Use ModelAnimationSettings with manualControl: true instead. Manually controlled animation configuration for Cesium models. Allows animations to run independently of the Cesium clock/timeline, enabling precise control via start/stop/seek operations.",
      properties: {
        enabled: {
          type: "boolean",
          default: false,
          description: "Enable manual animation control. When true, animations are controlled manually via start/stop/seek methods, independent of Cesium clock."
        },
        animationName: {
          type: "string",
          description: "Name of specific animation to control. If not specified, all animations in the model will be controlled. Use this to control a specific animation clip."
        },
        loop: {
          type: "string",
          enum: ["NONE", "REPEAT", "MIRRORED_REPEAT"],
          default: "REPEAT",
          description: "Animation loop mode. NONE: play once and stop. REPEAT: loop continuously. MIRRORED_REPEAT: ping-pong (forward then backward)."
        },
        speedup: {
          type: "number",
          minimum: 0,
          default: 1.0,
          description: "Animation playback speed multiplier. 1.0 = normal speed, 2.0 = 2x speed, 0.5 = half speed."
        },
        reverse: {
          type: "boolean",
          default: false,
          description: "Play animation in reverse. When true, animation plays backward."
        },
        autoStart: {
          type: "boolean",
          default: true,
          description: "Automatically start animation when model loads. When false, animation must be started manually via API."
        },
        updateInterval: {
          type: "number",
          minimum: 1,
          default: 16,
          description: "Update interval in milliseconds for manual animation control. Lower values = smoother animation but higher CPU usage. Default 16ms (~60fps)."
        }
      },
      required: ["enabled"]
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

    // Unified material settings for all 3D models (Cesium and Three.js)
    ModelMaterialSettings: {
      type: "object",
      description: "Unified material settings for all 3D model types. Supports both Cesium (GLTF/GLB) and Three.js (FBX, DAE, 3DS, etc.) material capabilities. The plugin automatically applies the appropriate settings based on the model format.",
      properties: {
        // Common material properties (work for both Cesium and Three.js)
        color: {
          type: "string",
          description: "Material color in CSS format (hex, rgb, named colors). Applies to both Cesium and Three.js models."
        },
        opacity: {
          type: "number",
          minimum: 0,
          maximum: 1,
          default: 1.0,
          description: "Material opacity (0 = transparent, 1 = opaque). Applies to both Cesium and Three.js models."
        },
        metallic: {
          type: "number",
          minimum: 0,
          maximum: 1,
          default: 0.5,
          description: "Metallic factor for PBR materials (0 = dielectric, 1 = metal). Applies to both Cesium and Three.js models. For Three.js, this is also called 'metalness'."
        },
        roughness: {
          type: "number",
          minimum: 0,
          maximum: 1,
          default: 0.5,
          description: "Roughness factor for PBR materials (0 = smooth, 1 = rough). Applies to both Cesium and Three.js models."
        },
        emissive: {
          type: "string",
          description: "Emissive color in CSS format. Applies to both Cesium and Three.js models."
        },
        emissiveIntensity: {
          type: "number",
          minimum: 0,
          default: 0,
          description: "Emissive intensity (0 = no emission, higher = brighter). Applies to both Cesium and Three.js models."
        },
        transparent: {
          type: "boolean",
          default: false,
          description: "Enable transparency (Three.js only). When true, opacity < 1.0 will render as transparent. Ignored for Cesium models (opacity is always respected)."
        },
        
        // Three.js specific properties
        type: {
          type: "string",
          enum: ["basic", "standard", "phong", "lambert", "physical", "toon", "normal", "points", "line", "lineBasic", "lineDashed", "sprite", "shadow", "meshDepth", "meshDistance", "meshNormal", "meshPhong", "meshPhysical", "meshStandard", "meshToon"],
          default: "standard",
          description: "Material type (Three.js only). Determines the material shader and properties. Ignored for Cesium models (uses PBR materials)."
        },
        metalness: {
          type: "number",
          minimum: 0,
          maximum: 1,
          default: 0.5,
          description: "Metalness factor (Three.js only, same as metallic, for compatibility). Ignored for Cesium models."
        },
        shininess: {
          type: "number",
          minimum: 0,
          default: 30,
          description: "Shininess factor for Phong material (Three.js only). Ignored for Cesium models."
        },
        specular: {
          type: "string",
          description: "Specular color for Phong material (Three.js only). Ignored for Cesium models."
        },
        side: {
          type: "string",
          enum: ["FrontSide", "BackSide", "DoubleSide"],
          default: "FrontSide",
          description: "Which side of faces to render (Three.js only). Ignored for Cesium models."
        },
        wireframe: {
          type: "boolean",
          default: false,
          description: "Render as wireframe (Three.js only). Ignored for Cesium models."
        },
        flatShading: {
          type: "boolean",
          default: false,
          description: "Use flat shading instead of smooth (Three.js only). Ignored for Cesium models."
        },
        
        // Texture maps (Three.js)
        map: {
          type: "string",
          format: "uri",
          description: "Diffuse texture map URL (Three.js only). Ignored for Cesium models."
        },
        normalMap: {
          type: "string",
          format: "uri",
          description: "Normal map texture URL (Three.js only). Ignored for Cesium models."
        },
        bumpMap: {
          type: "string",
          format: "uri",
          description: "Bump map texture URL (Three.js only). Ignored for Cesium models."
        },
        specularMap: {
          type: "string",
          format: "uri",
          description: "Specular map texture URL (Three.js only). Ignored for Cesium models."
        },
        roughnessMap: {
          type: "string",
          format: "uri",
          description: "Roughness map texture URL (Three.js only). Ignored for Cesium models."
        },
        metalnessMap: {
          type: "string",
          format: "uri",
          description: "Metalness map texture URL (Three.js only). Ignored for Cesium models."
        },
        aoMap: {
          type: "string",
          format: "uri",
          description: "Ambient occlusion map texture URL (Three.js only). Ignored for Cesium models."
        },
        emissiveMap: {
          type: "string",
          format: "uri",
          description: "Emissive map texture URL (Three.js only). Ignored for Cesium models."
        },
        alphaMap: {
          type: "string",
          format: "uri",
          description: "Alpha map texture URL (Three.js only). Ignored for Cesium models."
        },
        displacementMap: {
          type: "string",
          format: "uri",
          description: "Displacement map texture URL (Three.js only). Ignored for Cesium models."
        },
        lightMap: {
          type: "string",
          format: "uri",
          description: "Light map texture URL (Three.js only). Ignored for Cesium models."
        }
      }
    },

    // Unified shadow settings for all 3D models (Cesium and Three.js)
    ModelShadowSettings: {
      type: "object",
      description: "Unified shadow settings for all 3D model types. Supports both Cesium (GLTF/GLB) and Three.js (FBX, DAE, 3DS, etc.) shadow capabilities. The plugin automatically applies the appropriate settings based on the model format.",
      properties: {
        // Common shadow properties (work for both Cesium and Three.js)
        enabled: {
          type: "boolean",
          default: false,
          description: "Enable shadows for this model. Applies to both Cesium and Three.js models."
        },
        cast: {
          type: "boolean",
          default: false,
          description: "Cast shadows (model casts shadows on other objects). Applies to both Cesium and Three.js models. For Cesium, this is controlled via ShadowMode enum."
        },
        receive: {
          type: "boolean",
          default: false,
          description: "Receive shadows (model receives shadows from other objects). Applies to both Cesium and Three.js models. For Cesium, this is controlled via ShadowMode enum."
        },
        
        // Cesium specific properties
        mode: {
          type: "string",
          enum: ["ENABLED", "DISABLED", "CAST_ONLY", "RECEIVE_ONLY"],
          description: "Shadow mode for Cesium models (GLTF/GLB). ENABLED: cast and receive. DISABLED: no shadows. CAST_ONLY: only cast. RECEIVE_ONLY: only receive. Ignored for Three.js models."
        },
        
        // Three.js specific properties
        castShadow: {
          type: "boolean",
          default: false,
          description: "Cast shadows (Three.js only, same as 'cast' for compatibility). Ignored for Cesium models."
        },
        receiveShadow: {
          type: "boolean",
          default: false,
          description: "Receive shadows (Three.js only, same as 'receive' for compatibility). Ignored for Cesium models."
        },
        shadowBias: {
          type: "number",
          default: 0,
          description: "Shadow bias to prevent shadow acne (Three.js only). Ignored for Cesium models."
        },
        shadowNormalBias: {
          type: "number",
          default: 0,
          description: "Shadow normal bias (Three.js only). Ignored for Cesium models."
        },
        shadowRadius: {
          type: "number",
          minimum: 0,
          default: 3,
          description: "Shadow blur radius (Three.js only). Ignored for Cesium models."
        },
        shadowMapSize: {
          type: "number",
          minimum: 256,
          default: 2048,
          description: "Shadow map resolution (Three.js only). Ignored for Cesium models."
        }
      }
    },

    // Unified renderer options for hybrid rendering (Cesium and Three.js)
    RendererOptions: {
      type: "object",
      description: "Unified renderer options for hybrid rendering. Consolidates Three.js specific options that can be applied when using Three.js renderer for models or geometries.",
      properties: {
        // Shadow options
        castShadow: {
          type: "boolean",
          default: false,
          description: "Enable shadow casting (Three.js only). Consolidated from threejsOptions."
        },
        receiveShadow: {
          type: "boolean",
          default: false,
          description: "Enable shadow receiving (Three.js only). Consolidated from threejsOptions."
        },
        
        // Geometry rendering options
        lineWidth: {
          type: "number",
          minimum: 1,
          default: 2,
          description: "Line width for Three.js rendered geometries (in pixels). Consolidated from threejsOptions."
        },
        antialias: {
          type: "boolean",
          default: true,
          description: "Enable antialiasing for Three.js geometries. Consolidated from threejsOptions."
        },
        depthTest: {
          type: "boolean",
          default: true,
          description: "Enable depth testing for Three.js geometries. Consolidated from threejsOptions."
        },
        depthWrite: {
          type: "boolean",
          default: true,
          description: "Enable depth writing for Three.js geometries."
        },
        transparent: {
          type: "boolean",
          default: false,
          description: "Enable transparency for Three.js geometries."
        },
        alphaTest: {
          type: "number",
          minimum: 0,
          maximum: 1,
          description: "Alpha test threshold for Three.js geometries (pixels with alpha below this are discarded)."
        },
        side: {
          type: "string",
          enum: ["FrontSide", "BackSide", "DoubleSide"],
          default: "FrontSide",
          description: "Which side of faces to render for Three.js geometries."
        },
        wireframe: {
          type: "boolean",
          default: false,
          description: "Render Three.js geometries as wireframe."
        },
        flatShading: {
          type: "boolean",
          default: false,
          description: "Use flat shading for Three.js geometries."
        }
      }
    },

    // Base model type settings (shared properties)
    BaseModelTypeSettings: {
      type: "object",
      description: "Base settings for all 3D model types (loader is automatically determined by plugin based on format). All model types share the same unified structure for materials, animations, performance, and shadows.",
      properties: {
        material: {
          $ref: "#/definitions/ModelMaterialSettings",
          description: "Unified material settings for all 3D model types. Supports both Cesium (GLTF/GLB) and Three.js (FBX, DAE, 3DS, etc.) material capabilities. The plugin automatically applies the appropriate settings based on the model format."
        },
        animation: {
          $ref: "#/definitions/ModelAnimationSettings",
          description: "Unified animation settings for all 3D model types. Supports both Cesium (GLTF/GLB) and Three.js (FBX, DAE, 3DS, etc.) animation capabilities. The plugin automatically applies the appropriate settings based on the model format. For backward compatibility, you can also use 'animations' (Three.js) or 'manualAnimation' (Cesium), but 'animation' is the recommended unified approach."
        },
        // Legacy: animations (Three.js) - kept for backward compatibility
        animations: {
          $ref: "#/definitions/ThreeJSAnimationSettings",
          description: "[DEPRECATED] Use 'animation' property instead. Three.js animation settings. Kept for backward compatibility."
        },
        // Legacy: manualAnimation (Cesium) - kept for backward compatibility
        manualAnimation: {
          $ref: "#/definitions/ManualAnimation",
          description: "[DEPRECATED] Use 'animation' property with 'manualControl: true' instead. Manually controlled animation settings for Cesium models (GLTF/GLB). Kept for backward compatibility."
        },
        performance: {
          type: "object",
          description: "Performance optimization settings (applies to all model types)",
          properties: {
            simplify: { type: "boolean", default: false, description: "Simplify geometry" },
            lod: { type: "boolean", default: true, description: "Enable level-of-detail" },
            cullBackfaces: { type: "boolean", default: true, description: "Cull backfaces" },
            maxPixelSize: { type: "number", minimum: 0, description: "Maximum pixel size for rendering" }
          }
        },
        shadows: {
          $ref: "#/definitions/ModelShadowSettings",
          description: "Unified shadow settings for all 3D model types. Supports both Cesium (GLTF/GLB) and Three.js (FBX, DAE, 3DS, etc.) shadow capabilities. The plugin automatically applies the appropriate settings based on the model format."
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
              $ref: "#/definitions/ThreeJSAnimationSettings",
              description: "[DEPRECATED] Use the unified 'animation' property from BaseModelTypeSettings instead. Comprehensive animation settings for FBX models. Kept for backward compatibility."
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
              $ref: "#/definitions/ThreeJSAnimationSettings",
              description: "[DEPRECATED] Use the unified 'animation' property from BaseModelTypeSettings instead. Comprehensive animation settings for this model format. Kept for backward compatibility."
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
              $ref: "#/definitions/ThreeJSAnimationSettings",
              description: "[DEPRECATED] Use the unified 'animation' property from BaseModelTypeSettings instead. Comprehensive animation settings for this model format. Kept for backward compatibility."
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
              $ref: "#/definitions/ThreeJSAnimationSettings",
              description: "[DEPRECATED] Use the unified 'animation' property from BaseModelTypeSettings instead. Comprehensive animation settings for this model format. Kept for backward compatibility."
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
              allOf: [
                { $ref: "#/definitions/ModelAnimationSettings" },
                {
                  type: "object",
                  description: "[DEPRECATED] Use the unified 'animation' property from BaseModelTypeSettings instead. BVH motion capture animation settings. Kept for backward compatibility. The unified 'animation' property already supports all BVH features including frame-based animation with start/end frame support."
                }
              ]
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
              $ref: "#/definitions/ThreeJSAnimationSettings",
              description: "[DEPRECATED] Use the unified 'animation' property from BaseModelTypeSettings instead. Comprehensive animation settings for MD2 models. Kept for backward compatibility."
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
              $ref: "#/definitions/ThreeJSAnimationSettings",
              description: "[DEPRECATED] Use the unified 'animation' property from BaseModelTypeSettings instead. Comprehensive animation settings for this model format. Kept for backward compatibility."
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
              $ref: "#/definitions/ThreeJSAnimationSettings",
              description: "[DEPRECATED] Use the unified 'animation' property from BaseModelTypeSettings instead. Comprehensive animation settings for this model format. Kept for backward compatibility."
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
              $ref: "#/definitions/ThreeJSAnimationSettings",
              description: "[DEPRECATED] Use the unified 'animation' property from BaseModelTypeSettings instead. Comprehensive animation settings for this model format. Kept for backward compatibility."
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
              $ref: "#/definitions/ThreeJSAnimationSettings",
              description: "[DEPRECATED] Use the unified 'animation' property from BaseModelTypeSettings instead. Comprehensive animation settings for this model format. Kept for backward compatibility."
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
    },

    // 3D Tiles configuration
    Tileset3DConfig: {
      type: "object",
      description: "3D Tiles tileset configuration",
      properties: {
        id: { type: "string", description: "Unique identifier for the tileset" },
        url: { type: "string", format: "uri", description: "URL to tileset.json file" },
        options: {
          type: "object",
          description: "3D Tiles loading and rendering options",
          properties: {
            maximumScreenSpaceError: { type: "number", minimum: 0, default: 16, description: "Maximum screen space error" },
            maximumMemoryUsage: { type: "number", minimum: 0, description: "Maximum memory usage in bytes" },
            skipLevelOfDetail: { type: "boolean", default: false, description: "Skip level of detail optimization" },
            show: { type: "boolean", default: true, description: "Show the tileset" },
            shadows: { type: "string", enum: ["ENABLED", "DISABLED", "CAST_ONLY", "RECEIVE_ONLY"], description: "Shadow mode" },
            pointCloudShading: {
              type: "object",
              description: "Point cloud shading options",
              properties: {
                attenuation: { type: "boolean", default: false },
                geometricErrorScale: { type: "number", default: 1.0 },
                maximumAttenuation: { type: "number", default: 1.0 },
                baseResolution: { type: "number", default: 0.0 },
                eyeDomeLighting: { type: "boolean", default: true },
                eyeDomeLightingStrength: { type: "number", default: 1.0 },
                eyeDomeLightingRadius: { type: "number", default: 1.0 }
              }
            },
            imageBasedLightingFactor: {
              type: "object",
              properties: {
                x: { type: "number", default: 1.0 },
                y: { type: "number", default: 1.0 }
              }
            },
            lightColor: { type: "string", description: "Light color (CSS color)" },
            luminanceAtZenith: { type: "number", default: 0.2 },
            specularEnvironmentMaps: { type: "string", format: "uri", description: "URL to specular environment map (KTX2)" }
          }
        }
      },
      required: ["url"]
    },

    // Data source configuration
    DataSourceConfig: {
      type: "object",
      description: "Data source configuration (CZML, GeoJSON, KML, TopoJSON, etc.)",
      properties: {
        id: { type: "string", description: "Unique identifier for the data source" },
        type: {
          type: "string",
          enum: ["czml", "geojson", "kml", "topojson", "custom"],
          description: "Data source type"
        },
        url: { type: "string", format: "uri", description: "URL to data source file" },
        data: {
          description: "Inline data (alternative to URL); accepts objects (GeoJSON/KML), arrays (CZML), or raw text",
          oneOf: [
            { type: "object" },
            { type: "array" },
            { type: "string" }
          ]
        },
        name: { type: "string", description: "Display name" },
        show: { type: "boolean", default: true, description: "Show entities from this data source" },
        options: {
          type: "object",
          description: "Data source specific options",
          oneOf: [
            {
              title: "CZML Options",
              description: "CZML-specific configuration options",
              properties: {
                configureClock: {
                  type: "boolean",
                  default: true,
                  description: "Whether to automatically configure the viewer's clock based on CZML clock settings"
                },
                startClock: {
                  type: "boolean",
                  default: false,
                  description: "Whether to start the clock automatically when CZML is loaded"
                },
                clockMultiplier: {
                  type: "number",
                  default: 1.0,
                  description: "Clock multiplier (speed of time animation)"
                },
                loop: {
                  type: "boolean",
                  default: false,
                  description: "Whether to loop the animation"
                },
                clockRange: {
                  type: "object",
                  description: "Custom clock range (start and stop times)",
                  properties: {
                    start: {
                      oneOf: [
                        { type: "string", format: "date-time" },
                        { type: "string", format: "date" }
                      ],
                      description: "Start time (ISO 8601 format)"
                    },
                    stop: {
                      oneOf: [
                        { type: "string", format: "date-time" },
                        { type: "string", format: "date" }
                      ],
                      description: "Stop time (ISO 8601 format)"
                    },
                    current: {
                      oneOf: [
                        { type: "string", format: "date-time" },
                        { type: "string", format: "date" }
                      ],
                      description: "Current time (ISO 8601 format)"
                    }
                  }
                }
              }
            },
            {
              title: "Generic Options",
              description: "Generic data source options",
              type: "object"
            }
          ]
        }
      },
      required: ["type"]
    },

    // Post-processing configuration
    PostProcessingConfig: {
      type: "object",
      description: "Post-processing effect configuration",
      properties: {
        type: {
          type: "string",
          enum: ["bloom", "ambientOcclusion", "silhouette", "edgeDetection", "motionBlur", "depthOfField", "fxaa", "taa", "smaa", "chromaticAberration", "vignette", "colorCorrection", "lensFlare", "godRays"],
          description: "Post-processing effect type"
        },
        enabled: { type: "boolean", default: true, description: "Enable the effect" },
        options: { type: "object", description: "Effect-specific options" }
      },
      required: ["type"]
    },

    // Lighting configuration
    LightingConfig: {
      type: "object",
      description: "Lighting configuration including directional lighting and Image-Based Lighting (IBL)",
      properties: {
        enabled: { type: "boolean", default: true, description: "Enable lighting" },
        lightDirection: {
          type: "object",
          description: "Light direction vector",
          properties: {
            x: { type: "number" },
            y: { type: "number" },
            z: { type: "number" }
          }
        },
        intensity: { type: "number", minimum: 0, default: 1.0, description: "Light intensity" },
        color: { type: "string", description: "Light color (CSS color)" },
        imageBasedLighting: {
          type: "object",
          description: "Image-Based Lighting (IBL) configuration",
          properties: {
            imageBasedLightingFactor: {
              type: "object",
              properties: {
                x: { type: "number", default: 1.0, description: "Diffuse factor (0-1)" },
                y: { type: "number", default: 1.0, description: "Specular factor (0-1)" }
              }
            },
            luminanceAtZenith: { type: "number", default: 0.2, description: "Sun's luminance at zenith in cd/m^2" },
            sphericalHarmonicCoefficients: {
              type: "array",
              description: "Spherical harmonic coefficients for diffuse lighting (9 coefficients)",
              items: {
                type: "object",
                properties: {
                  x: { type: "number" },
                  y: { type: "number" },
                  z: { type: "number" }
                }
              },
              minItems: 0,
              maxItems: 9
            },
            specularEnvironmentMaps: { type: "string", format: "uri", description: "URL to specular environment map (KTX2)" }
          }
        }
      }
    },

    // Fog configuration
    FogConfig: {
      type: "object",
      description: "Fog effect configuration",
      properties: {
        enabled: { type: "boolean", default: false, description: "Enable fog" },
        density: { type: "number", minimum: 0, default: 0.0002, description: "Fog density" },
        screenSpaceErrorFactor: { type: "number", minimum: 0, default: 2.0, description: "Screen space error factor" }
      }
    },

    // Atmosphere configuration
    AtmosphereConfig: {
      type: "object",
      description: "Atmosphere rendering configuration",
      properties: {
        showGroundAtmosphere: { type: "boolean", default: true, description: "Show ground atmosphere" },
        brightnessShift: { type: "number", default: 0.0, description: "Brightness shift (-1 to 1)" },
        hueShift: { type: "number", default: 0.0, description: "Hue shift (-1 to 1)" },
        saturationShift: { type: "number", default: 0.0, description: "Saturation shift (-1 to 1)" },
        dynamicAtmosphereLighting: { type: "boolean", default: true, description: "Dynamic atmosphere lighting" },
        dynamicAtmosphereLightingFromSun: { type: "boolean", default: false, description: "Use sun for dynamic lighting" },
        fogDensity: { type: "number", minimum: 0, default: 0.0002, description: "Fog density" },
        fogEnabled: { type: "boolean", default: false, description: "Enable fog" }
      }
    },

    // I3S configuration
    I3SConfig: {
      type: "object",
      description: "I3S (Indexed 3D Scene Layers) provider configuration",
      properties: {
        id: { type: "string", description: "Unique identifier" },
        url: { type: "string", format: "uri", description: "URL to I3S service" },
        options: {
          type: "object",
          properties: {
            token: { type: "string", description: "Access token" },
            show: { type: "boolean", default: true },
            name: { type: "string" }
          }
        },
        transform: {
          type: "object",
          description: "Transform configuration",
          properties: {
            position: { $ref: "#/definitions/Coordinate" },
            heading: { type: "number" },
            pitch: { type: "number" },
            roll: { type: "number" }
          }
        }
      },
      required: ["url"]
    },

    // Particle system configuration
    ParticleSystemConfig: {
      type: "object",
      description: "Particle system configuration",
      properties: {
        id: { type: "string", description: "Unique identifier" },
        type: {
          type: "string",
          enum: ["fireworks", "tails", "weather", "custom"],
          description: "Particle system type"
        },
        position: { $ref: "#/definitions/Coordinate", description: "Particle system position" },
        options: {
          type: "object",
          description: "Particle system options",
          properties: {
            image: { type: "string", format: "uri", description: "Particle texture image URL" },
            imageSize: {
              type: "object",
              properties: {
                x: { type: "number" },
                y: { type: "number" }
              }
            },
            minimumParticleLife: { type: "number", minimum: 0 },
            maximumParticleLife: { type: "number", minimum: 0 },
            minimumSpeed: { type: "number", minimum: 0 },
            maximumSpeed: { type: "number", minimum: 0 },
            emissionRate: { type: "number", minimum: 0 },
            lifetime: { type: "number", minimum: 0 },
            gravity: { type: "number" },
            startScale: { type: "number", minimum: 0 },
            endScale: { type: "number", minimum: 0 },
            minimumWidth: { type: "number", minimum: 0 },
            maximumWidth: { type: "number", minimum: 0 },
            minimumHeight: { type: "number", minimum: 0 },
            maximumHeight: { type: "number", minimum: 0 },
            color: { type: "string", description: "Particle color (CSS color)" },
            startColor: { type: "string", description: "Start color (CSS color)" },
            endColor: { type: "string", description: "End color (CSS color)" }
          }
        }
      },
      required: ["type", "position"]
    },

    // Inspector configuration
    InspectorConfig: {
      type: "object",
      description: "Cesium Inspector configuration for debugging",
      properties: {
        enabled: { type: "boolean", default: false, description: "Enable inspector" },
        showFrustums: { type: "boolean", default: false, description: "Show camera frustums" },
        showFrustumPlanes: { type: "boolean", default: false, description: "Show frustum planes" },
        performanceDisplay: { type: "boolean", default: false, description: "Show performance statistics" },
        showBoundingSpheres: { type: "boolean", default: false, description: "Show bounding spheres" },
        showReferenceFrames: { type: "boolean", default: false, description: "Show reference frames" },
        showOnlySelected: { type: "boolean", default: false, description: "Show only selected entities" },
        showTerrainBoundingVolumes: { type: "boolean", default: false, description: "Show terrain bounding volumes" },
        terrainWireframe: { type: "boolean", default: false, description: "Show terrain wireframe" },
        suspendLODUpdate: { type: "boolean", default: false, description: "Suspend level-of-detail updates" },
        showTileCoordinates: { type: "boolean", default: false, description: "Show tile coordinates" }
      }
    },

    // HTML overlay configuration
    HTMLOverlayConfig: {
      type: "object",
      description: "HTML overlay configuration",
      properties: {
        id: { type: "string", description: "Unique identifier" },
        position: { $ref: "#/definitions/Coordinate", description: "Overlay position" },
        html: { type: "string", description: "HTML content" },
        options: {
          type: "object",
          properties: {
            className: { type: "string", description: "CSS class name" },
            style: { type: "object", description: "Inline CSS styles" },
            pixelOffset: {
              type: "object",
              properties: {
                x: { type: "number" },
                y: { type: "number" }
              }
            },
            verticalOrigin: { type: "string", enum: ["top", "center", "bottom"] },
            horizontalOrigin: { type: "string", enum: ["left", "center", "right"] },
            scale: { type: "number", minimum: 0, default: 1.0 },
            show: { type: "boolean", default: true },
            disableDepthTestDistance: { type: "number", minimum: 0 },
            distanceDisplayCondition: {
              type: "object",
              properties: {
                near: { type: "number", minimum: 0 },
                far: { type: "number", minimum: 0 }
              }
            }
          }
        }
      },
      required: ["position", "html"]
    },

    // Entity clamping configuration
    EntityClampingConfig: {
      type: "object",
      description: "Entity clamping configuration",
      properties: {
        type: {
          type: "string",
          enum: ["terrain", "3dtiles", "both", "none"],
          description: "Clamping type"
        },
        offset: { type: "number", default: 0, description: "Height offset in meters" }
      },
      required: ["type"]
    },

    // Clipping plane configuration
    ClippingPlaneConfig: {
      type: "object",
      description: "Clipping plane configuration",
      properties: {
        position: { $ref: "#/definitions/Coordinate", description: "Plane position" },
        normal: {
          type: "object",
          description: "Plane normal vector",
          properties: {
            x: { type: "number" },
            y: { type: "number" },
            z: { type: "number" }
          },
          required: ["x", "y", "z"]
        },
        distance: { type: "number", default: 0.0, description: "Distance from origin" }
      },
      required: ["position", "normal"]
    },

    // Scene transition configuration
    SceneTransitionConfig: {
      type: "object",
      description: "Scene transition configuration",
      properties: {
        mode: {
          type: "string",
          enum: ["SCENE2D", "SCENE3D", "COLUMBUS_VIEW"],
          description: "Target scene mode"
        },
        duration: { type: "number", minimum: 0, default: 2.0, description: "Transition duration in seconds" }
      },
      required: ["mode"]
    },

    // Viewport configuration
    ViewportConfig: {
      type: "object",
      description: "Multi-viewport configuration",
      properties: {
        id: { type: "string", description: "Unique identifier" },
        position: {
          type: "object",
          description: "Viewport position and size",
          properties: {
            x: { type: "number", minimum: 0, description: "X position in pixels" },
            y: { type: "number", minimum: 0, description: "Y position in pixels" },
            width: { type: "number", minimum: 0, description: "Width in pixels" },
            height: { type: "number", minimum: 0, description: "Height in pixels" }
          },
          required: ["x", "y", "width", "height"]
        },
        camera: {
          type: "object",
          properties: {
            position: { $ref: "#/definitions/Coordinate" },
            heading: { type: "number" },
            pitch: { type: "number" },
            roll: { type: "number" }
          }
        },
        show: { type: "boolean", default: true }
      },
      required: ["id", "position"]
    },

    // Custom primitive configuration
    CustomPrimitiveConfig: {
      type: "object",
      description: "Custom primitive configuration",
      properties: {
        id: { type: "string", description: "Unique identifier" },
        geometry: { type: "object", description: "Geometry definition (complex object)" },
        appearance: { type: "object", description: "Appearance definition (complex object)" },
        modelMatrix: { type: "array", items: { type: "number" }, minItems: 16, maxItems: 16, description: "4x4 transformation matrix" },
        attributes: { type: "object", description: "Geometry attributes" },
        indices: { type: "array", items: { type: "number" }, description: "Index array" },
        primitiveType: { type: "string", enum: ["POINTS", "LINES", "LINE_LOOP", "LINE_STRIP", "TRIANGLES", "TRIANGLE_STRIP", "TRIANGLE_FAN"], description: "Primitive type" },
        boundingSphere: {
          type: "object",
          properties: {
            center: {
              type: "object",
              properties: {
                x: { type: "number" },
                y: { type: "number" },
                z: { type: "number" }
              }
            },
            radius: { type: "number", minimum: 0 }
          }
        }
      }
    },

    // Clustering configuration
    ClusteringConfig: {
      type: "object",
      description: "Entity clustering configuration",
      properties: {
        enabled: { type: "boolean", default: false, description: "Enable clustering" },
        pixelRange: { type: "number", minimum: 0, default: 15, description: "Pixel range for clustering" },
        minimumClusterSize: { type: "number", minimum: 0, default: 2, description: "Minimum cluster size" },
        clusterBillboards: { type: "boolean", default: true, description: "Cluster billboards" },
        clusterLabels: { type: "boolean", default: true, description: "Cluster labels" },
        clusterPoints: { type: "boolean", default: true, description: "Cluster points" }
      }
    },

    // Imagery adjustment configuration
    ImageryAdjustmentConfig: {
      type: "object",
      description: "Imagery layer adjustment configuration",
      properties: {
        brightness: { type: "number", default: 0.0, description: "Brightness adjustment (-1 to 1)" },
        contrast: { type: "number", minimum: 0, default: 1.0, description: "Contrast multiplier" },
        hue: { type: "number", default: 0.0, description: "Hue shift in radians" },
        saturation: { type: "number", minimum: 0, default: 1.0, description: "Saturation multiplier" },
        gamma: { type: "number", minimum: 0, default: 1.0, description: "Gamma correction" }
      }
    },

    // Coordinate axes configuration
    CoordinateAxesConfig: {
      type: "object",
      description: "Coordinate axes display configuration",
      properties: {
        enabled: { type: "boolean", default: true, description: "Show coordinate axes" },
        origin: { $ref: "#/definitions/Coordinate", description: "Origin position of the coordinate system" },
        axisLength: { type: "number", minimum: 0, default: 500, description: "Length of each axis in meters" },
        lineWidth: { type: "number", minimum: 1, default: 3, description: "Width of axis lines in pixels" },
        showLabels: { type: "boolean", default: true, description: "Show axis labels (X, Y, Z)" },
        labelFontSize: { type: "number", minimum: 1, default: 16, description: "Font size for labels in pixels" }
      }
    },

    // Unified Animation System - Works for Camera, Models, and Geometries
    UnifiedAnimationConfig: {
      type: "object",
      description: "Unified animation configuration for camera, Cesium models, Three.js models, and geometries. Automatically applies appropriate settings based on target type and renderer.",
      properties: {
        // Animation identification
        id: {
          type: "string",
          description: "Unique identifier for this animation (required for event-driven animations and sequences)"
        },
        name: {
          type: "string",
          description: "Display name for the animation (optional, for debugging/logging)"
        },
        
        // Animation type
        type: {
          type: "string",
          enum: [
            "builtin",      // Built-in animations from model files
            "procedural",   // Procedural animations (spiral, orbital, etc.)
            "keyframe",     // Keyframe animations
            "camera",       // Camera animations
            "transform",    // Transform animations (position, rotation, scale)
            "path",         // Path animations
            "sampled",      // Sampled animations (time-varying properties)
            "sequence"      // Animation sequence
          ],
          description: "Animation type. The plugin automatically determines the appropriate implementation based on target (camera, model, or geometry) and renderer (Cesium or Three.js)."
        },
        
        // Target specification
        target: {
          type: "string",
          enum: ["camera", "entity", "geometry", "model"],
          default: "entity",
          description: "What to animate: 'camera' for camera movements, 'entity' for 3D models, 'geometry' for geometric shapes (points, polylines, polygons), 'model' is alias for 'entity'"
        },
        targetId: {
          type: "string",
          description: "ID of the specific entity/model/geometry to animate. If not specified, applies to the entity containing this animation config."
        },
        
        // Auto-start configuration
        autoStart: {
          type: "boolean",
          default: false,
          description: "Automatically start animation when plugin is initialized. When false, animation must be triggered manually via events."
        },
        delay: {
          type: "number",
          minimum: 0,
          default: 0,
          description: "Delay in seconds before starting animation (only applies when autoStart is true)"
        },
        
        // Event triggers
        triggers: {
          type: "array",
          description: "Events that trigger this animation",
          items: {
            type: "object",
            properties: {
              event: {
                type: "string",
                description: "Event name from any plugin. Examples: 'button:click:my-button', 'chart:point:click', 'table:row:select', 'data:updated', 'gis:entity:click', 'custom-plugin:event:name', etc. The animation system listens to all dashboard-scope events, so any plugin can trigger animations."
              },
              action: {
                type: "string",
                enum: ["start", "stop", "pause", "resume", "toggle", "restart"],
                default: "start",
                description: "Action to perform when event is triggered"
              },
              condition: {
                type: "object",
                description: "Optional condition that must be met for trigger to fire",
                properties: {
                  property: { type: "string", description: "Property to check" },
                  operator: { 
                    type: "string",
                    enum: ["equals", "notEquals", "greaterThan", "lessThan", "contains"],
                    description: "Comparison operator"
                  },
                  value: { description: "Value to compare against" }
                },
                required: ["property", "operator", "value"]
              }
            },
            required: ["event", "action"]
          }
        },
        
        // Built-in animation config (for model file animations)
        builtin: {
          type: "object",
          description: "Configuration for built-in animations from model files (GLTF, FBX, etc.)",
          properties: {
            animationName: {
              type: "string",
              description: "Name of animation clip from model file (if not specified, uses first animation)"
            },
            clipIndex: {
              type: "number",
              minimum: 0,
              description: "Index of animation clip (0-based, only for Three.js when loadAll is true)"
            },
            loop: {
              oneOf: [
                { type: "boolean" },
                { type: "string", enum: ["NONE", "REPEAT", "MIRRORED_REPEAT"] }
              ],
              default: true,
              description: "Loop mode. Boolean for Three.js, string enum for Cesium."
            },
            speed: {
              type: "number",
              minimum: 0,
              default: 1.0,
              description: "Playback speed multiplier"
            },
            reverse: {
              type: "boolean",
              default: false,
              description: "Play animation in reverse"
            },
            manualControl: {
              type: "boolean",
              default: false,
              description: "Enable manual control (Cesium only)"
            }
          }
        },
        
        // Procedural animation config
        procedural: {
          type: "object",
          description: "Procedural animation configuration (spiral, orbital, bounce, etc.)",
          properties: {
            type: {
              type: "string",
              enum: [
                "spiral",      // Spiral movement
                "orbital",     // Circular/orbital movement
                "figure8",     // Figure-8 pattern
                "bounce",      // Bouncing motion
                "pulse",       // Pulsing scale
                "wave",        // Wave motion
                "rotation",    // Continuous rotation
                "oscillation"  // Back-and-forth motion
              ],
              description: "Procedural animation type"
            },
            axis: {
              type: "string",
              enum: ["x", "y", "z", "all"],
              default: "y",
              description: "Axis for rotation/oscillation animations"
            },
            speed: {
              type: "number",
              default: 1.0,
              description: "Animation speed multiplier"
            },
            amplitude: {
              type: "number",
              default: 1.0,
              description: "Amplitude of motion (distance in meters, angle in radians, or scale factor)"
            },
            frequency: {
              type: "number",
              default: 1.0,
              description: "Frequency of oscillation (cycles per second)"
            },
            // Spiral-specific
            radius: {
              type: "number",
              minimum: 0,
              description: "Radius for spiral/orbital animations (in meters)"
            },
            height: {
              type: "number",
              description: "Height change for spiral animations (in meters)"
            },
            turns: {
              type: "number",
              default: 1.0,
              description: "Number of turns for spiral animations"
            },
            // Orbital-specific
            center: {
              $ref: "#/definitions/Coordinate",
              description: "Center point for orbital animations (if not specified, uses entity position)"
            },
            startAngle: {
              type: "number",
              default: 0,
              description: "Starting angle in degrees for orbital animations"
            },
            endAngle: {
              type: "number",
              default: 360,
              description: "Ending angle in degrees for orbital animations"
            },
            // Bounce-specific
            gravity: {
              type: "number",
              default: -9.81,
              description: "Gravity for bounce animations (m/s²)"
            },
            bounceHeight: {
              type: "number",
              minimum: 0,
              description: "Maximum bounce height in meters"
            }
          },
          required: ["type"]
        },
        
        // Keyframe animation config
        keyframes: {
          type: "object",
          description: "Keyframe animation configuration (custom keyframes for any property)",
          properties: {
            property: {
              type: "string",
              enum: [
                "position", "rotation", "scale",
                "position.x", "position.y", "position.z",
                "rotation.x", "rotation.y", "rotation.z",
                "scale.x", "scale.y", "scale.z",
                "material.color", "material.opacity",
                "heading", "pitch", "roll",
                "longitude", "latitude", "height"
              ],
              description: "Property to animate (for single property animations)"
            },
            tracks: {
              type: "array",
              description: "Keyframe tracks (supports multiple properties)",
              items: {
                type: "object",
                properties: {
                  property: { 
                    type: "string",
                    description: "Property path (e.g., 'position.x', 'rotation.y', 'material.opacity')"
                  },
                  times: {
                    type: "array",
                    items: { type: "number" },
                    minItems: 2,
                    description: "Keyframe times in seconds"
                  },
                  values: {
                    type: "array",
                    description: "Keyframe values (format depends on property type: number for scalars, array of 3 numbers for Vector3, array of 4 numbers for Quaternion)"
                  },
                  interpolation: {
                    type: "string",
                    enum: ["linear", "hermite", "lagrange", "smooth", "step"],
                    default: "linear",
                    description: "Interpolation method"
                  }
                },
                required: ["property", "times", "values"]
              },
              minItems: 1
            },
            duration: {
              type: "number",
              minimum: 0,
              description: "Animation duration in seconds (auto-calculated from times if not specified)"
            }
          }
        },
        
        // Camera animation config
        camera: {
          type: "object",
          description: "Camera animation configuration",
          properties: {
            type: {
              type: "string",
              enum: ["waypoints", "bezier", "circular", "lookAt"],
              description: "Camera animation type"
            },
            // Waypoints
            waypoints: {
              type: "array",
              minItems: 1,
              items: {
                type: "object",
                properties: {
                  position: { $ref: "#/definitions/Coordinate" },
                  heading: { type: "number", minimum: 0, maximum: 360 },
                  pitch: { type: "number", minimum: -90, maximum: 90 },
                  roll: { type: "number" },
                  duration: { type: "number", minimum: 0 },
                  easing: {
                    type: "string",
                    enum: ["LINEAR", "QUADRATIC_IN", "QUADRATIC_OUT", "QUADRATIC_IN_OUT",
                           "CUBIC_IN", "CUBIC_OUT", "CUBIC_IN_OUT"]
                  }
                },
                required: ["position"]
              }
            },
            // Bezier curve
            bezier: {
              type: "object",
              properties: {
                start: {
                  type: "object",
                  properties: {
                    position: { $ref: "#/definitions/Coordinate" },
                    heading: { type: "number" },
                    pitch: { type: "number" }
                  },
                  required: ["position"]
                },
                end: {
                  type: "object",
                  properties: {
                    position: { $ref: "#/definitions/Coordinate" },
                    heading: { type: "number" },
                    pitch: { type: "number" }
                  },
                  required: ["position"]
                },
                controlPoints: {
                  type: "array",
                  items: { $ref: "#/definitions/Coordinate" }
                },
                segments: { type: "number", minimum: 10, default: 100 },
                duration: { type: "number", minimum: 0, default: 3.0 }
              },
              required: ["start", "end"]
            },
            // Circular path
            circular: {
              type: "object",
              properties: {
                center: { $ref: "#/definitions/Coordinate" },
                radius: { type: "number", minimum: 0 },
                segments: { type: "number", minimum: 8, default: 32 },
                duration: { type: "number", minimum: 0, default: 10.0 },
                startAngle: { type: "number", default: 0 },
                endAngle: { type: "number", default: 360 }
              },
              required: ["center", "radius"]
            },
            // Look at target
            lookAt: {
              type: "object",
              properties: {
                target: { $ref: "#/definitions/Coordinate" },
                heading: { type: "number" },
                pitch: { type: "number" },
                range: { type: "number", minimum: 0 },
                duration: { type: "number", minimum: 0 }
              },
              required: ["target"]
            }
          },
          required: ["type"]
        },
        
        // Transform animation config
        transform: {
          type: "object",
          description: "Transform animation (position, rotation, scale changes)",
          properties: {
            from: {
              type: "object",
              properties: {
                position: { $ref: "#/definitions/Coordinate" },
                rotation: {
                  type: "object",
                  properties: {
                    x: { type: "number" },
                    y: { type: "number" },
                    z: { type: "number" }
                  }
                },
                scale: {
                  oneOf: [
                    { type: "number" },
                    {
                      type: "object",
                      properties: {
                        x: { type: "number" },
                        y: { type: "number" },
                        z: { type: "number" }
                      }
                    }
                  ]
                }
              }
            },
            to: {
              type: "object",
              properties: {
                position: { $ref: "#/definitions/Coordinate" },
                rotation: {
                  type: "object",
                  properties: {
                    x: { type: "number" },
                    y: { type: "number" },
                    z: { type: "number" }
                  }
                },
                scale: {
                  oneOf: [
                    { type: "number" },
                    {
                      type: "object",
                      properties: {
                        x: { type: "number" },
                        y: { type: "number" },
                        z: { type: "number" }
                      }
                    }
                  ]
                }
              }
            },
            duration: {
              type: "number",
              minimum: 0,
              default: 1.0
            },
            easing: {
              type: "string",
              enum: ["linear", "easeIn", "easeOut", "easeInOut", "bounce", "elastic"],
              default: "easeInOut"
            }
          },
          required: ["to"]
        },
        
        // Path animation config (reuses existing definition)
        path: {
          $ref: "#/definitions/PathAnimation",
          description: "Path animation configuration (for entities moving along paths)"
        },
        
        // Sampled animation config (time-varying properties)
        sampled: {
          type: "object",
          description: "Time-varying sampled property animation",
          properties: {
            property: {
              type: "string",
              enum: ["position", "rotation", "scale", "material.color", "material.opacity"]
            },
            samples: {
              type: "array",
              minItems: 2,
              items: {
                type: "object",
                properties: {
                  time: {
                    type: "string",
                    format: "date-time",
                    description: "ISO 8601 time string"
                  },
                  value: { description: "Value at this time (format depends on property type)" },
                  // For position samples
                  longitude: { type: "number" },
                  latitude: { type: "number" },
                  height: { type: "number" }
                },
                required: ["time"]
              }
            },
            interpolationAlgorithm: {
              type: "string",
              enum: ["LINEAR", "HERMITE", "LAGRANGE"],
              default: "LINEAR"
            }
          },
          required: ["property", "samples"]
        },
        
        // Common animation properties
        loop: {
          oneOf: [
            { type: "boolean" },
            { type: "string", enum: ["NONE", "REPEAT", "MIRRORED_REPEAT"] }
          ],
          default: false,
          description: "Loop mode. Boolean for Three.js, string enum for Cesium."
        },
        speed: {
          type: "number",
          minimum: 0,
          default: 1.0,
          description: "Playback speed multiplier (applies to all animation types)"
        },
        duration: {
          type: "number",
          minimum: 0,
          description: "Animation duration in seconds (for finite animations, overrides type-specific durations)"
        },
        
        // Animation sequence
        sequence: {
          type: "array",
          minItems: 1,
          description: "Sequence of animations to play in order",
          items: {
            type: "object",
            properties: {
              animationId: {
                type: "string",
                description: "Reference to another animation by ID (must be defined elsewhere)"
              },
              animation: {
                $ref: "#/definitions/UnifiedAnimationConfig",
                description: "Inline animation definition"
              },
              waitFor: {
                type: "string",
                enum: ["complete", "duration", "event"],
                default: "complete",
                description: "When to start next animation: 'complete' = after this finishes, 'duration' = after specified time, 'event' = after event"
              },
              waitDuration: {
                type: "number",
                minimum: 0,
                description: "Wait duration in seconds (only used when waitFor is 'duration')"
              },
              waitEvent: {
                type: "string",
                description: "Event to wait for (only used when waitFor is 'event')"
              }
            }
          }
        }
      },
      required: ["type"]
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
