import * as Cesium from 'cesium';

/**
 * Imagery utility functions for Cesium
 */
export class CesiumImageryUtils {
  /**
   * Get default imagery provider
   */
  static getDefaultImageryProvider(): Cesium.ImageryProvider {
    return new Cesium.OpenStreetMapImageryProvider({
      url: 'https://a.tile.openstreetmap.org/'
    });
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
        case 'custom':
          return new Cesium.UrlTemplateImageryProvider({
            url: url || '',
            ...options
          });
        case 'cesium':
          return new Cesium.IonImageryProvider({ assetId: 1 });
        default:
          console.warn(`[CesiumImageryUtils] Unknown imagery provider: ${provider}`);
          return this.getDefaultImageryProvider();
      }
    } catch (error) {
      console.error('[CesiumImageryUtils] Error creating imagery provider:', error);
      return this.getDefaultImageryProvider();
    }
  }
}
