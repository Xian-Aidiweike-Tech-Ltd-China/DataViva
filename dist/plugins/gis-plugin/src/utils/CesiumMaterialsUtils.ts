import * as Cesium from 'cesium';

/**
 * Materials utility functions for Cesium
 * Supports all material types from Cesium Sandcastle examples
 */

export interface MaterialConfig {
  type: 'color' | 'image' | 'grid' | 'stripe' | 'checkerboard' | 'dot' | 'circle' | 'line' | 
        'ripple' | 'wave' | 'fade' | 'polylineGlow' | 'polylineOutline' | 'polylineArrow' |
        'elevationRamp' | 'elevationContour' | 'normalMap' | 'water' | 'rimLighting' |
        'bumpMap' | 'specularMap' | 'alphaMap' | 'emissionMap' | 'video';
  options?: any;
}

/**
 * Create Cesium materials from configuration
 */
export class CesiumMaterialsUtils {
  /**
   * Create a material from configuration
   */
  static createMaterial(config: MaterialConfig): Cesium.Material {
    const { type, options = {} } = config;

    switch (type) {
      case 'color':
        return Cesium.Material.fromType('Color', {
          color: options.color ? Cesium.Color.fromCssColorString(options.color) : Cesium.Color.WHITE,
        });

      case 'image':
        return Cesium.Material.fromType('Image', {
          image: options.image || options.imageUrl || '',
          repeat: options.repeat ? new Cesium.Cartesian2(options.repeat.x || 1, options.repeat.y || 1) : undefined,
        });

      case 'grid':
        return Cesium.Material.fromType('Grid', {
          color: options.color ? Cesium.Color.fromCssColorString(options.color) : Cesium.Color.YELLOW,
          cellAlpha: options.cellAlpha !== undefined ? options.cellAlpha : 0.2,
          lineCount: options.lineCount ? new Cesium.Cartesian2(options.lineCount.x || 8, options.lineCount.y || 8) : undefined,
          lineThickness: options.lineThickness ? new Cesium.Cartesian2(options.lineThickness.x || 1.0, options.lineThickness.y || 1.0) : undefined,
        });

      case 'stripe':
        return Cesium.Material.fromType('Stripe', {
          evenColor: options.evenColor ? Cesium.Color.fromCssColorString(options.evenColor) : Cesium.Color.WHITE,
          oddColor: options.oddColor ? Cesium.Color.fromCssColorString(options.oddColor) : Cesium.Color.BLACK,
          repeat: options.repeat || 1.0,
          orientation: options.orientation || 0,
        });

      case 'checkerboard':
        return Cesium.Material.fromType('Checkerboard', {
          evenColor: options.evenColor ? Cesium.Color.fromCssColorString(options.evenColor) : Cesium.Color.WHITE,
          oddColor: options.oddColor ? Cesium.Color.fromCssColorString(options.oddColor) : Cesium.Color.BLACK,
          repeat: options.repeat ? new Cesium.Cartesian2(options.repeat.x || 1, options.repeat.y || 1) : undefined,
        });

      case 'dot':
        return Cesium.Material.fromType('Dot', {
          color: options.color ? Cesium.Color.fromCssColorString(options.color) : Cesium.Color.WHITE,
          repeat: options.repeat ? new Cesium.Cartesian2(options.repeat.x || 16, options.repeat.y || 16) : undefined,
        });

      case 'circle':
        return Cesium.Material.fromType('Circle', {
          color: options.color ? Cesium.Color.fromCssColorString(options.color) : Cesium.Color.WHITE,
          repeat: options.repeat || 1.0,
        });

      case 'line':
        return Cesium.Material.fromType('Line', {
          color: options.color ? Cesium.Color.fromCssColorString(options.color) : Cesium.Color.WHITE,
          repeat: options.repeat || 1.0,
        });

      case 'ripple':
        return Cesium.Material.fromType('Ripple', {
          baseColor: options.baseColor ? Cesium.Color.fromCssColorString(options.baseColor) : Cesium.Color.AQUA,
          normalMap: options.normalMap || '',
          frequency: options.frequency || 1000.0,
          animationSpeed: options.animationSpeed || 0.03,
          amplitude: options.amplitude || 10.0,
        });

      case 'wave':
        return Cesium.Material.fromType('Wave', {
          baseColor: options.baseColor ? Cesium.Color.fromCssColorString(options.baseColor) : Cesium.Color.AQUA,
          normalMap: options.normalMap || '',
          frequency: options.frequency || 1000.0,
          animationSpeed: options.animationSpeed || 0.03,
          amplitude: options.amplitude || 10.0,
        });

      case 'fade':
        return Cesium.Material.fromType('Fade', {
          fadeInColor: options.fadeInColor ? Cesium.Color.fromCssColorString(options.fadeInColor) : Cesium.Color.WHITE,
          fadeOutColor: options.fadeOutColor ? Cesium.Color.fromCssColorString(options.fadeOutColor) : Cesium.Color.TRANSPARENT,
          fadeInDistance: options.fadeInDistance || 0.0,
          fadeOutDistance: options.fadeOutDistance || 100.0,
        });

      case 'polylineGlow':
        return Cesium.Material.fromType('PolylineGlow', {
          color: options.color ? Cesium.Color.fromCssColorString(options.color) : Cesium.Color.YELLOW,
          glowPower: options.glowPower || 0.25,
        });

      case 'polylineOutline':
        return Cesium.Material.fromType('PolylineOutline', {
          color: options.color ? Cesium.Color.fromCssColorString(options.color) : Cesium.Color.YELLOW,
          outlineColor: options.outlineColor ? Cesium.Color.fromCssColorString(options.outlineColor) : Cesium.Color.BLACK,
          outlineWidth: options.outlineWidth || 2.0,
        });

      case 'polylineArrow':
        return Cesium.Material.fromType('PolylineArrow', {
          color: options.color ? Cesium.Color.fromCssColorString(options.color) : Cesium.Color.YELLOW,
        });

      case 'elevationRamp':
        return Cesium.Material.fromType('ElevationRamp', {
          image: options.image || '',
          minimumHeight: options.minimumHeight || 0.0,
          maximumHeight: options.maximumHeight || 2000.0,
        });

      case 'elevationContour':
        return Cesium.Material.fromType('ElevationContour', {
          image: options.image || '',
          minimumHeight: options.minimumHeight || 0.0,
          maximumHeight: options.maximumHeight || 2000.0,
          spacing: options.spacing || 100.0,
        });

      case 'normalMap':
        return Cesium.Material.fromType('NormalMap', {
          image: options.image || options.normalMap || '',
          repeat: options.repeat ? new Cesium.Cartesian2(options.repeat.x || 1, options.repeat.y || 1) : undefined,
        });

      case 'water':
        return Cesium.Material.fromType('Water', {
          baseWaterColor: options.baseWaterColor ? Cesium.Color.fromCssColorString(options.baseWaterColor) : new Cesium.Color(0.2, 0.3, 0.6, 1.0),
          blendColor: options.blendColor ? Cesium.Color.fromCssColorString(options.blendColor) : new Cesium.Color(0.0, 0.1, 0.2, 1.0),
          specularMap: options.specularMap || '',
          normalMap: options.normalMap || '',
          frequency: options.frequency || 1000.0,
          animationSpeed: options.animationSpeed || 0.03,
          amplitude: options.amplitude || 10.0,
          focalPoint: options.focalPoint ? new Cesium.Cartesian2(options.focalPoint.x || 0.0, options.focalPoint.y || 0.0) : undefined,
        });

      case 'rimLighting':
        return Cesium.Material.fromType('RimLighting', {
          color: options.color ? Cesium.Color.fromCssColorString(options.color) : Cesium.Color.WHITE,
          rimColor: options.rimColor ? Cesium.Color.fromCssColorString(options.rimColor) : Cesium.Color.BLUE,
          width: options.width || 0.3,
        });

      case 'bumpMap':
        return Cesium.Material.fromType('BumpMap', {
          image: options.image || '',
          bumpMap: options.bumpMap || '',
          bumpStrength: options.bumpStrength || 1.0,
          repeat: options.repeat ? new Cesium.Cartesian2(options.repeat.x || 1, options.repeat.y || 1) : undefined,
        });

      case 'specularMap':
        return Cesium.Material.fromType('SpecularMap', {
          image: options.image || '',
          specularMap: options.specularMap || '',
          channels: options.channels || 'r',
          repeat: options.repeat ? new Cesium.Cartesian2(options.repeat.x || 1, options.repeat.y || 1) : undefined,
        });

      case 'alphaMap':
        return Cesium.Material.fromType('AlphaMap', {
          image: options.image || '',
          alphaMap: options.alphaMap || '',
          channels: options.channels || 'a',
          repeat: options.repeat ? new Cesium.Cartesian2(options.repeat.x || 1, options.repeat.y || 1) : undefined,
        });

      case 'emissionMap':
        return Cesium.Material.fromType('EmissionMap', {
          image: options.image || '',
          emissionMap: options.emissionMap || '',
          channels: options.channels || 'rgb',
          repeat: options.repeat ? new Cesium.Cartesian2(options.repeat.x || 1, options.repeat.y || 1) : undefined,
        });

      case 'video':
        return Cesium.Material.fromType('Video', {
          video: options.video || options.videoUrl || '',
          repeat: options.repeat ? new Cesium.Cartesian2(options.repeat.x || 1, options.repeat.y || 1) : undefined,
        });

      default:
        console.warn(`[CesiumMaterialsUtils] Unknown material type: ${type}`);
        return Cesium.Material.fromType('Color', {
          color: Cesium.Color.WHITE,
        });
    }
  }

