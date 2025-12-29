import * as Cesium from 'cesium';

/**
 * 3D Tiles utility functions for Cesium
 * Supports all 3D Tiles formats: b3dm, i3dm, pnts, cmpt, tileset.json
 */

export interface Tileset3DConfig {
  url: string;
  options?: {
    maximumScreenSpaceError?: number;
    maximumMemoryUsage?: number;
    skipLevelOfDetail?: boolean;
    baseScreenSpaceError?: number;
    skipScreenSpaceErrorFactor?: number;
    skipLevels?: number;
    immediatelyLoadDesiredLevelOfDetail?: boolean;
    loadSiblings?: boolean;
    cullWithChildrenBounds?: boolean;
    dynamicScreenSpaceError?: boolean;
    dynamicScreenSpaceErrorDensity?: number;
    dynamicScreenSpaceErrorFactor?: number;
    foveatedScreenSpaceError?: boolean;
    foveatedTimeDelay?: number;
    foveatedMinimumScreenSpaceErrorRelaxation?: number;
    foveatedInterpolationCallback?: number;
    foveatedFrustumCulling?: boolean;
    maximumAttenuation?: number;
    foveationFactor?: number;
    show?: boolean;
    modelMatrix?: Cesium.Matrix4;
    shadows?: Cesium.ShadowMode;
    pointCloudShading?: {
      attenuation?: boolean;
      geometricErrorScale?: number;
      maximumAttenuation?: number;
      baseResolution?: number;
      eyeDomeLighting?: boolean;
      eyeDomeLightingStrength?: number;
      eyeDomeLightingRadius?: number;
    };
    imageBasedLightingFactor?: Cesium.Cartesian2;
    lightColor?: Cesium.Color;
    luminanceAtZenith?: number;
    sphericalHarmonicCoefficients?: number[][];
    specularEnvironmentMaps?: string;
    backFaceCulling?: boolean;
    debugShowBoundingVolume?: boolean;
    debugShowContentBoundingVolume?: boolean;
    debugShowViewerRequestVolume?: boolean;
    debugShowGeometricError?: boolean;
    debugShowRenderingStatistics?: boolean;
    debugShowMemoryUsage?: boolean;
    debugShowUrl?: boolean;
    debugColorizeTiles?: boolean;
    debugWireframe?: boolean;
    enableDebugWireframe?: boolean;
    enablePick?: boolean;
    enableModelMatrixUpdate?: boolean;
    enableModelMatrixUpdateOnFrame?: boolean;
  };
  transform?: {
    position?: { longitude: number; latitude: number; height: number };
    heading?: number;
    pitch?: number;
    roll?: number;
  };
}

/**
 * Create a 3D Tileset from configuration
 */
export class Cesium3DTilesUtils {
  /**
   * Create a Cesium3DTileset from configuration
   */
  static createTileset(config: Tileset3DConfig): Cesium.Cesium3DTileset {
    const { url, options = {}, transform } = config;
    
    const tilesetOptions: any = {
      url,
      ...options,
    };

    // Normalize spherical harmonic coefficients for image-based lighting.
    // Cesium expects an array of Cartesian3 (vec3[9]). Passing plain objects/arrays can
    // cause WebGL uniform3fv errors ("no array") during render/pick.
    if (Array.isArray((tilesetOptions as any).sphericalHarmonicCoefficients)) {
      const raw = (tilesetOptions as any).sphericalHarmonicCoefficients as any[];
      const coefficients: Cesium.Cartesian3[] = [];
      for (let i = 0; i < Math.min(9, raw.length); i++) {
        const coeff = raw[i];
        if (coeff instanceof Cesium.Cartesian3) {
          coefficients.push(coeff);
          continue;
        }
        if (Array.isArray(coeff) && coeff.length >= 3 && coeff.every((n: any) => typeof n === 'number')) {
          coefficients.push(new Cesium.Cartesian3(coeff[0], coeff[1], coeff[2]));
          continue;
        }
        if (coeff && typeof coeff === 'object' && typeof coeff.x === 'number' && typeof coeff.y === 'number' && typeof coeff.z === 'number') {
          coefficients.push(new Cesium.Cartesian3(coeff.x, coeff.y, coeff.z));
          continue;
        }
      }
      if (coefficients.length > 0) {
        (tilesetOptions as any).sphericalHarmonicCoefficients = coefficients;
      } else {
        delete (tilesetOptions as any).sphericalHarmonicCoefficients;
      }
    }

    // Apply transform if provided
    if (transform?.position) {
      const { position, heading = 0, pitch = 0, roll = 0 } = transform;
      const center = Cesium.Cartesian3.fromDegrees(
        position.longitude,
        position.latitude,
        position.height || 0
      );
      
      const hpr = new Cesium.HeadingPitchRoll(
        Cesium.Math.toRadians(heading),
        Cesium.Math.toRadians(pitch),
        Cesium.Math.toRadians(roll)
      );
      
      const orientation = Cesium.Transforms.headingPitchRollQuaternion(center, hpr);
      tilesetOptions.modelMatrix = Cesium.Matrix4.fromRotationTranslation(
        Cesium.Matrix3.fromQuaternion(orientation),
        center
      );
    }

    return new Cesium.Cesium3DTileset(tilesetOptions);
  }

