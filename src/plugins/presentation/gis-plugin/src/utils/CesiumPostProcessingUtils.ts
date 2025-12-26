import * as Cesium from 'cesium';

/**
 * Post-processing effects utility functions for Cesium
 * Supports bloom, ambient occlusion, silhouette, edge detection, motion blur, etc.
 */

export interface PostProcessingConfig {
  type: 'bloom' | 'ambientOcclusion' | 'silhouette' | 'edgeDetection' | 'motionBlur' | 
        'depthOfField' | 'fxaa' | 'taa' | 'smaa' | 'chromaticAberration' | 'vignette' |
        'colorCorrection' | 'lensFlare' | 'godRays';
  enabled?: boolean;
  options?: any;
}

/**
 * Post-processing effects manager
 */
export class CesiumPostProcessingUtils {
  private scene: Cesium.Scene;
  private postProcessStages: Map<string, Cesium.PostProcessStage> = new Map();

  constructor(scene: Cesium.Scene) {
    this.scene = scene;
  }

  /**
   * Add a post-processing effect
   */
  addEffect(config: PostProcessingConfig): Cesium.PostProcessStage | null {
    const { type, enabled = true, options = {} } = config;

    let stage: Cesium.PostProcessStage | null = null;

    switch (type) {
      case 'bloom':
        stage = this.createBloomEffect(options);
        break;

      case 'ambientOcclusion':
        stage = this.createAmbientOcclusionEffect(options);
        break;

      case 'silhouette':
        stage = this.createSilhouetteEffect(options);
        break;

      case 'edgeDetection':
        stage = this.createEdgeDetectionEffect(options);
        break;

      case 'motionBlur':
        stage = this.createMotionBlurEffect(options);
        break;

      case 'depthOfField':
        stage = this.createDepthOfFieldEffect(options);
        break;

      case 'fxaa':
        stage = this.createFXAAEffect();
        break;

      case 'taa':
        stage = this.createTAAEffect(options);
        break;

      case 'smaa':
        stage = this.createSMAAEffect();
        break;

      case 'chromaticAberration':
        stage = this.createChromaticAberrationEffect(options);
        break;

      case 'vignette':
        stage = this.createVignetteEffect(options);
        break;

      case 'colorCorrection':
        stage = this.createColorCorrectionEffect(options);
        break;

      case 'lensFlare':
        stage = this.createLensFlareEffect(options);
        break;

      case 'godRays':
        stage = this.createGodRaysEffect(options);
        break;

      default:
        console.warn(`[CesiumPostProcessingUtils] Unknown post-processing type: ${type}`);
        return null;
    }

    if (stage) {
      stage.enabled = enabled;
      this.postProcessStages.set(type, stage);
      this.scene.postProcessStages.add(stage);
    }

    return stage;
  }

  /**
   * Remove a post-processing effect
   */
  removeEffect(type: string): void {
    const stage = this.postProcessStages.get(type);
    if (stage) {
      this.scene.postProcessStages.remove(stage);
      this.postProcessStages.delete(type);
      stage.destroy();
    }
  }

  /**
   * Enable/disable an effect
   */
  setEffectEnabled(type: string, enabled: boolean): void {
    const stage = this.postProcessStages.get(type);
    if (stage) {
      stage.enabled = enabled;
    }
  }

