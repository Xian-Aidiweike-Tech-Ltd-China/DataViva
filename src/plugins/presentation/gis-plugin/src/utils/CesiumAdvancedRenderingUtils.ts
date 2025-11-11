import * as Cesium from 'cesium';

/**
 * Advanced rendering utility functions for Cesium
 * Supports clipping planes, classification, shadows, fog, atmosphere, lighting
 */

export interface ClippingPlaneConfig {
  position: { longitude: number; latitude: number; height: number };
  normal: { x: number; y: number; z: number };
  distance?: number;
}

export interface LightingConfig {
  enabled?: boolean;
  lightDirection?: Cesium.Cartesian3;
  intensity?: number;
  color?: Cesium.Color;
}

export interface FogConfig {
  enabled?: boolean;
  density?: number;
  screenSpaceErrorFactor?: number;
}

export interface AtmosphereConfig {
  showGroundAtmosphere?: boolean;
  brightnessShift?: number;
  hueShift?: number;
  saturationShift?: number;
  dynamicAtmosphereLighting?: boolean;
  dynamicAtmosphereLightingFromSun?: boolean;
  fogDensity?: number;
  fogEnabled?: boolean;
}

/**
 * Advanced rendering utility class
 */
export class CesiumAdvancedRenderingUtils {
  /**
   * Create clipping planes
   */
  static createClippingPlanes(planes: ClippingPlaneConfig[]): Cesium.ClippingPlaneCollection {
    const cesiumPlanes = planes.map((config) => {
      const position = Cesium.Cartesian3.fromDegrees(
        config.position.longitude,
        config.position.latitude,
        config.position.height || 0
      );
      const normal = new Cesium.Cartesian3(config.normal.x, config.normal.y, config.normal.z);
      const distance = config.distance || 0.0;

      return new Cesium.ClippingPlane(normal, distance);
    });

    return new Cesium.ClippingPlaneCollection({
      planes: cesiumPlanes,
      enabled: true,
      unionClippingRegions: false,
      edgeColor: Cesium.Color.WHITE,
      edgeWidth: 1.0,
    });
  }

  /**
   * Enable/disable classification (rendering on terrain/3D Tiles)
   */
  static setClassificationType(
    scene: Cesium.Scene,
    type: 'terrain' | '3dtiles' | 'both' | 'none'
  ): void {
    switch (type) {
      case 'terrain':
        scene.globe.enableLighting = false;
        scene.globe.dynamicAtmosphereLighting = false;
        scene.globe.dynamicAtmosphereLightingFromSun = false;
        break;

      case '3dtiles':
        // 3D Tiles classification is handled per-tileset
        break;

      case 'both':
        scene.globe.enableLighting = true;
        scene.globe.dynamicAtmosphereLighting = true;
        scene.globe.dynamicAtmosphereLightingFromSun = true;
        break;

      case 'none':
        scene.globe.enableLighting = false;
        scene.globe.dynamicAtmosphereLighting = false;
        scene.globe.dynamicAtmosphereLightingFromSun = false;
        break;
    }
  }

  /**
   * Enable shadows
   */
  static enableShadows(scene: Cesium.Scene, enabled: boolean = true): void {
    scene.shadowMap = enabled ? new Cesium.ShadowMap({
      light: scene.light,
      enabled: true,
      softShadows: true,
      darkness: 0.3,
    }) : undefined;

    if (enabled && scene.shadowMap) {
      scene.shadowMap.enabled = true;
    }
  }

  /**
   * Set shadow mode for an entity
   */
  static setEntityShadowMode(
    entity: Cesium.Entity,
    mode: Cesium.ShadowMode
  ): void {
    if (entity.polygon) {
      entity.polygon.shadows = mode;
    }
    if (entity.polyline) {
      entity.polyline.shadows = mode;
    }
    if (entity.model) {
      entity.model.shadows = mode;
    }
    if (entity.ellipse) {
      entity.ellipse.shadows = mode;
    }
    if (entity.box) {
      entity.box.shadows = mode;
    }
    if (entity.cylinder) {
      entity.cylinder.shadows = mode;
    }
    if (entity.wall) {
      entity.wall.shadows = mode;
    }
    if (entity.corridor) {
      entity.corridor.shadows = mode;
    }
    if (entity.rectangle) {
      entity.rectangle.shadows = mode;
    }
  }

