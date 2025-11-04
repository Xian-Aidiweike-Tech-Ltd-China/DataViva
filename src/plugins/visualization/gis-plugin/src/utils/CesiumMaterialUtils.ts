import type * as Cesium from 'cesium';

/**
 * Material configuration interface
 */
export interface MaterialConfig {
  type?: string;
  color?: string;
  image?: string;
  imageUrl?: string;
  repeat?: { x?: number; y?: number };
  grid?: {
    color?: string;
    cellAlpha?: number;
    lineCount?: { x?: number; y?: number };
    lineThickness?: { x?: number; y?: number };
    lineOffset?: { x?: number; y?: number };
  };
  stripe?: {
    orientation?: 'horizontal' | 'vertical';
    evenColor?: string;
    oddColor?: string;
    repeat?: number;
    offset?: number;
  };
  checkerboard?: {
    evenColor?: string;
    oddColor?: string;
    repeat?: { x?: number; y?: number };
  };
  dot?: {
    color?: string;
    gapColor?: string;
    gap?: number;
    dotSize?: number;
  };
  polylineGlow?: {
    color?: string;
    glowPower?: number;
    taperPower?: number;
  };
  polylineOutline?: {
    color?: string;
    outlineColor?: string;
    outlineWidth?: number;
  };
  polylineArrow?: {
    color?: string;
  };
  polylineDash?: {
    color?: string;
    gapColor?: string;
    dashLength?: number;
    dashPattern?: number;
  };
  fade?: {
    fadeInColor?: string;
    fadeOutColor?: string;
    fadeInTime?: number;
    fadeOutTime?: number;
    fadeInRate?: number;
    fadeOutRate?: number;
    repeat?: number;
  };
  water?: {
    baseWaterColor?: string;
    blendColor?: string;
    specularMap?: string;
    normalMap?: string;
    frequency?: number;
    animationSpeed?: number;
    amplitude?: number;
    specularIntensity?: number;
  };
  rimLighting?: {
    color?: string;
    rimColor?: string;
    rimWidth?: number;
    fadePower?: number;
  };
  elevationGradient?: {
    colors?: Array<{ color: string; height: number }>;
    alpha?: number;
    minHeight?: number;
    maxHeight?: number;
  };
  normal?: {
    normalMap?: string;
    repeat?: { x?: number; y?: number };
  };
  opacity?: number;
}

/**
 * Utility class for creating Cesium materials from configuration
 */