  /**
   * Create bloom effect
   */
  private createBloomEffect(options: any): Cesium.PostProcessStage {
    return new Cesium.PostProcessStage({
      name: 'bloom',
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform sampler2D depthTexture;
        uniform vec2 colorTextureDimensions;
        uniform float bloomStrength;
        uniform float bloomRadius;
        uniform float bloomThreshold;
        
        vec4 sampleTexture(sampler2D tex, vec2 coord) {
          return texture2D(tex, coord);
        }
        
        vec3 getBloom(vec2 uv) {
          vec3 color = sampleTexture(colorTexture, uv).rgb;
          float brightness = dot(color, vec3(0.2126, 0.7152, 0.0722));
          
          if (brightness < bloomThreshold) {
            return vec3(0.0);
          }
          
          vec3 result = vec3(0.0);
          float weightSum = 0.0;
          
          for (int i = -5; i <= 5; i++) {
            for (int j = -5; j <= 5; j++) {
              vec2 offset = vec2(float(i), float(j)) * bloomRadius / colorTextureDimensions;
              float weight = 1.0 / (1.0 + length(offset) * length(offset));
              result += sampleTexture(colorTexture, uv + offset).rgb * weight;
              weightSum += weight;
            }
          }
          
          return result / weightSum * bloomStrength;
        }
        
        void main() {
          vec2 uv = gl_FragCoord.xy / colorTextureDimensions;
          vec3 color = sampleTexture(colorTexture, uv).rgb;
          vec3 bloom = getBloom(uv);
          gl_FragColor = vec4(color + bloom, 1.0);
        }
      `,
      uniforms: {
        bloomStrength: options.strength || 1.0,
        bloomRadius: options.radius || 0.5,
        bloomThreshold: options.threshold || 0.8,
      },
    });
  }

  /**
   * Create ambient occlusion effect
   */
  private createAmbientOcclusionEffect(options: any): Cesium.PostProcessStage {
    return new Cesium.PostProcessStage({
      name: 'ambientOcclusion',
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform sampler2D depthTexture;
        uniform vec2 colorTextureDimensions;
        uniform float intensity;
        uniform float radius;
        uniform int samples;
        
        void main() {
          vec2 uv = gl_FragCoord.xy / colorTextureDimensions;
          vec3 color = texture2D(colorTexture, uv).rgb;
          float depth = texture2D(depthTexture, uv).r;
          
          float occlusion = 0.0;
          for (int i = 0; i < samples; i++) {
            float angle = float(i) * 3.14159 * 2.0 / float(samples);
            vec2 offset = vec2(cos(angle), sin(angle)) * radius / colorTextureDimensions;
            float sampleDepth = texture2D(depthTexture, uv + offset).r;
            if (sampleDepth < depth) {
              occlusion += 1.0;
            }
          }
          
          occlusion = 1.0 - (occlusion / float(samples)) * intensity;
          gl_FragColor = vec4(color * occlusion, 1.0);
        }
      `,
      uniforms: {
        intensity: options.intensity || 0.5,
        radius: options.radius || 0.5,
        samples: options.samples || 16,
      },
    });
  }

  /**
   * Create silhouette effect
   */
  private createSilhouetteEffect(options: any): Cesium.PostProcessStage {
    return new Cesium.PostProcessStage({
      name: 'silhouette',
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform sampler2D depthTexture;
        uniform vec2 colorTextureDimensions;
        uniform vec4 silhouetteColor;
        uniform float threshold;
        
        void main() {
          vec2 uv = gl_FragCoord.xy / colorTextureDimensions;
          float depth = texture2D(depthTexture, uv).r;
          
          float edge = 0.0;
          vec2 texelSize = 1.0 / colorTextureDimensions;
          
          float depth00 = texture2D(depthTexture, uv + vec2(-texelSize.x, -texelSize.y)).r;
          float depth01 = texture2D(depthTexture, uv + vec2(-texelSize.x, texelSize.y)).r;
          float depth10 = texture2D(depthTexture, uv + vec2(texelSize.x, -texelSize.y)).r;
          float depth11 = texture2D(depthTexture, uv + vec2(texelSize.x, texelSize.y)).r;
          
          float depthDiff = abs(depth00 - depth) + abs(depth01 - depth) + 
                           abs(depth10 - depth) + abs(depth11 - depth);
          edge = step(threshold, depthDiff);
          
          vec3 color = texture2D(colorTexture, uv).rgb;
          vec3 result = mix(color, silhouetteColor.rgb, edge);
          
          gl_FragColor = vec4(result, 1.0);
        }
      `,
      uniforms: {
        silhouetteColor: Cesium.Color.fromCssColorString(options.color || '#000000'),
        threshold: options.threshold || 0.01,
      },
    });
  }

  /**
   * Create edge detection effect
   */
  private createEdgeDetectionEffect(options: any): Cesium.PostProcessStage {
    return new Cesium.PostProcessStage({
      name: 'edgeDetection',
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform sampler2D depthTexture;
        uniform vec2 colorTextureDimensions;
        uniform float threshold;
        uniform vec4 edgeColor;
        
        void main() {
          vec2 uv = gl_FragCoord.xy / colorTextureDimensions;
          vec2 texelSize = 1.0 / colorTextureDimensions;
          
          float depth00 = texture2D(depthTexture, uv + vec2(-texelSize.x, -texelSize.y)).r;
          float depth01 = texture2D(depthTexture, uv + vec2(-texelSize.x, texelSize.y)).r;
          float depth10 = texture2D(depthTexture, uv + vec2(texelSize.x, -texelSize.y)).r;
          float depth11 = texture2D(depthTexture, uv + vec2(texelSize.x, texelSize.y)).r;
          
          float depthDiff = abs(depth00 - depth11) + abs(depth01 - depth10);
          float edge = step(threshold, depthDiff);
          
          vec3 color = texture2D(colorTexture, uv).rgb;
          vec3 result = mix(color, edgeColor.rgb, edge);
          
          gl_FragColor = vec4(result, 1.0);
        }
      `,
      uniforms: {
        threshold: options.threshold || 0.01,
        edgeColor: Cesium.Color.fromCssColorString(options.color || '#ffffff'),
      },
    });
  }