  /**
   * Configure fog
   */
  static configureFog(scene: Cesium.Scene, config: FogConfig): void {
    const { enabled = true, density = 0.0002, screenSpaceErrorFactor = 2.0 } = config;

    scene.fog.enabled = enabled;
    scene.fog.density = density;
    scene.fog.screenSpaceErrorFactor = screenSpaceErrorFactor;
  }

  /**
   * Configure atmosphere
   */
  static configureAtmosphere(scene: Cesium.Scene, config: AtmosphereConfig): void {
    const globe = scene.globe;

    if (config.showGroundAtmosphere !== undefined) {
      globe.showGroundAtmosphere = config.showGroundAtmosphere;
    }

    if (config.brightnessShift !== undefined) {
      globe.atmosphereBrightnessShift = config.brightnessShift;
    }

    if (config.hueShift !== undefined) {
      globe.atmosphereHueShift = config.hueShift;
    }

    if (config.saturationShift !== undefined) {
      globe.atmosphereSaturationShift = config.saturationShift;
    }

    if (config.dynamicAtmosphereLighting !== undefined) {
      globe.dynamicAtmosphereLighting = config.dynamicAtmosphereLighting;
    }

    if (config.dynamicAtmosphereLightingFromSun !== undefined) {
      globe.dynamicAtmosphereLightingFromSun = config.dynamicAtmosphereLightingFromSun;
    }

    if (config.fogDensity !== undefined) {
      scene.fog.density = config.fogDensity;
    }

    if (config.fogEnabled !== undefined) {
      scene.fog.enabled = config.fogEnabled;
    }
  }

  /**
   * Configure lighting
   */
  static configureLighting(scene: Cesium.Scene, config: LightingConfig): void {
    const { enabled = true, lightDirection, intensity, color } = config;

    if (!enabled) {
      scene.light = undefined;
      return;
    }

    const direction = lightDirection || new Cesium.Cartesian3(0.0, 0.0, -1.0);
    const lightIntensity = intensity !== undefined ? intensity : 1.0;
    const lightColor = color || Cesium.Color.WHITE;

    scene.light = new Cesium.DirectionalLight({
      direction: direction,
      intensity: lightIntensity,
      color: lightColor,
    });
  }

  /**
   * Set sun position (for realistic lighting)
   */
  static setSunPosition(
    scene: Cesium.Scene,
    position: { longitude: number; latitude: number; height: number }
  ): void {
    const sunPosition = Cesium.Cartesian3.fromDegrees(
      position.longitude,
      position.latitude,
      position.height || 149600000000 // Default to sun distance in meters
    );

    scene.light = new Cesium.DirectionalLight({
      direction: Cesium.Cartesian3.negate(sunPosition, new Cesium.Cartesian3()),
      intensity: 1.0,
      color: Cesium.Color.WHITE,
    });
  }

  /**
   * Set sun position based on time (for realistic sun movement)
   */
  static setSunPositionFromTime(
    scene: Cesium.Scene,
    time: Cesium.JulianDate
  ): void {
    const sunPosition = Cesium.Sun.computeSunPosition(time, new Cesium.Cartesian3());
    
    scene.light = new Cesium.DirectionalLight({
      direction: Cesium.Cartesian3.negate(sunPosition, new Cesium.Cartesian3()),
      intensity: 1.0,
      color: Cesium.Color.WHITE,
    });
  }

  /**
   * Set moon position (for realistic lighting)
   */
  static setMoonPosition(
    scene: Cesium.Scene,
    position: { longitude: number; latitude: number; height: number }
  ): void {
    const moonPosition = Cesium.Cartesian3.fromDegrees(
      position.longitude,
      position.latitude,
      position.height || 384400000 // Default to moon distance in meters
    );

    // Moon lighting is typically weaker
    scene.light = new Cesium.DirectionalLight({
      direction: Cesium.Cartesian3.negate(moonPosition, new Cesium.Cartesian3()),
      intensity: 0.1,
      color: Cesium.Color.WHITE,
    });
  }

