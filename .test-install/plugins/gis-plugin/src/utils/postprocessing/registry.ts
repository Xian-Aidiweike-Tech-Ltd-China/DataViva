import type * as Cesium from 'cesium';
import type { PostProcessingConfig } from './types';
import {
  createAmbientOcclusionEffect,
  createBloomEffect,
  createChromaticAberrationEffect,
  createColorCorrectionEffect,
  createDepthOfFieldEffect,
  createEdgeDetectionEffect,
  createFXAAEffect,
  createGodRaysEffect,
  createLensFlareEffect,
  createMotionBlurEffect,
  createSilhouetteEffect,
  createSMAAEffect,
  createTAAEffect,
  createVignetteEffect
} from './effects';

export type StageFactory = (options: any) => Cesium.PostProcessStage | null;

export function createStage(type: PostProcessingConfig['type'], options: any): Cesium.PostProcessStage | null {
  switch (type) {
    case 'bloom':
      return createBloomEffect(options);
    case 'ambientOcclusion':
      return createAmbientOcclusionEffect(options);
    case 'silhouette':
      return createSilhouetteEffect(options);
    case 'edgeDetection':
      return createEdgeDetectionEffect(options);
    case 'motionBlur':
      return createMotionBlurEffect(options);
    case 'depthOfField':
      return createDepthOfFieldEffect(options);
    case 'fxaa':
      return createFXAAEffect();
    case 'taa':
      return createTAAEffect(options);
    case 'smaa':
      return createSMAAEffect();
    case 'chromaticAberration':
      return createChromaticAberrationEffect(options);
    case 'vignette':
      return createVignetteEffect(options);
    case 'colorCorrection':
      return createColorCorrectionEffect(options);
    case 'lensFlare':
      return createLensFlareEffect(options);
    case 'godRays':
      return createGodRaysEffect(options);
    default:
      return null;
  }
}