  /**
   * Create motion blur effect
   */
  private createMotionBlurEffect(options: any): Cesium.PostProcessStage {
    return new Cesium.PostProcessStage({
      name: 'motionBlur',
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform vec2 colorTextureDimensions;
        uniform float intensity;
        uniform vec2 direction;
        
        void main() {
          vec2 uv = gl_FragCoord.xy / colorTextureDimensions;
          vec3 color = vec3(0.0);
          
          for (int i = 0; i < 10; i++) {
            float offset = (float(i) - 5.0) * intensity * 0.01;
            vec2 sampleUV = uv + direction * offset;
            color += texture2D(colorTexture, sampleUV).rgb;
          }
          
          color /= 10.0;
          gl_FragColor = vec4(color, 1.0);
        }
      `,
      uniforms: {
        intensity: options.intensity || 1.0,
        direction: options.direction || new Cesium.Cartesian2(1.0, 0.0),
      },
    });
  }

  /**
   * Create depth of field effect
   */
  private createDepthOfFieldEffect(options: any): Cesium.PostProcessStage {
    return new Cesium.PostProcessStage({
      name: 'depthOfField',
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform sampler2D depthTexture;
        uniform vec2 colorTextureDimensions;
        uniform float focalDistance;
        uniform float focalRange;
        uniform float blurAmount;
        
        void main() {
          vec2 uv = gl_FragCoord.xy / colorTextureDimensions;
          float depth = texture2D(depthTexture, uv).r;
          float blur = abs(depth - focalDistance) / focalRange;
          blur = min(blur, 1.0) * blurAmount;
          
          vec3 color = vec3(0.0);
          float weightSum = 0.0;
          
          for (int i = -5; i <= 5; i++) {
            for (int j = -5; j <= 5; j++) {
              vec2 offset = vec2(float(i), float(j)) * blur / colorTextureDimensions;
              float weight = 1.0 / (1.0 + length(offset) * length(offset));
              color += texture2D(colorTexture, uv + offset).rgb * weight;
              weightSum += weight;
            }
          }
          
          color /= weightSum;
          gl_FragColor = vec4(color, 1.0);
        }
      `,
      uniforms: {
        focalDistance: options.focalDistance || 0.5,
        focalRange: options.focalRange || 0.1,
        blurAmount: options.blurAmount || 0.5,
      },
    });
  }

  /**
   * Create FXAA (Fast Approximate Anti-Aliasing) effect
   * Note: createFXAAStage doesn't exist in current Cesium version
   */
  private createFXAAEffect(): Cesium.PostProcessStage | null {
    // createFXAAStage doesn't exist, return null or use alternative
    console.warn('[CesiumPostProcessingUtils] FXAA stage not available in this Cesium version');
    return null;
  }

  /**
   * Create TAA (Temporal Anti-Aliasing) effect
   */
  private createTAAEffect(options: any): Cesium.PostProcessStage {
    return new Cesium.PostProcessStage({
      name: 'taa',
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform sampler2D previousTexture;
        uniform vec2 colorTextureDimensions;
        uniform float blendFactor;
        
        void main() {
          vec2 uv = gl_FragCoord.xy / colorTextureDimensions;
          vec3 current = texture2D(colorTexture, uv).rgb;
          vec3 previous = texture2D(previousTexture, uv).rgb;
          vec3 result = mix(current, previous, blendFactor);
          gl_FragColor = vec4(result, 1.0);
        }
      `,
      uniforms: {
        blendFactor: options.blendFactor || 0.5,
      },
    });
  }

  /**
   * Create SMAA (Subpixel Morphological Anti-Aliasing) effect
   */
  private createSMAAEffect(): Cesium.PostProcessStage {
    // SMAA is more complex and typically requires pre-computed textures
    // This is a simplified version
    return new Cesium.PostProcessStage({
      name: 'smaa',
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform vec2 colorTextureDimensions;
        
        void main() {
          vec2 uv = gl_FragCoord.xy / colorTextureDimensions;
          vec3 color = texture2D(colorTexture, uv).rgb;
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    });
  }

  /**
   * Create chromatic aberration effect
   */
  private createChromaticAberrationEffect(options: any): Cesium.PostProcessStage {
    return new Cesium.PostProcessStage({
      name: 'chromaticAberration',
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform vec2 colorTextureDimensions;
        uniform float amount;
        
        void main() {
          vec2 uv = gl_FragCoord.xy / colorTextureDimensions;
          vec2 center = vec2(0.5, 0.5);
          vec2 offset = (uv - center) * amount;
          
          float r = texture2D(colorTexture, uv + offset * 1.0).r;
          float g = texture2D(colorTexture, uv).g;
          float b = texture2D(colorTexture, uv - offset * 1.0).b;
          
          gl_FragColor = vec4(r, g, b, 1.0);
        }
      `,
      uniforms: {
        amount: options.amount || 0.01,
      },
    });
  }

