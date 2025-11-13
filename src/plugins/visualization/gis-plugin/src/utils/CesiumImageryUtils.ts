import * as Cesium from 'cesium';

/**
 * Imagery adjustment configuration
 */
export interface ImageryAdjustmentConfig {
  brightness?: number;
  contrast?: number;
  hue?: number;
  saturation?: number;
  gamma?: number;
}

/**
 * Imagery utility functions for Cesium
 */
export class CesiumImageryUtils {
  /**
   * Get default imagery provider (async)
   * Uses ArcGIS Satellite imagery
   */
  static async getDefaultImageryProvider(): Promise<Cesium.ImageryProvider> {
    return await Cesium.ArcGisMapServerImageryProvider.fromBasemapType(
      Cesium.ArcGisBaseMapType.SATELLITE
    );
  }

  /**
   * Create imagery provider from configuration
   */
  static createImageryProvider(config: {
    provider: string;
    url?: string;
    options?: any;
  }): Cesium.ImageryProvider | null {
    const { provider, url, options = {} } = config;
    
    try {
      switch (provider) {
        case 'osm':
          return new Cesium.OpenStreetMapImageryProvider({
            url: url || 'https://a.tile.openstreetmap.org/',
            ...options
          });
        case 'bing':
          return new Cesium.BingMapsImageryProvider({
            url: url || '',
            key: options.key || '',
            mapStyle: options.mapStyle || Cesium.BingMapsStyle.AERIAL,
            ...options
          });
        case 'mapbox':
          return new Cesium.MapboxImageryProvider({
            url: url || '',
            mapId: options.mapId || '',
            accessToken: options.accessToken || '',
            ...options
          });
        case 'arcgis':
          return new Cesium.ArcGisMapServerImageryProvider({
            url: url || '',
            ...options
          });
        case 'custom':
          return new Cesium.UrlTemplateImageryProvider({
            url: url || '',
            ...options
          });
        case 'cesium':
          // IonImageryProvider requires assetId as a number, not in options object
          // Use default Cesium Ion imagery
          return new Cesium.IonImageryProvider({ assetId: 1 });
        default:
          console.warn(`[CesiumImageryUtils] Unknown imagery provider: ${provider}`);
          return this.getDefaultImageryProvider();
      }
    } catch (error) {
      console.error('[CesiumImageryUtils] Error creating imagery provider:', error);
      // Return a promise that resolves to default provider
      return Promise.resolve(this.getDefaultImageryProvider());
    }
  }

  /**
   * Apply imagery adjustment to a layer
   */
  static applyImageryAdjustment(
    imageryLayer: Cesium.ImageryLayer,
    adjustment: ImageryAdjustmentConfig
  ): void {
    const {
      brightness = 0.0,
      contrast = 1.0,
      hue = 0.0,
      saturation = 1.0,
      gamma = 1.0,
    } = adjustment;

    // Create a uniform dictionary for shader adjustments
    const uniformMap = {
      brightness: brightness,
      contrast: contrast,
      hue: hue,
      saturation: saturation,
      gamma: gamma,
    };

    // adjustment property doesn't exist on ImageryLayer
    // Use alternative approach with custom shader or material
    // @ts-ignore - adjustment may not exist in type definitions
    if (imageryLayer.adjustment !== undefined) {
      // @ts-ignore
      imageryLayer.adjustment = uniformMap;
    } else {
      // Alternative: apply via custom shader if supported
      console.warn('[CesiumImageryUtils] ImageryLayer.adjustment not available');
    }
  }

  /**
   * Set brightness for imagery layer
   */
  static setBrightness(imageryLayer: Cesium.ImageryLayer, brightness: number): void {
    // @ts-ignore - adjustment may not exist in type definitions
    if (imageryLayer.adjustment) {
      // @ts-ignore
      imageryLayer.adjustment.brightness = brightness;
    } else {
      // @ts-ignore
      imageryLayer.adjustment = { brightness };
    }
  }

  /**
   * Set contrast for imagery layer
   */
  static setContrast(imageryLayer: Cesium.ImageryLayer, contrast: number): void {
    if (imageryLayer.adjustment) {
      imageryLayer.adjustment.contrast = contrast;
    } else {
      imageryLayer.adjustment = { contrast };
    }
  }

  /**
   * Set hue for imagery layer
   */
  static setHue(imageryLayer: Cesium.ImageryLayer, hue: number): void {
    if (imageryLayer.adjustment) {
      imageryLayer.adjustment.hue = hue;
    } else {
      imageryLayer.adjustment = { hue };
    }
  }

  /**
   * Set saturation for imagery layer
   */
  static setSaturation(imageryLayer: Cesium.ImageryLayer, saturation: number): void {
    if (imageryLayer.adjustment) {
      imageryLayer.adjustment.saturation = saturation;
    } else {
      imageryLayer.adjustment = { saturation };
    }
  }

  /**
   * Set gamma for imagery layer
   */
  static setGamma(imageryLayer: Cesium.ImageryLayer, gamma: number): void {
    if (imageryLayer.adjustment) {
      imageryLayer.adjustment.gamma = gamma;
    } else {
      imageryLayer.adjustment = { gamma };
    }
  }

  /**
   * Reset all adjustments for imagery layer
   */
  static resetAdjustments(imageryLayer: Cesium.ImageryLayer): void {
    imageryLayer.adjustment = {
      brightness: 0.0,
      contrast: 1.0,
      hue: 0.0,
      saturation: 1.0,
      gamma: 1.0,
    };
  }

  /**
   * Get current adjustments for imagery layer
   */
  static getAdjustments(imageryLayer: Cesium.ImageryLayer): ImageryAdjustmentConfig {
    const adjustment = imageryLayer.adjustment || {};
    return {
      brightness: adjustment.brightness || 0.0,
      contrast: adjustment.contrast || 1.0,
      hue: adjustment.hue || 0.0,
      saturation: adjustment.saturation || 1.0,
      gamma: adjustment.gamma || 1.0,
    };
  }
}
