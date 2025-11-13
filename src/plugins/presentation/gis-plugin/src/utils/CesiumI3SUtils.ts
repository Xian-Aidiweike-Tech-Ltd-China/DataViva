import * as Cesium from 'cesium';

/**
 * I3S (Indexed 3D Scene Layers) utility functions for Cesium
 * Supports ArcGIS Scene Layers
 */

export interface I3SConfig {
  url: string;
  options?: {
    geoidTiledTerrainProvider?: Cesium.ArcGISTiledElevationTerrainProvider;
    token?: string;
    show?: boolean;
    name?: string;
  };
  transform?: {
    position?: { longitude: number; latitude: number; height: number };
    heading?: number;
    pitch?: number;
    roll?: number;
  };
}

/**
 * I3S utility class
 */
export class CesiumI3SUtils {
  /**
   * Create an I3S data provider from URL
   */
  static async createI3SProvider(config: I3SConfig): Promise<Cesium.I3SDataProvider> {
    const { url, options = {} } = config;

    try {
      const i3sOptions: any = {};
      
      if (options.geoidTiledTerrainProvider) {
        i3sOptions.geoidTiledTerrainProvider = options.geoidTiledTerrainProvider;
      }

      if (options.token) {
        i3sOptions.token = options.token;
      }

      const provider = await Cesium.I3SDataProvider.fromUrl(url, i3sOptions);
      
      if (options.show !== undefined) {
        provider.show = options.show;
      }

      // name is read-only, cannot be set directly
      // Store name in a custom property if needed
      if (options.name) {
        // @ts-ignore - name is read-only, but we can try to set it
        try {
          (provider as any).name = options.name;
        } catch (e) {
          // Name cannot be set, ignore
        }
      }

      return provider;
    } catch (error) {
      console.error('[CesiumI3SUtils] Failed to create I3S provider:', error);
      throw error;
    }
  }

  /**
   * Create geoid terrain provider for I3S (for height conversion)
   */
  static async createGeoidTerrainProvider(
    url: string
  ): Promise<Cesium.ArcGISTiledElevationTerrainProvider> {
    try {
      return await Cesium.ArcGISTiledElevationTerrainProvider.fromUrl(url);
    } catch (error) {
      console.error('[CesiumI3SUtils] Failed to create geoid terrain provider:', error);
      throw error;
    }
  }

  /**
   * Get I3S node from picked feature
   */
  static getI3SNodeFromPickedFeature(pickedFeature: any): any {
    if (!Cesium.defined(pickedFeature)) {
      return null;
    }

    if (
      Cesium.defined(pickedFeature.content) &&
      Cesium.defined(pickedFeature.content.tile) &&
      Cesium.defined(pickedFeature.content.tile.i3sNode)
    ) {
      return pickedFeature.content.tile.i3sNode;
    }

    return null;
  }

  /**
   * Load I3S node fields
   */
  static async loadI3SNodeFields(i3sNode: any): Promise<any> {
    if (!i3sNode) {
      return null;
    }

    try {
      await i3sNode.loadFields();
      return i3sNode;
    } catch (error) {
      console.error('[CesiumI3SUtils] Failed to load I3S node fields:', error);
      return null;
    }
  }

  /**
   * Get fields for picked position in I3S node
   */
  static getFieldsForPickedPosition(
    i3sNode: any,
    pickedPosition: Cesium.Cartesian3
  ): any {
    if (!i3sNode || !pickedPosition) {
      return null;
    }

    try {
      return i3sNode.getFieldsForPickedPosition(pickedPosition);
    } catch (error) {
      console.error('[CesiumI3SUtils] Failed to get fields for picked position:', error);
      return null;
    }
  }

  /**
   * Get all attributes from I3S node
   */
  static getI3SNodeAttributes(i3sNode: any): Record<string, any> {
    if (!i3sNode) {
      return {};
    }

    try {
      const attributes: Record<string, any> = {};
      const fields = i3sNode.fields || [];

      fields.forEach((field: any) => {
        attributes[field.name] = field.value;
      });

      return attributes;
    } catch (error) {
      console.error('[CesiumI3SUtils] Failed to get I3S node attributes:', error);
      return {};
    }
  }

  /**
   * Pick I3S feature from screen position
   */
  static pickI3SFeature(
    scene: Cesium.Scene,
    screenPosition: Cesium.Cartesian2
  ): {
    feature: any;
    position: Cesium.Cartesian3 | null;
    i3sNode: any;
    attributes: Record<string, any>;
  } | null {
    const pickedFeature = scene.pick(screenPosition);
    
    if (!Cesium.defined(pickedFeature)) {
      return null;
    }

    const pickedPosition = scene.pickPosition(screenPosition);
    const i3sNode = this.getI3SNodeFromPickedFeature(pickedFeature);

    if (!i3sNode) {
      return null;
    }

    const attributes = this.getI3SNodeAttributes(i3sNode);

    return {
      feature: pickedFeature,
      position: pickedPosition,
      i3sNode,
      attributes,
    };
  }
}

