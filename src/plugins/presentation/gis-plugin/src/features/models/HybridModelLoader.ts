import * as THREE from 'three';
import type * as Cesium from 'cesium';

import type { ModelLoadOptions, ModelLoadResult } from './types';
import { ThreeJSLoaderRegistry } from './ThreeJSLoaderRegistry';
import { HybridThreeJSModelLoader } from './HybridThreeJSModelLoader';
import { ThreeJSCesiumConverter } from './ThreeJSCesiumConverter';

export type { ModelLoadOptions, ModelLoadResult };

export class HybridModelLoader {
  private cesium: typeof Cesium | null = null;

  private readonly registry = new ThreeJSLoaderRegistry();
  private readonly converter = new ThreeJSCesiumConverter();

  // Supported formats
  private cesiumFormats = ['gltf', 'glb'];
  // Formats with confirmed working Three.js loaders (always available)
  private threejsFormats = [
    'obj', 'stl', 'fbx', 'dae', 'ply'
  ];
  // Formats with conditionally available Three.js loaders (lazy-loaded on demand)
  private conditionalFormats = [
    '3ds', 'bvh', 'md2', 'pdb', 'prwm', 'wrl', 'amf', 'kmz', 'ldr', 'dat', 'nrrd', 'svg'
  ];
  // Formats that require community loaders or conversion (not implemented yet)
  private unsupportedFormats = [
    'abc', 'awd', 'gcode', 'pmd', 'pmx', 'sea', 'x3d', 'ifc', 'usd', 'usdc', 'usda', 'usdz'
  ];

  private readonly threeJSModelLoader = new HybridThreeJSModelLoader(
    this.registry,
    this.conditionalFormats
  );

  constructor(cesium?: typeof Cesium) {
    this.cesium = cesium || null;
  }

  /**
   * Detect model format from URL or file extension
   */
  detectFormat(url: string): string {
    const extension = url.split('.').pop()?.toLowerCase();
    if (!extension) {
      throw new Error('Unable to detect model format from URL');
    }
    return extension;
  }

  /**
   * Check if format is supported by Cesium
   */
  isCesiumFormat(format: string): boolean {
    return this.cesiumFormats.includes(format.toLowerCase());
  }

  /**
   * Check if format is supported by Three.js
   * Includes conditional formats that can be lazy-loaded
   */
  isThreeJSFormat(format: string): boolean {
    const lowerFormat = format.toLowerCase();
    return this.threejsFormats.includes(lowerFormat) || 
           this.conditionalFormats.includes(lowerFormat);
  }

  /**
   * Get all supported formats
   */
  getSupportedFormats(): string[] {
    const supported = [...this.cesiumFormats, ...this.threejsFormats];
    // Add conditionally available formats that have loaders initialized
    this.conditionalFormats.forEach(format => {
      if (this.registry.hasLoader(format)) {
        supported.push(format);
      }
    });
    return supported;
  }

  /**
   * Load model using appropriate loader
   */
  async loadModel(url: string, options: ModelLoadOptions = {}): Promise<ModelLoadResult> {
    try {
      const format = this.detectFormat(url);
      
      // Check if format is unsupported (requires community loaders)
      if (this.unsupportedFormats.includes(format.toLowerCase())) {
        throw new Error(
          `Format ${format} is not yet supported. ` +
          `Supported formats: ${[...this.cesiumFormats, ...this.threejsFormats].join(', ')}. ` +
          `Please convert to glTF/GLB or use a supported format.`
        );
      }
      
      if (this.isCesiumFormat(format)) {
        return await this.loadWithCesium(url, format, options);
      } else if (this.isThreeJSFormat(format)) {
        return await this.threeJSModelLoader.loadWithThreeJS(url, format, options);
      } else {
        throw new Error(`Unsupported model format: ${format}`);
      }
    } catch (error) {
      console.error('Error loading model:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        format: this.detectFormat(url)
      };
    }
  }

  /**
   * Load model with Cesium (for glTF/GLB)
   */
  private async loadWithCesium(url: string, format: string, options: ModelLoadOptions): Promise<ModelLoadResult> {
    if (!this.cesium) {
      throw new Error('Cesium not available');
    }

    try {
      // For Cesium, we return the URL and let Cesium handle the loading
      // The actual loading happens in the entity creation
      return {
        success: true,
        model: {
          uri: url,
          scale: options.scale || 1.0,
          minimumPixelSize: 64,
          maximumScale: 20000
        },
        format
      };
    } catch (error) {
      throw new Error(`Failed to load ${format} model with Cesium: ${error}`);
    }
  }

  /**
   * Create Cesium primitive from Three.js model
   * Following Cesium blog approach: https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/
   * 
   * For proper integration, Three.js models should be positioned using:
   * - ENU (East-North-Up) coordinate transformation
   * - Proper orientation against globe center
   * - Camera synchronization for real-time rendering
   * 
   * Note: This method provides a simplified conversion. For full Three.js integration
   * with synchronized rendering, use CesiumThreeJSIntegrator.
   */
  createCesiumPrimitiveFromThreeJS(
    threeModel: THREE.Object3D, 
    cesium: typeof Cesium,
    position: { longitude: number; latitude: number; height: number },
    options?: {
      useBillboard?: boolean; // Use billboard (simpler) or proper 3D conversion
      scale?: number;
    }
  ): any {
    return this.converter.createCesiumPrimitiveFromThreeJS(threeModel, cesium, position, options);
  }

  /**
   * Get Three.js object with geographic bounds for proper integration
   * Following Cesium blog approach: https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/
   */
  createThreeJSObjectWithBounds(
    threeModel: THREE.Object3D,
    center: { longitude: number; latitude: number; height: number },
    bounds?: { minLng: number; minLat: number; maxLng: number; maxLat: number }
  ): {
    mesh: THREE.Object3D;
    minWGS84: [number, number];
    maxWGS84: [number, number];
    center: [number, number, number];
  } {
    return this.converter.createThreeJSObjectWithBounds(threeModel, center, bounds);
  }

  /**
   * Dispose of resources
   */
  dispose(): void {
    this.registry.dispose();
  }
}