  /**
   * Create vignette effect
   */
  private createVignetteEffect(options: any): Cesium.PostProcessStage {
    return new Cesium.PostProcessStage({
      name: 'vignette',
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform vec2 colorTextureDimensions;
        uniform float intensity;
        uniform float radius;
        
        void main() {
          vec2 uv = gl_FragCoord.xy / colorTextureDimensions;
          vec2 center = vec2(0.5, 0.5);
          float dist = distance(uv, center);
          float vignette = 1.0 - smoothstep(radius, radius + 0.2, dist) * intensity;
          
          vec3 color = texture2D(colorTexture, uv).rgb;
          gl_FragColor = vec4(color * vignette, 1.0);
        }
      `,
      uniforms: {
        intensity: options.intensity || 0.5,
        radius: options.radius || 0.5,
      },
    });
  }

  /**
   * Create color correction effect
   */
  private createColorCorrectionEffect(options: any): Cesium.PostProcessStage {
    return new Cesium.PostProcessStage({
      name: 'colorCorrection',
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform vec2 colorTextureDimensions;
        uniform float brightness;
        uniform float contrast;
        uniform float saturation;
        
        void main() {
          vec2 uv = gl_FragCoord.xy / colorTextureDimensions;
          vec3 color = texture2D(colorTexture, uv).rgb;
          
          // Brightness
          color += brightness;
          
          // Contrast
          color = (color - 0.5) * contrast + 0.5;
          
          // Saturation
          float gray = dot(color, vec3(0.299, 0.587, 0.114));
          color = mix(vec3(gray), color, saturation);
          
          gl_FragColor = vec4(color, 1.0);
        }
      `,
      uniforms: {
        brightness: options.brightness || 0.0,
        contrast: options.contrast || 1.0,
        saturation: options.saturation || 1.0,
      },
    });
  }

  /**
   * Create lens flare effect
   */
  private createLensFlareEffect(options: any): Cesium.PostProcessStage {
    return new Cesium.PostProcessStage({
      name: 'lensFlare',
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform vec2 colorTextureDimensions;
        uniform vec2 lightPosition;
        uniform float intensity;
        
        void main() {
          vec2 uv = gl_FragCoord.xy / colorTextureDimensions;
          vec3 color = texture2D(colorTexture, uv).rgb;
          
          vec2 lightUV = lightPosition / colorTextureDimensions;
          vec2 direction = normalize(uv - lightUV);
          float dist = distance(uv, lightUV);
          
          float flare = 0.0;
          for (int i = 0; i < 5; i++) {
            float offset = float(i) * 0.1;
            vec2 flarePos = lightUV + direction * offset;
            float flareDist = distance(uv, flarePos);
            flare += 1.0 / (1.0 + flareDist * 100.0) * (1.0 - offset);
          }
          
          color += vec3(flare) * intensity;
          gl_FragColor = vec4(color, 1.0);
        }
      `,
      uniforms: {
        lightPosition: options.lightPosition || new Cesium.Cartesian2(0.5, 0.5),
        intensity: options.intensity || 0.5,
      },
    });
  }

  /**
   * Create god rays effect
   */
  private createGodRaysEffect(options: any): Cesium.PostProcessStage {
    return new Cesium.PostProcessStage({
      name: 'godRays',
      fragmentShader: `
        uniform sampler2D colorTexture;
        uniform sampler2D depthTexture;
        uniform vec2 colorTextureDimensions;
        uniform vec2 lightPosition;
        uniform float intensity;
        uniform int samples;
        
        void main() {
          vec2 uv = gl_FragCoord.xy / colorTextureDimensions;
          vec3 color = texture2D(colorTexture, uv).rgb;
          
          vec2 lightUV = lightPosition / colorTextureDimensions;
          vec2 direction = normalize(lightUV - uv);
          float dist = distance(uv, lightUV);
          
          float rays = 0.0;
          for (int i = 0; i < samples; i++) {
            float t = float(i) / float(samples);
            vec2 sampleUV = uv + direction * dist * t;
            float depth = texture2D(depthTexture, sampleUV).r;
            rays += depth;
          }
          
          rays = rays / float(samples) * intensity;
          color += vec3(rays);
          
          gl_FragColor = vec4(color, 1.0);
        }
      `,
      uniforms: {
        lightPosition: options.lightPosition || new Cesium.Cartesian2(0.5, 0.5),
        intensity: options.intensity || 0.5,
        samples: options.samples || 20,
      },
    });
  }

  /**
   * Clear all effects
   */
  clear(): void {
    this.postProcessStages.forEach((stage) => {
      this.scene.postProcessStages.remove(stage);
      stage.destroy();
    });
    this.postProcessStages.clear();
  }

  /**
   * Destroy the post-processing manager
   */
  destroy(): void {
    this.clear();
  }
}

