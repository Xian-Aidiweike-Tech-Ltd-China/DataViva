/**
 * Object building for Three.js scene builder
 * 
 * Handles building Three.js objects from JSON definitions,
 * including groups, meshes, lines, points, and advanced features
 */

import * as THREE from 'three';
import type { ThreeJSObjectJSON } from './types';
import { buildGeometry } from './geometries';
import { buildMaterial } from './materials';

/**
 * Animation data stored on objects
 */
export interface ObjectAnimationData {
  type: 'simple' | 'keyframe';
  mixer?: THREE.AnimationMixer;
  actions?: THREE.AnimationAction[];
  config?: any;
  startTime?: number;
}

/**
 * Create animation clip from keyframe data
 */
function createAnimationClip(clipData: any, object: THREE.Object3D): THREE.AnimationClip | null {
  try {
    const tracks: THREE.KeyframeTrack[] = [];
    const duration = clipData.duration || 1.0;
    
    // Process tracks
    if (clipData.tracks && Array.isArray(clipData.tracks)) {
      for (const trackData of clipData.tracks) {
        if (!trackData.name || !trackData.times || !trackData.values) {
          continue;
        }
        
        // Create appropriate keyframe track based on property name
        let track: THREE.KeyframeTrack | null = null;
        
        if (trackData.name.includes('.position')) {
          track = new THREE.VectorKeyframeTrack(
            trackData.name,
            trackData.times,
            trackData.values,
            trackData.interpolation
          );
        } else if (trackData.name.includes('.quaternion') || trackData.name.includes('.rotation')) {
          track = new THREE.QuaternionKeyframeTrack(
            trackData.name,
            trackData.times,
            trackData.values,
            trackData.interpolation
          );
        } else if (trackData.name.includes('.scale')) {
          track = new THREE.VectorKeyframeTrack(
            trackData.name,
            trackData.times,
            trackData.values,
            trackData.interpolation
          );
        } else if (trackData.name.includes('.material.opacity')) {
          track = new THREE.NumberKeyframeTrack(
            trackData.name,
            trackData.times,
            trackData.values,
            trackData.interpolation
          );
        } else if (trackData.name.includes('.material.color')) {
          track = new THREE.ColorKeyframeTrack(
            trackData.name,
            trackData.times,
            trackData.values,
            trackData.interpolation
          );
        } else {
          // Generic track
          track = new THREE.KeyframeTrack(
            trackData.name,
            trackData.times,
            trackData.values,
            trackData.interpolation
          );
        }
        
        if (track) {
          tracks.push(track);
        }
      }
    }
    
    if (tracks.length === 0) {
      console.warn('[buildThreeJSObject] No valid tracks in animation clip');
      return null;
    }
    
    return new THREE.AnimationClip(clipData.name || 'clip', duration, tracks);
  } catch (error) {
    console.error('[buildThreeJSObject] Failed to create animation clip:', error);
    return null;
  }
}

/**
 * Setup keyframe animations using AnimationMixer
 */
function setupKeyframeAnimation(
  object: THREE.Object3D,
  animationConfig: any
): ObjectAnimationData | null {
  try {
    if (!animationConfig.clips || !Array.isArray(animationConfig.clips) || animationConfig.clips.length === 0) {
      console.warn('[buildThreeJSObject] Keyframe animation requires clips array');
      return null;
    }
    
    // Create animation mixer
    const mixer = new THREE.AnimationMixer(object);
    
    // Create and play animation clips
    const actions: THREE.AnimationAction[] = [];
    
    for (const clipData of animationConfig.clips) {
      const clip = createAnimationClip(clipData, object);
      if (!clip) {
        continue;
      }
      
      const action = mixer.clipAction(clip);
      
      // Configure action
      if (animationConfig.loop !== undefined) {
        action.setLoop(animationConfig.loop ? THREE.LoopRepeat : THREE.LoopOnce);
      }
      if (animationConfig.timeScale !== undefined) {
        action.timeScale = animationConfig.timeScale;
      }
      if (animationConfig.weight !== undefined) {
        action.weight = animationConfig.weight;
      }
      
      // Play action if enabled
      if (animationConfig.enabled !== false) {
        action.play();
      }
      
      actions.push(action);
    }
    
    return {
      type: 'keyframe',
      mixer,
      actions,
      config: animationConfig,
      startTime: Date.now()
    };
  } catch (error) {
    console.error('[buildThreeJSObject] Failed to setup keyframe animation:', error);
    return null;
  }
}