  /**
   * Create a material property (for time-varying materials)
   */
  static createMaterialProperty(config: MaterialConfig): Cesium.MaterialProperty {
    const material = this.createMaterial(config);
    return new Cesium.ConstantProperty(material) as any;
  }

  /**
   * Create a color material
   */
  static createColorMaterial(color: string | Cesium.Color): Cesium.Material {
    const cesiumColor = typeof color === 'string' 
      ? Cesium.Color.fromCssColorString(color) 
      : color;
    return Cesium.Material.fromType('Color', { color: cesiumColor });
  }

  /**
   * Create an image material
   */
  static createImageMaterial(imageUrl: string, repeat?: { x: number; y: number }): Cesium.Material {
    return Cesium.Material.fromType('Image', {
      image: imageUrl,
      repeat: repeat ? new Cesium.Cartesian2(repeat.x, repeat.y) : undefined,
    });
  }

  /**
   * Create a grid material
   */
  static createGridMaterial(color?: string, cellAlpha?: number): Cesium.Material {
    return Cesium.Material.fromType('Grid', {
      color: color ? Cesium.Color.fromCssColorString(color) : Cesium.Color.YELLOW,
      cellAlpha: cellAlpha !== undefined ? cellAlpha : 0.2,
    });
  }

  /**
   * Create a stripe material
   */
  static createStripeMaterial(evenColor?: string, oddColor?: string, repeat?: number): Cesium.Material {
    return Cesium.Material.fromType('Stripe', {
      evenColor: evenColor ? Cesium.Color.fromCssColorString(evenColor) : Cesium.Color.WHITE,
      oddColor: oddColor ? Cesium.Color.fromCssColorString(oddColor) : Cesium.Color.BLACK,
      repeat: repeat || 1.0,
    });
  }