  /**
   * Enable HDR (High Dynamic Range) rendering
   */
  static enableHDR(scene: Cesium.Scene, enabled: boolean = true): void {
    scene.highDynamicRange = enabled;
  }

  /**
   * Set tone mapping
   */
  static setToneMapping(
    scene: Cesium.Scene,
    type: 'linear' | 'reinhard' | 'modifiedReinhard' | 'filmic' | 'aces' | 'neutral'
  ): void {
    const toneMappingType = Cesium.ToneMapping[type.toUpperCase()] || Cesium.ToneMapping.LINEAR;
    scene.toneMapping = toneMappingType;
  }

  /**
   * Set exposure
   */
  static setExposure(scene: Cesium.Scene, exposure: number): void {
    scene.exposure = exposure;
  }

  /**
   * Set brightness
   */
  static setBrightness(scene: Cesium.Scene, brightness: number): void {
    scene.brightness = brightness;
  }

  /**
   * Set contrast
   */
  static setContrast(scene: Cesium.Scene, contrast: number): void {
    scene.contrast = contrast;
  }

  /**
   * Set saturation
   */
  static setSaturation(scene: Cesium.Scene, saturation: number): void {
    scene.saturation = saturation;
  }

  /**
   * Enable gamma correction
   */
  static enableGammaCorrection(scene: Cesium.Scene, enabled: boolean = true): void {
    scene.gamma = enabled ? 2.2 : 1.0;
  }

  /**
   * Set render quality
   */
  static setRenderQuality(
    scene: Cesium.Scene,
    quality: 'low' | 'medium' | 'high' | 'ultra'
  ): void {
    switch (quality) {
      case 'low':
        scene.globe.maximumScreenSpaceError = 4.0;
        break;
      case 'medium':
        scene.globe.maximumScreenSpaceError = 2.0;
        break;
      case 'high':
        scene.globe.maximumScreenSpaceError = 1.0;
        break;
      case 'ultra':
        scene.globe.maximumScreenSpaceError = 0.5;
        break;
    }
  }

  /**
   * Enable depth testing
   */
  static enableDepthTest(scene: Cesium.Scene, enabled: boolean = true): void {
    scene.globe.depthTestAgainstTerrain = enabled;
  }

  /**
   * Enable depth buffer
   */
  static enableDepthBuffer(scene: Cesium.Scene, enabled: boolean = true): void {
    scene.globe.showDepthTestAgainstTerrain = enabled;
  }

  /**
   * Set terrain exaggeration
   */
  static setTerrainExaggeration(scene: Cesium.Scene, exaggeration: number): void {
    scene.globe.terrainExaggeration = exaggeration;
  }

  /**
   * Enable globe lighting
   */
  static enableGlobeLighting(scene: Cesium.Scene, enabled: boolean = true): void {
    scene.globe.enableLighting = enabled;
  }

  /**
   * Set globe base color
   */
  static setGlobeBaseColor(scene: Cesium.Scene, color: Cesium.Color): void {
    scene.globe.baseColor = color;
  }

  /**
   * Create terrain clipping planes
   */
  static createTerrainClippingPlanes(
    scene: Cesium.Scene,
    planes: ClippingPlaneConfig[]
  ): Cesium.ClippingPlaneCollection {
    const clippingPlanes = this.createClippingPlanes(planes);
    
    // Apply to globe
    scene.globe.clippingPlanes = clippingPlanes;
    
    return clippingPlanes;
  }

  /**
   * Remove terrain clipping planes
   */
  static removeTerrainClippingPlanes(scene: Cesium.Scene): void {
    scene.globe.clippingPlanes = undefined;
  }

  /**
   * Set globe material
   */
  static setGlobeMaterial(
    scene: Cesium.Scene,
    material: Cesium.Material
  ): void {
    scene.globe.material = material;
  }

  /**
   * Enable/disable globe depth testing
   */
  static setGlobeDepthTest(
    scene: Cesium.Scene,
    enabled: boolean
  ): void {
    scene.globe.depthTestAgainstTerrain = enabled;
  }
}