/**
 * Setup simple animations (rotation, position, scale)
 */
function setupSimpleAnimation(
  object: THREE.Object3D,
  animationConfig: any
): ObjectAnimationData | null {
  try {
    if (!animationConfig.enabled) {
      return null;
    }
    
    // Store animation config in userData for manual updates
    return {
      type: 'simple',
      config: {
        type: animationConfig.type || 'rotation',
        axis: animationConfig.axis || 'y',
        speed: animationConfig.speed || 1.0,
        amplitude: animationConfig.amplitude || 1.0,
        frequency: animationConfig.frequency || 1.0,
        enabled: true
      },
      startTime: Date.now()
    };
  } catch (error) {
    console.error('[buildThreeJSObject] Failed to setup simple animation:', error);
    return null;
  }
}

/**
 * Apply transformations to an object
 */
function applyTransformations(object: THREE.Object3D, json: ThreeJSObjectJSON): void {
  if (json.position) {
    object.position.set(json.position.x, json.position.y, json.position.z);
  }
  if (json.rotation) {
    object.rotation.set(
      json.rotation.x || 0,
      json.rotation.y || 0,
      json.rotation.z || 0,
      json.rotation.order || 'XYZ'
    );
  }
  if (json.scale) {
    if (typeof json.scale === 'number') {
      object.scale.set(json.scale, json.scale, json.scale);
    } else {
      object.scale.set(json.scale.x, json.scale.y, json.scale.z);
    }
  }
}

/**
 * Build a Three.js object from JSON definition
 */
export async function buildThreeJSObject(json: ThreeJSObjectJSON): Promise<THREE.Object3D> {
  // Handle groups
  if (json.type === 'group' || (!json.type && json.children)) {
    const group = new THREE.Group();
    if (json.children) {
      for (const childJson of json.children) {
        const child = await buildThreeJSObject(childJson);
        group.add(child);
      }
    }
    applyTransformations(group, json);
    if (json.visible !== undefined) group.visible = json.visible;
    if (json.userData) group.userData = json.userData;
    return group;
  }

  // Build geometry and material
  const geometry = buildGeometry(json.geometry);
  const material = await buildMaterial(json.material);

  // Create object based on type
  let object: THREE.Object3D;

  const objType = json.type || 'mesh';
  switch (objType) {
    case 'line':
      object = new THREE.Line(geometry, material as THREE.LineBasicMaterial);
      break;
    case 'points':
      object = new THREE.Points(geometry, material as THREE.PointsMaterial);
      break;
    case 'sprite':
      object = new THREE.Sprite(material as THREE.SpriteMaterial);
      break;
    case 'mesh':
    default:
      const mesh = new THREE.Mesh(geometry, material as THREE.MeshStandardMaterial);
      if (json.castShadow !== undefined) mesh.castShadow = json.castShadow;
      if (json.receiveShadow !== undefined) mesh.receiveShadow = json.receiveShadow;
      object = mesh;
      break;
  }

  // Apply transformations
  applyTransformations(object, json);

  // Apply other properties
  if (json.visible !== undefined) object.visible = json.visible;
  if (json.frustumCulled !== undefined) object.frustumCulled = json.frustumCulled;
  if (json.renderOrder !== undefined) object.renderOrder = json.renderOrder;
  if (json.userData) object.userData = json.userData;

  // Apply LOD if defined
  if (json.lod && json.lod.levels) {
    const lod = new THREE.LOD();
    for (const level of json.lod.levels) {
      const levelObject = await buildThreeJSObject(level.object);
      lod.addLevel(levelObject, level.distance || 0);
    }
    applyTransformations(lod, json);
    return lod;
  }

  // Apply clipping planes if defined
  if (json.clippingPlanes && json.clippingPlanes.length > 0) {
    const planes = json.clippingPlanes.map((plane: any) => 
      new THREE.Plane(
        new THREE.Vector3(plane.normal.x, plane.normal.y, plane.normal.z),
        plane.constant
      )
    );
    if (object instanceof THREE.Mesh) {
      object.material = (object.material as THREE.Material).clone();
      (object.material as any).clippingPlanes = planes;
      (object.material as any).clipShadows = true;
    }
  }

  // Setup animations if defined
  if (json.animation) {
    // Initialize userData if needed
    if (!object.userData) {
      object.userData = {};
    }
    
    // Check if it's a keyframe animation (has clips property)
    if (json.animation.clips && Array.isArray(json.animation.clips)) {
      const animationData = setupKeyframeAnimation(object, json.animation);
      if (animationData) {
        object.userData._animationData = animationData;
      }
    } else {
      // Simple animation (rotation, position, scale)
      const animationData = setupSimpleAnimation(object, json.animation);
      if (animationData) {
        object.userData._animationData = animationData;
      }
    }
  }

  return object;
}