  /**
   * Create a checkerboard material
   */
  static createCheckerboardMaterial(evenColor?: string, oddColor?: string, repeat?: { x: number; y: number }): Cesium.Material {
    return Cesium.Material.fromType('Checkerboard', {
      evenColor: evenColor ? Cesium.Color.fromCssColorString(evenColor) : Cesium.Color.WHITE,
      oddColor: oddColor ? Cesium.Color.fromCssColorString(oddColor) : Cesium.Color.BLACK,
      repeat: repeat ? new Cesium.Cartesian2(repeat.x, repeat.y) : undefined,
    });
  }

  /**
   * Create a polyline glow material
   */
  static createPolylineGlowMaterial(color?: string, glowPower?: number): Cesium.Material {
    return Cesium.Material.fromType('PolylineGlow', {
      color: color ? Cesium.Color.fromCssColorString(color) : Cesium.Color.YELLOW,
      glowPower: glowPower || 0.25,
    });
  }

  /**
   * Create a water material
   */
  static createWaterMaterial(options?: {
    baseWaterColor?: string;
    blendColor?: string;
    frequency?: number;
    animationSpeed?: number;
    amplitude?: number;
  }): Cesium.Material {
    return Cesium.Material.fromType('Water', {
      baseWaterColor: options?.baseWaterColor 
        ? Cesium.Color.fromCssColorString(options.baseWaterColor) 
        : new Cesium.Color(0.2, 0.3, 0.6, 1.0),
      blendColor: options?.blendColor 
        ? Cesium.Color.fromCssColorString(options.blendColor) 
        : new Cesium.Color(0.0, 0.1, 0.2, 1.0),
      frequency: options?.frequency || 1000.0,
      animationSpeed: options?.animationSpeed || 0.03,
      amplitude: options?.amplitude || 10.0,
    });
  }

  /**
   * Create a video material
   */
  static createVideoMaterial(
    videoUrl: string | HTMLVideoElement,
    options?: {
      repeat?: { x: number; y: number };
    }
  ): Cesium.Material {
    return Cesium.Material.fromType('Video', {
      video: videoUrl,
      repeat: options?.repeat ? new Cesium.Cartesian2(options.repeat.x || 1, options.repeat.y || 1) : undefined,
    });
  }
}