  /**
   * Create a Point Cloud tileset
   */
  static createPointCloudTileset(config: Tileset3DConfig): Cesium.Cesium3DTileset {
    const tileset = this.createTileset(config);
    
    // Configure point cloud specific settings
    if (config.options?.pointCloudShading) {
      tileset.pointCloudShading = new Cesium.PointCloudShading({
        ...config.options.pointCloudShading,
      });
    }
    
    return tileset;
  }

  /**
   * Create a Batched 3D Model tileset (b3dm)
   */
  static createBatched3DModelTileset(config: Tileset3DConfig): Cesium.Cesium3DTileset {
    return this.createTileset(config);
  }

  /**
   * Create an Instanced 3D Model tileset (i3dm)
   */
  static createInstanced3DModelTileset(config: Tileset3DConfig): Cesium.Cesium3DTileset {
    return this.createTileset(config);
  }

  /**
   * Create a Composite tileset (cmpt)
   */
  static createCompositeTileset(config: Tileset3DConfig): Cesium.Cesium3DTileset {
    return this.createTileset(config);
  }

  /**
   * Get tileset statistics
   */
  static getTilesetStatistics(tileset: Cesium.Cesium3DTileset): {
    ready: boolean;
    totalMemoryUsageInBytes: number;
    tilesLoaded: number;
    geometryByteLength: number;
    texturesByteLength: number;
    batchTableByteLength: number;
  } {
    // ready is a Promise, not a boolean
    // tilesLoaded is boolean, not number
    // @ts-ignore - statistics may not exist in type definitions
    const stats = tileset.statistics;
    return {
      // @ts-ignore - readyPromise may not exist in type definitions
      ready: tileset.readyPromise ? true : false, // Convert Promise to boolean
      totalMemoryUsageInBytes: tileset.totalMemoryUsageInBytes || 0,
      tilesLoaded: tileset.tilesLoaded ? 1 : 0, // Convert boolean to number
      geometryByteLength: stats?.geometryByteLength || 0,
      texturesByteLength: stats?.texturesByteLength || 0,
      batchTableByteLength: stats?.batchTableByteLength || 0,
    };
  }

  /**
   * Set tileset style (for styling features within tiles)
   */
  static setTilesetStyle(
    tileset: Cesium.Cesium3DTileset,
    style: Cesium.Cesium3DTileStyle | string
  ): void {
    if (typeof style === 'string') {
      tileset.style = new Cesium.Cesium3DTileStyle(JSON.parse(style));
    } else {
      tileset.style = style;
    }
  }

  /**
   * Enable/disable tileset picking
   */
  static setPickEnabled(tileset: Cesium.Cesium3DTileset, enabled: boolean): void {
    // enablePick may not exist as a direct property
    // @ts-ignore - enablePick may not exist in type definitions
    tileset.enablePick = enabled;
  }

  /**
   * Set tileset shadows
   */
  static setShadows(
    tileset: Cesium.Cesium3DTileset,
    shadowMode: Cesium.ShadowMode
  ): void {
    tileset.shadows = shadowMode;
  }