/**
 * Update simple animations (called each frame)
 */
export function updateSimpleAnimation(object: THREE.Object3D, deltaTime: number): void {
  const animationData = object.userData._animationData as ObjectAnimationData | undefined;
  
  if (!animationData || animationData.type !== 'simple' || !animationData.config) {
    return;
  }
  
  const config = animationData.config;
  if (!config.enabled) {
    return;
  }
  
  const elapsed = (Date.now() - (animationData.startTime || 0)) / 1000; // Convert to seconds
  const time = elapsed * config.speed * config.frequency;
  
  switch (config.type) {
    case 'rotation': {
      const axis = config.axis || 'y';
      const rotationAmount = time * config.amplitude;
      
      if (axis === 'x') {
        object.rotation.x = rotationAmount;
      } else if (axis === 'y') {
        object.rotation.y = rotationAmount;
      } else if (axis === 'z') {
        object.rotation.z = rotationAmount;
      }
      break;
    }
    
    case 'position': {
      const axis = config.axis || 'y';
      const offset = Math.sin(time) * config.amplitude;
      
      if (axis === 'x') {
        object.position.x += offset * deltaTime;
      } else if (axis === 'y') {
        object.position.y += offset * deltaTime;
      } else if (axis === 'z') {
        object.position.z += offset * deltaTime;
      }
      break;
    }
    
    case 'scale': {
      const scale = 1.0 + Math.sin(time) * config.amplitude * 0.1; // Scale variation
      object.scale.set(scale, scale, scale);
      break;
    }
    
    case 'custom': {
      // Custom animations would need custom logic
      // For now, just log a warning
      console.warn('[updateSimpleAnimation] Custom animation type not yet implemented');
      break;
    }
  }
}

/**
 * Get all animation mixers from an object and its children
 */
export function collectAnimationMixers(object: THREE.Object3D): THREE.AnimationMixer[] {
  const mixers: THREE.AnimationMixer[] = [];
  
  // Check this object
  const animationData = object.userData._animationData as ObjectAnimationData | undefined;
  if (animationData && animationData.type === 'keyframe' && animationData.mixer) {
    mixers.push(animationData.mixer);
  }
  
  // Check children recursively
  object.traverse((child) => {
    if (child !== object) {
      const childAnimationData = child.userData._animationData as ObjectAnimationData | undefined;
      if (childAnimationData && childAnimationData.type === 'keyframe' && childAnimationData.mixer) {
        mixers.push(childAnimationData.mixer);
      }
    }
  });
  
  return mixers;
}


