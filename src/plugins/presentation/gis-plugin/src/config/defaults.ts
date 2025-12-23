/**
 * Default GIS Plugin configuration values
 * 
 * These defaults are used as the base layer when no theme or dashboard-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme (theme.commonStyles.gis)
 * 3. Default values (lowest priority, this file)
 */

 import { createDefaultsGetter } from '@/utils/config-defaults';

/**
 * Default Cesium Ion access token
 */
export const DEFAULT_ACCESS_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJmYzcxMDM4Ni1lNGE3LTQ0MjEtOTI1ZC0zODFiYmY0OWQzNjAiLCJpZCI6MTI0OTQsInNjb3BlcyI6WyJhc3IiLCJnYyJdLCJpYXQiOjE1NjExMTA3Nzh9.S7j-y1rwwTxV9kmwdQSQCYRtppV29gj4Pchqp6MCo5A";

/**
 * Default GIS Plugin configuration
 * 
 * This provides base configuration values for all GIS plugin properties and styles.
 * These defaults are merged with theme styles and dashboard JSON configuration.
 */
export const DEFAULT_GIS_CONFIG = {
  // Cesium Ion access token
  accessToken: DEFAULT_ACCESS_TOKEN,
  
  // Initial camera view configuration
  initialView: {
    longitude: 108.94234, // Xi'an Bell Tower
    latitude: 34.26101,
    height: 1500,
    coordinateSystem: "WGS84" as const,
    heading: 45,
    pitch: -30,
    range: 1000
  },
  
  // Coordinate system configuration
  coordinateSystem: "WGS84" as const, // Default is WGS84 (no transformation needed)
  
  // Model loader configuration
  modelLoader: {
    useHybrid: true,
    preferCesium: true,
    threejsOptions: {
      castShadow: false,
      receiveShadow: false
    }
  },
  
  // Geometry renderer configuration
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
  
  // Terrain configuration
  terrain: {
    provider: "ellipsoid" as const
  },
  
  // Imagery configuration
  imagery: {
    provider: "openstreetmap" as const
  },
  
  // Controls configuration
  controls: {
    geocoder: false,
    homeButton: true,
    sceneModePicker: true,
    baseLayerPicker: true,
    navigationHelpButton: false,
    animation: false,
    timeline: false,
    fullscreenButton: false,
    vrButton: false,
    infoBox: true,
    selectionIndicator: true
  },
  
  // Widgets configuration
  widgets: {
    geocoder: false,
    homeButton: true,
    sceneModePicker: true,
    baseLayerPicker: true,
    navigationHelpButton: false,
    animation: false,
    timeline: false,
    fullscreenButton: false,
    vrButton: false,
    infoBox: true,
    selectionIndicator: true
  },
  
  // Animation configuration
  animation: false,
  shouldAnimate: true,
  timeline: false,
  
  // Base layer
  baseLayer: "openstreetmap" as const,
  
  // Entities array (empty by default)
  entities: [],
  
  // Data sources array (empty by default)
  dataSources: [],
  
  // 3D Tiles tilesets array (empty by default)
  tilesets: [],
  
  // Post-processing effects array (empty by default)
  postProcessing: [],
  
  // Lighting configuration
  lighting: {
    enabled: true,
    directionalLight: {
      enabled: true,
      direction: { x: 1, y: 1, z: 1 },
      color: { r: 1, g: 1, b: 1 },
      intensity: 1.0
    },
    ambientLight: {
      enabled: true,
      color: { r: 0.5, g: 0.5, b: 0.5 },
      intensity: 0.5
    },
    imageBasedLighting: {
      enabled: false,
      environmentMap: undefined,
      intensity: 1.0
    }
  },
  
  // Fog configuration
  fog: {
    enabled: false,
    density: 0.0002,
    screenSpaceErrorFactor: 2.0
  },
  
  // Atmosphere configuration
  atmosphere: {
    enabled: true,
    showGroundAtmosphere: true,
    brightnessShift: 0.0,
    hueShift: 0.0,
    saturationShift: 0.0
  },
  
  // Shadows configuration
  shadows: {
    enabled: false,
    softShadows: false,
    normalOffset: true,
    size: 2048,
    darkness: 0.3
  },
  
  // Supported model formats
  supportedFormats: [
    "gltf", "glb", "obj", "stl", "fbx", "dae", "ply", "3ds", 
    "awd", "bvh", "gcode", "md2", "pmd", "pmx", "pdb", "prwm", 
    "sea", "wrl", "x3d", "ifc"
  ]
};

 const _getDefaultGisConfig = createDefaultsGetter(DEFAULT_GIS_CONFIG);

 export function getDefaultGisConfig(overrides?: Partial<typeof DEFAULT_GIS_CONFIG>) {
   return _getDefaultGisConfig(overrides);
 }

 // Backward-compatible alias
 export const gisDefaults = DEFAULT_GIS_CONFIG;

