/**
 * Texture loading and management for Three.js scene builder
 */

import * as THREE from 'three';

// Texture cache for loaded textures
const textureCache = new Map<string, THREE.Texture>();

/**
 * Parse color from various formats
 */
export function parseColor(color: string | number | undefined): THREE.Color {
  if (!color) return new THREE.Color(0xffffff);
  if (typeof color === 'string') {
    return new THREE.Color(color);
  }
  return new THREE.Color(color);
}

/**
 * Apply texture settings from JSON
 */
function applyTextureSettings(texture: THREE.Texture, textureDef: any): void {
  if (textureDef.repeat) {
    texture.repeat.set(textureDef.repeat.x || 1, textureDef.repeat.y || 1);
  }
  if (textureDef.offset) {
    texture.offset.set(textureDef.offset.x || 0, textureDef.offset.y || 0);
  }
  if (textureDef.wrapS) {
    texture.wrapS = THREE[textureDef.wrapS as keyof typeof THREE] as THREE.Wrapping;
  }
  if (textureDef.wrapT) {
    texture.wrapT = THREE[textureDef.wrapT as keyof typeof THREE] as THREE.Wrapping;
  }
  if (textureDef.flipY !== undefined) {
    texture.flipY = textureDef.flipY;
  }
  if (textureDef.minFilter) {
    texture.minFilter = THREE[textureDef.minFilter as keyof typeof THREE] as THREE.TextureFilter;
  }
  if (textureDef.magFilter) {
    // @ts-ignore - TextureFilter may not match MagnificationTextureFilter
    texture.magFilter = THREE[textureDef.magFilter as keyof typeof THREE] as any;
  }
  if (textureDef.anisotropy) {
    texture.anisotropy = textureDef.anisotropy;
  }
}

/**
 * Load texture from JSON definition
 */
export async function loadTexture(textureDef: any): Promise<THREE.Texture | null> {
  if (!textureDef) return null;

  const cacheKey = JSON.stringify(textureDef);
  if (textureCache.has(cacheKey)) {
    return textureCache.get(cacheKey)!;
  }

  try {
    let texture: THREE.Texture | null = null;

    if (textureDef.type === 'image' || !textureDef.type) {
      const loader = new THREE.TextureLoader();
      texture = await new Promise<THREE.Texture>((resolve, reject) => {
        loader.load(
          textureDef.url,
          (tex) => {
            applyTextureSettings(tex, textureDef);
            resolve(tex);
          },
          undefined,
          reject
        );
      });
    } else if (textureDef.type === 'video') {
      const video = document.createElement('video');
      video.src = textureDef.url;
      video.autoplay = textureDef.autoplay !== false;
      video.loop = textureDef.loop !== false;
      video.muted = textureDef.muted !== false;
      video.play();
      texture = new THREE.VideoTexture(video);
      applyTextureSettings(texture, textureDef);
    } else if (textureDef.type === 'cube') {
      const loader = new THREE.CubeTextureLoader();
      texture = loader.load(textureDef.urls);
      applyTextureSettings(texture, textureDef);
    } else if (textureDef.type === 'hdr') {
      // HDR requires RGBELoader - would need to import it
      console.warn('[json-to-threejs-scene] HDR textures require RGBELoader - not implemented yet');
      return null;
    } else if (textureDef.type === 'exr') {
      // EXR requires EXRLoader - would need to import it
      console.warn('[json-to-threejs-scene] EXR textures require EXRLoader - not implemented yet');
      return null;
    } else if (textureDef.type === 'canvas') {
      const canvas = document.getElementById(textureDef.canvasId) as HTMLCanvasElement;
      if (canvas) {
        texture = new THREE.CanvasTexture(canvas);
        applyTextureSettings(texture, textureDef);
      }
    } else if (textureDef.type === 'data') {
      const data = new Uint8Array(textureDef.data);
      texture = new THREE.DataTexture(data, textureDef.width, textureDef.height);
      applyTextureSettings(texture, textureDef);
    }

    if (texture) {
      textureCache.set(cacheKey, texture);
    }

    return texture;
  } catch (error) {
    console.error('[json-to-threejs-scene] Failed to load texture:', error);
    return null;
  }
}

/**
 * Clear texture cache
 */
export function clearTextureCache(): void {
  textureCache.forEach(texture => texture.dispose());
  textureCache.clear();
}