export class CesiumMaterialUtils {
  /**
   * Create a Cesium material from configuration
   */
  static createMaterial(cesium: typeof Cesium, config: MaterialConfig): any {
    if (!config || !config.type || config.type === 'color' || !config.type) {
      // Default to ColorMaterial
      const color = config.color || '#ffffff';
      const opacity = config.opacity !== undefined ? config.opacity : 1.0;
      return cesium.ColorMaterialProperty.fromColor(
        cesium.Color.fromCssColorString(color).withAlpha(opacity)
      );
    }

    switch (config.type.toLowerCase()) {
      case 'image':
        if (config.image || config.imageUrl) {
          return new cesium.ImageMaterialProperty({
            image: config.image || config.imageUrl,
            repeat: config.repeat 
              ? new cesium.Cartesian2(config.repeat.x || 1.0, config.repeat.y || 1.0)
              : undefined
          });
        }
        break;

      case 'grid':
        return new cesium.GridMaterialProperty({
          color: config.color ? cesium.Color.fromCssColorString(config.color) : cesium.Color.WHITE,
          cellAlpha: config.grid?.cellAlpha !== undefined ? config.grid.cellAlpha : 0.2,
          lineCount: config.grid?.lineCount
            ? new cesium.Cartesian2(config.grid.lineCount.x || 8, config.grid.lineCount.y || 8)
            : undefined,
          lineThickness: config.grid?.lineThickness
            ? new cesium.Cartesian2(config.grid.lineThickness.x || 1.0, config.grid.lineThickness.y || 1.0)
            : undefined,
          lineOffset: config.grid?.lineOffset
            ? new cesium.Cartesian2(config.grid.lineOffset.x || 0.0, config.grid.lineOffset.y || 0.0)
            : undefined
        });

      case 'stripe':
        return new cesium.StripeMaterialProperty({
          orientation: config.stripe?.orientation === 'vertical' 
            ? cesium.StripeOrientation.VERTICAL 
            : cesium.StripeOrientation.HORIZONTAL,
          evenColor: config.stripe?.evenColor 
            ? cesium.Color.fromCssColorString(config.stripe.evenColor)
            : cesium.Color.WHITE,
          oddColor: config.stripe?.oddColor 
            ? cesium.Color.fromCssColorString(config.stripe.oddColor)
            : cesium.Color.BLACK,
          repeat: config.stripe?.repeat !== undefined ? config.stripe.repeat : 1.0,
          offset: config.stripe?.offset !== undefined ? config.stripe.offset : 0.0
        });

      case 'checkerboard':
        return new cesium.CheckerboardMaterialProperty({
          evenColor: config.checkerboard?.evenColor 
            ? cesium.Color.fromCssColorString(config.checkerboard.evenColor)
            : cesium.Color.WHITE,
          oddColor: config.checkerboard?.oddColor 
            ? cesium.Color.fromCssColorString(config.checkerboard.oddColor)
            : cesium.Color.BLACK,
          repeat: config.checkerboard?.repeat
            ? new cesium.Cartesian2(config.checkerboard.repeat.x || 2.0, config.checkerboard.repeat.y || 2.0)
            : undefined
        });

      case 'dot':
        return new cesium.DotMaterialProperty({
          color: config.color 
            ? cesium.Color.fromCssColorString(config.color)
            : cesium.Color.WHITE,
          gapColor: config.dot?.gapColor 
            ? cesium.Color.fromCssColorString(config.dot.gapColor)
            : cesium.Color.TRANSPARENT,
          gap: config.dot?.gap !== undefined ? config.dot.gap : 0.2,
          dotSize: config.dot?.dotSize !== undefined ? config.dot.dotSize : 2.0
        });

      case 'polylineglow':
        return new cesium.PolylineGlowMaterialProperty({
          color: config.color 
            ? cesium.Color.fromCssColorString(config.color)
            : cesium.Color.YELLOW,
          glowPower: config.polylineGlow?.glowPower !== undefined ? config.polylineGlow.glowPower : 0.25,
          taperPower: config.polylineGlow?.taperPower !== undefined ? config.polylineGlow.taperPower : 1.0
        });

      case 'polylineoutline':
        return new cesium.PolylineOutlineMaterialProperty({
          color: config.color 
            ? cesium.Color.fromCssColorString(config.color)
            : cesium.Color.WHITE,
          outlineColor: config.polylineOutline?.outlineColor 
            ? cesium.Color.fromCssColorString(config.polylineOutline.outlineColor)
            : cesium.Color.BLACK,
          outlineWidth: config.polylineOutline?.outlineWidth !== undefined ? config.polylineOutline.outlineWidth : 1.0
        });

      case 'polylinearrow':
        return new cesium.PolylineArrowMaterialProperty({
          color: config.color 
            ? cesium.Color.fromCssColorString(config.color)
            : cesium.Color.WHITE
        });

      case 'polylinedash':
        return new cesium.PolylineDashMaterialProperty({
          color: config.color 
            ? cesium.Color.fromCssColorString(config.color)
            : cesium.Color.WHITE,
          gapColor: config.polylineDash?.gapColor 
            ? cesium.Color.fromCssColorString(config.polylineDash.gapColor)
            : cesium.Color.TRANSPARENT,
          dashLength: config.polylineDash?.dashLength !== undefined ? config.polylineDash.dashLength : 16.0,
          dashPattern: config.polylineDash?.dashPattern !== undefined ? config.polylineDash.dashPattern : 255.0
        });

      case 'fade':
        return new cesium.FadeMaterialProperty({
          fadeInColor: config.fade?.fadeInColor 
            ? cesium.Color.fromCssColorString(config.fade.fadeInColor)
            : cesium.Color.WHITE,
          fadeOutColor: config.fade?.fadeOutColor 
            ? cesium.Color.fromCssColorString(config.fade.fadeOutColor)
            : cesium.Color.TRANSPARENT,
          fadeInTime: config.fade?.fadeInTime !== undefined ? config.fade.fadeInTime : 1.0,
          fadeOutTime: config.fade?.fadeOutTime !== undefined ? config.fade.fadeOutTime : 1.0,
          fadeInRate: config.fade?.fadeInRate !== undefined ? config.fade.fadeInRate : 1.0,
          fadeOutRate: config.fade?.fadeOutRate !== undefined ? config.fade.fadeOutRate : 1.0,
          repeat: config.fade?.repeat !== undefined ? config.fade.repeat : 1.0
        });

      case 'water':
        return new cesium.WaterMaterialProperty({
          baseWaterColor: config.water?.baseWaterColor 
            ? cesium.Color.fromCssColorString(config.water.baseWaterColor)
            : cesium.Color.AQUA,
          blendColor: config.water?.blendColor 
            ? cesium.Color.fromCssColorString(config.water.blendColor)
            : cesium.Color.NAVY,
          specularMap: config.water?.specularMap,
          normalMap: config.water?.normalMap,
          frequency: config.water?.frequency !== undefined ? config.water.frequency : 1000.0,
          animationSpeed: config.water?.animationSpeed !== undefined ? config.water.animationSpeed : 0.03,
          amplitude: config.water?.amplitude !== undefined ? config.water.amplitude : 10.0,
          specularIntensity: config.water?.specularIntensity !== undefined ? config.water.specularIntensity : 0.5
        });

      case 'rimlighting':
        return new cesium.RimLightingMaterialProperty({
          color: config.color 
            ? cesium.Color.fromCssColorString(config.color)
            : cesium.Color.WHITE,
          rimColor: config.rimLighting?.rimColor 
            ? cesium.Color.fromCssColorString(config.rimLighting.rimColor)
            : cesium.Color.BLUE,
          rimWidth: config.rimLighting?.rimWidth !== undefined ? config.rimLighting.rimWidth : 0.5,
          fadePower: config.rimLighting?.fadePower !== undefined ? config.rimLighting.fadePower : 1.0
        });

      case 'elevationgradient':
        if (config.elevationGradient?.colors && Array.isArray(config.elevationGradient.colors)) {
          const colors = config.elevationGradient.colors.map((c: any) => 
            cesium.Color.fromCssColorString(c.color)
          );
          const heights = config.elevationGradient.colors.map((c: any) => c.height);
          
          return new cesium.ElevationGradientMaterialProperty({
            colors: colors,
            heights: heights,
            alpha: config.elevationGradient.alpha !== undefined ? config.elevationGradient.alpha : 1.0,
            minHeight: config.elevationGradient.minHeight !== undefined ? config.elevationGradient.minHeight : 0.0,
            maxHeight: config.elevationGradient.maxHeight !== undefined ? config.elevationGradient.maxHeight : 1000.0
          });
        }
        break;

      case 'normal':
        if (config.normal?.normalMap) {
          return new cesium.NormalMaterialProperty({
            normalMap: config.normal.normalMap,
            repeat: config.normal.repeat
              ? new cesium.Cartesian2(config.normal.repeat.x || 1.0, config.normal.repeat.y || 1.0)
              : undefined
          });
        }
        break;
    }

    // Fallback to ColorMaterial
    const color = config.color || '#ffffff';
    const opacity = config.opacity !== undefined ? config.opacity : 1.0;
    return cesium.ColorMaterialProperty.fromColor(
      cesium.Color.fromCssColorString(color).withAlpha(opacity)
    );
  }

  /**
   * Create material from simple color string (backward compatibility)
   */
  static createMaterialFromColor(cesium: typeof Cesium, color: string, opacity?: number): any {
    const cesiumColor = cesium.Color.fromCssColorString(color);
    const finalOpacity = opacity !== undefined ? opacity : 1.0;
    return cesiumColor.withAlpha(finalOpacity);
  }
}