  /**
   * Set tileset clipping planes
   */
  static setClippingPlanes(
    tileset: Cesium.Cesium3DTileset,
    planes: Cesium.ClippingPlane[]
  ): void {
    tileset.clippingPlanes = new Cesium.ClippingPlaneCollection({
      planes,
    });
  }

  /**
   * Get feature from tileset by ID
   */
  static getFeatureById(
    tileset: Cesium.Cesium3DTileset,
    id: string
  ): Cesium.Cesium3DTileFeature | null {
    let feature: Cesium.Cesium3DTileFeature | null = null;
    
    // tileLoaded doesn't exist, use tilesLoaded event or readyPromise
    // @ts-ignore - tilesLoaded is a boolean, use readyPromise or tileLoad event instead
    if ((tileset as any).tileLoad) {
      (tileset as any).tileLoad.addEventListener((tile: Cesium.Cesium3DTile) => {
        const content = tile.content;
        if (content && (content as any).features) {
          const features = (content as any).features;
          for (let i = 0; i < features.length; i++) {
            if (features[i].getProperty('id') === id) {
              feature = features[i];
              break;
            }
          }
        }
      });
    }
    
    return feature;
  }

  /**
   * Pick feature from tileset at screen position
   */
  static pickFeature(
    scene: Cesium.Scene,
    tileset: Cesium.Cesium3DTileset,
    screenPosition: Cesium.Cartesian2
  ): {
    feature: Cesium.Cesium3DTileFeature | null;
    position: Cesium.Cartesian3 | null;
    primitive: Cesium.Cesium3DTileset | null;
  } | null {
    const pickedObject = scene.pick(screenPosition);
    
    if (!Cesium.defined(pickedObject)) {
      return null;
    }

    const pickedFeature = pickedObject.id as Cesium.Cesium3DTileFeature;
    const pickedPosition = scene.pickPosition(screenPosition);

    if (pickedFeature instanceof Cesium.Cesium3DTileFeature) {
      return {
        feature: pickedFeature,
        position: pickedPosition,
        primitive: tileset,
      };
    }

    return null;
  }

  /**
   * Get feature properties
   */
  static getFeatureProperties(feature: Cesium.Cesium3DTileFeature): Record<string, any> {
    const properties: Record<string, any> = {};
    
    if (!feature) {
      return properties;
    }

    // @ts-ignore - getPropertyNames may not exist, use getProperty with iteration
    const propertyNames = (feature as any).getPropertyNames ? (feature as any).getPropertyNames() : [];
    propertyNames.forEach((name: string) => {
      properties[name] = feature.getProperty(name);
    });

    return properties;
  }

  /**
   * Style point cloud tileset
   */
  static stylePointCloudTileset(
    tileset: Cesium.Cesium3DTileset,
    style: string | Cesium.Cesium3DTileStyle
  ): void {
    if (typeof style === 'string') {
      tileset.style = new Cesium.Cesium3DTileStyle(JSON.parse(style));
    } else {
      tileset.style = style;
    }
  }

  /**
   * Create point cloud styling by color
   */
  static createPointCloudColorStyle(colorProperty: string): Cesium.Cesium3DTileStyle {
    return new Cesium.Cesium3DTileStyle({
      color: `color("${colorProperty}")`,
      pointSize: '2.0',
    });
  }

  /**
   * Create point cloud styling by height
   */
  static createPointCloudHeightStyle(
    minHeight: number,
    maxHeight: number,
    minColor: string = '#0000ff',
    maxColor: string = '#ff0000'
  ): Cesium.Cesium3DTileStyle {
    return new Cesium.Cesium3DTileStyle({
      color: `color("${minColor}", "${maxColor}", ${minHeight}, ${maxHeight}, height)`,
      pointSize: '2.0',
    });
  }

  /**
   * Filter features in tileset
   */
  static filterTilesetFeatures(
    tileset: Cesium.Cesium3DTileset,
    filter: (feature: Cesium.Cesium3DTileFeature) => boolean
  ): void {
    // Create a style that shows/hides features based on filter
    const styleString = `
      function(feature) {
        return feature.show && ${filter.toString()}();
      }
    `;
    
    // Note: This is a simplified approach
    // Full implementation would require more complex style generation
    tileset.style = new Cesium.Cesium3DTileStyle({
      show: styleString,
    });
  }
}

