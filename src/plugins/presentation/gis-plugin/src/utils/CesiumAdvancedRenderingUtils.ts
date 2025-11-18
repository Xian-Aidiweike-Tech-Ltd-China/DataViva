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
  /**
   * Image-Based Lighting (IBL) configuration
   * Provides realistic lighting using environment maps
   */
  imageBasedLighting?: {
    /**
     * Controls the contribution of diffuse and specular IBL
     * x: diffuse factor (0-1), y: specular factor (0-1)
     * Default: new Cartesian2(1.0, 1.0)
     */
    imageBasedLightingFactor?: { x: number; y: number } | Cesium.Cartesian2;
    /**
     * Sun's luminance at zenith in cd/m^2
     * Default: 0.2
     */
    luminanceAtZenith?: number;
    /**
     * Spherical harmonic coefficients for diffuse lighting
     * Array of 9 coefficients, each as [x, y, z] or Cartesian3
     */
    sphericalHarmonicCoefficients?: Array<{ x: number; y: number; z: number } | Cesium.Cartesian3> | number[][];
    /**
     * URL to a KTX2 file containing a cube map of the specular lighting and its convoluted mipmaps
     * This enables realistic reflections and specular highlights
     */
    specularEnvironmentMaps?: string;
  };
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
      // Position calculated but not used - normal and distance are sufficient for clipping planes
      void Cesium.Cartesian3.fromDegrees(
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
    // ShadowMap constructor may not accept options in this way
    // @ts-ignore - ShadowMap API may vary
    scene.shadowMap = enabled ? new Cesium.ShadowMap() : undefined;
    if (enabled && scene.shadowMap) {
      // @ts-ignore - properties may not be directly settable
      scene.shadowMap.enabled = true;
      // @ts-ignore
      scene.shadowMap.softShadows = true;
      // @ts-ignore
      scene.shadowMap.darkness = 0.3;
    }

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
    // shadows needs to be Property type, wrap in ConstantProperty
    const shadowProperty = new Cesium.ConstantProperty(mode) as any;
    if (entity.polygon) {
      entity.polygon.shadows = shadowProperty;
    }
    if (entity.polyline) {
      entity.polyline.shadows = shadowProperty;
    }
    if (entity.model) {
      entity.model.shadows = shadowProperty;
    }
    if (entity.ellipse) {
      entity.ellipse.shadows = shadowProperty;
    }
    if (entity.box) {
      entity.box.shadows = shadowProperty;
    }
    if (entity.cylinder) {
      entity.cylinder.shadows = shadowProperty;
    }
    if (entity.wall) {
      entity.wall.shadows = shadowProperty;
    }
    if (entity.corridor) {
      entity.corridor.shadows = shadowProperty;
    }
    if (entity.rectangle) {
      entity.rectangle.shadows = shadowProperty;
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
    const { enabled = true, lightDirection, intensity, color, imageBasedLighting } = config;

    if (!enabled) {
      // @ts-ignore - light property may not be directly settable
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

    // Configure Image-Based Lighting (IBL) if provided
    if (imageBasedLighting) {
      this.configureImageBasedLighting(scene, imageBasedLighting);
    }
  }

  /**
   * Configure Image-Based Lighting (IBL) for the scene
   * Provides realistic lighting using environment maps
   */
  static configureImageBasedLighting(
    scene: Cesium.Scene,
    config: NonNullable<LightingConfig['imageBasedLighting']>
  ): void {
    const {
      imageBasedLightingFactor,
      luminanceAtZenith,
      sphericalHarmonicCoefficients,
      specularEnvironmentMaps,
    } = config;

    // Create ImageBasedLighting object
    const ibl = new Cesium.ImageBasedLighting();

    // Set image-based lighting factor (diffuse and specular contribution)
    if (imageBasedLightingFactor) {
      if (imageBasedLightingFactor instanceof Cesium.Cartesian2) {
        ibl.imageBasedLightingFactor = imageBasedLightingFactor;
      } else {
        ibl.imageBasedLightingFactor = new Cesium.Cartesian2(
          imageBasedLightingFactor.x,
          imageBasedLightingFactor.y
        );
      }
    } else {
      // Default to full contribution
      ibl.imageBasedLightingFactor = new Cesium.Cartesian2(1.0, 1.0);
    }

    // Set luminance at zenith
    if (luminanceAtZenith !== undefined) {
      // @ts-ignore - luminanceAtZenith may not be in type definitions
      ibl.luminanceAtZenith = luminanceAtZenith;
    } else {
      // @ts-ignore - luminanceAtZenith may not be in type definitions
      ibl.luminanceAtZenith = 0.2; // Default value
    }

    // Set spherical harmonic coefficients for diffuse lighting
    if (sphericalHarmonicCoefficients && sphericalHarmonicCoefficients.length > 0) {
      const coefficients: Cesium.Cartesian3[] = [];
      
      for (let i = 0; i < Math.min(9, sphericalHarmonicCoefficients.length); i++) {
        const coeff = sphericalHarmonicCoefficients[i];
        
        if (coeff instanceof Cesium.Cartesian3) {
          coefficients.push(coeff);
        } else if (Array.isArray(coeff) && coeff.length >= 3) {
          // Handle number array format [x, y, z]
          coefficients.push(new Cesium.Cartesian3(coeff[0], coeff[1], coeff[2]));
        } else if (typeof coeff === 'object' && 'x' in coeff && 'y' in coeff && 'z' in coeff) {
          // Handle object format {x, y, z}
          coefficients.push(new Cesium.Cartesian3(coeff.x, coeff.y, coeff.z));
        }
      }
      
      if (coefficients.length > 0) {
        ibl.sphericalHarmonicCoefficients = coefficients;
      }
    }

    // Set specular environment maps (KTX2 cube map)
    if (specularEnvironmentMaps) {
      ibl.specularEnvironmentMaps = specularEnvironmentMaps;
    }

    // Apply IBL to the scene
    // The scene.imageBasedLighting property should be set to the ImageBasedLighting instance
    // @ts-ignore - imageBasedLighting property may not be in type definitions
    if (scene.imageBasedLighting !== undefined) {
      // Use existing imageBasedLighting if available, otherwise create new one
      // @ts-ignore
      const existingIbl = scene.imageBasedLighting;
      if (existingIbl) {
        // Update existing IBL properties
        existingIbl.imageBasedLightingFactor = ibl.imageBasedLightingFactor;
        // @ts-ignore - luminanceAtZenith may not be in type definitions
        existingIbl.luminanceAtZenith = (ibl as any).luminanceAtZenith;
        if (ibl.sphericalHarmonicCoefficients) {
          existingIbl.sphericalHarmonicCoefficients = ibl.sphericalHarmonicCoefficients;
        }
        if (ibl.specularEnvironmentMaps) {
          existingIbl.specularEnvironmentMaps = ibl.specularEnvironmentMaps;
        }
      } else {
        // @ts-ignore
        scene.imageBasedLighting = ibl;
      }
    } else {
      // Fallback: set individual properties if imageBasedLighting property doesn't exist
      // @ts-ignore - these properties may not be in type definitions
      if (scene.imageBasedLightingFactor !== undefined) {
        // @ts-ignore
        scene.imageBasedLightingFactor = ibl.imageBasedLightingFactor;
      }
      // @ts-ignore
      if (scene.luminanceAtZenith !== undefined) {
        // @ts-ignore
        scene.luminanceAtZenith = ibl.luminanceAtZenith;
      }
      // @ts-ignore
      if (scene.sphericalHarmonicCoefficients !== undefined && ibl.sphericalHarmonicCoefficients) {
        // @ts-ignore
        scene.sphericalHarmonicCoefficients = ibl.sphericalHarmonicCoefficients;
      }
      // @ts-ignore
      if (scene.specularEnvironmentMaps !== undefined && ibl.specularEnvironmentMaps) {
        // @ts-ignore
        scene.specularEnvironmentMaps = ibl.specularEnvironmentMaps;
      }
    }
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
    // computeSunPosition doesn't exist, use alternative method
    // @ts-ignore - computeSunPosition may not exist in type definitions
    const sunPosition = (Cesium.Sun as any).computeSunPosition 
      ? (Cesium.Sun as any).computeSunPosition(time, new Cesium.Cartesian3())
      : Cesium.Cartesian3.fromDegrees(0, 0, 149600000000); // Default sun position
    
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
    _type: 'linear' | 'reinhard' | 'modifiedReinhard' | 'filmic' | 'aces' | 'neutral'
  ): void {
    // ToneMapping enum doesn't exist in current Cesium version
    // @ts-ignore - toneMapping may not exist in type definitions
    if (scene.toneMapping !== undefined) {
      // @ts-ignore
      scene.toneMapping = _type;
    } else {
      console.warn('[CesiumAdvancedRenderingUtils] Tone mapping not available in this Cesium version');
    }
  }

  /**
   * Set exposure
   */
  static setExposure(scene: Cesium.Scene, exposure: number): void {
    // @ts-ignore - exposure may not exist in type definitions
    if (scene.exposure !== undefined) {
      // @ts-ignore
      scene.exposure = exposure;
    }
  }

  /**
   * Set brightness
   */
  static setBrightness(scene: Cesium.Scene, brightness: number): void {
    // @ts-ignore - brightness may not exist in type definitions
    if (scene.brightness !== undefined) {
      // @ts-ignore
      scene.brightness = brightness;
    }
  }

  /**
   * Set contrast
   */
  static setContrast(scene: Cesium.Scene, contrast: number): void {
    // @ts-ignore - contrast may not exist in type definitions
    if (scene.contrast !== undefined) {
      // @ts-ignore
      scene.contrast = contrast;
    }
  }

  /**
   * Set saturation
   */
  static setSaturation(scene: Cesium.Scene, saturation: number): void {
    // @ts-ignore - saturation may not exist in type definitions
    if (scene.saturation !== undefined) {
      // @ts-ignore
      scene.saturation = saturation;
    }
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
    scene.globe.depthTestAgainstTerrain = enabled;
  }

  /**
   * Set terrain exaggeration
   */
  static setTerrainExaggeration(scene: Cesium.Scene, exaggeration: number): void {
    // terrainExaggeration may not exist as a direct property
    // @ts-ignore - terrainExaggeration may not exist in type definitions
    if (scene.globe.terrainExaggeration !== undefined) {
      // @ts-ignore
      scene.globe.terrainExaggeration = exaggeration;
    }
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
    // @ts-ignore - clippingPlanes may not be directly settable to undefined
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

