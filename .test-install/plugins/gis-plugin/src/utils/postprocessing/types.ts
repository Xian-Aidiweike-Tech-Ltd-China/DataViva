export interface PostProcessingConfig {
  type:
    | 'bloom'
    | 'ambientOcclusion'
    | 'silhouette'
    | 'edgeDetection'
    | 'motionBlur'
    | 'depthOfField'
    | 'fxaa'
    | 'taa'
    | 'smaa'
    | 'chromaticAberration'
    | 'vignette'
    | 'colorCorrection'
    | 'lensFlare'
    | 'godRays';
  enabled?: boolean;
  options?: any;
}
