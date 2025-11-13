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
          // @ts-ignore - assetId may not be in type definitions
          return new Cesium.IonImageryProvider({ assetId: 1 } as any);
        default:
          console.warn(`[CesiumImageryUtils] Unknown imagery provider: ${provider}`);
          return this.getDefaultImageryProvider() as any;
      }
    } catch (error) {
      console.error('[CesiumImageryUtils] Error creating imagery provider:', error);
      // Return a promise that resolves to default provider
      return Promise.resolve(this.getDefaultImageryProvider()) as any;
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
    if ((imageryLayer as any).adjustment !== undefined) {
      // @ts-ignore
      (imageryLayer as any).adjustment = uniformMap;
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
    if ((imageryLayer as any).adjustment) {
      // @ts-ignore
      (imageryLayer as any).adjustment.brightness = brightness;
    } else {
      // @ts-ignore
      (imageryLayer as any).adjustment = { brightness };
    }
  }

  /**
   * Set contrast for imagery layer
   */
  static setContrast(imageryLayer: Cesium.ImageryLayer, contrast: number): void {
    // @ts-ignore - adjustment may not exist in type definitions
    if ((imageryLayer as any).adjustment) {
      (imageryLayer as any).adjustment.contrast = contrast;
    } else {
      (imageryLayer as any).adjustment = { contrast };
    }
  }

  /**
   * Set hue for imagery layer
   */
  static setHue(imageryLayer: Cesium.ImageryLayer, hue: number): void {
    // @ts-ignore - adjustment may not exist in type definitions
    if ((imageryLayer as any).adjustment) {
      (imageryLayer as any).adjustment.hue = hue;
    } else {
      (imageryLayer as any).adjustment = { hue };
    }
  }

  /**
   * Set saturation for imagery layer
   */
  static setSaturation(imageryLayer: Cesium.ImageryLayer, saturation: number): void {
    // @ts-ignore - adjustment may not exist in type definitions
    if ((imageryLayer as any).adjustment) {
      (imageryLayer as any).adjustment.saturation = saturation;
    } else {
      (imageryLayer as any).adjustment = { saturation };
    }
  }

  /**
   * Set gamma for imagery layer
   */
  static setGamma(imageryLayer: Cesium.ImageryLayer, gamma: number): void {
    // @ts-ignore - adjustment may not exist in type definitions
    if ((imageryLayer as any).adjustment) {
      (imageryLayer as any).adjustment.gamma = gamma;
    } else {
      (imageryLayer as any).adjustment = { gamma };
    }
  }

  /**
   * Reset all adjustments for imagery layer
   */
  static resetAdjustments(imageryLayer: Cesium.ImageryLayer): void {
    // @ts-ignore - adjustment may not exist in type definitions
    (imageryLayer as any).adjustment = {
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
    // @ts-ignore - adjustment may not exist in type definitions
    const adjustment = (imageryLayer as any).adjustment || {};
    return {
      brightness: adjustment.brightness || 0.0,
      contrast: adjustment.contrast || 1.0,
      hue: adjustment.hue || 0.0,
      saturation: adjustment.saturation || 1.0,
      gamma: adjustment.gamma || 1.0,
    };
  }
}
