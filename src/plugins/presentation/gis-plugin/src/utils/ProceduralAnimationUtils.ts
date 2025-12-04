/**
 * Procedural Animation Utilities
 * 
 * Handles procedural animations (spiral, orbital, figure8, bounce, pulse, wave, rotation, oscillation)
 * for both Cesium entities and Three.js objects.
 */

import type * as Cesium from 'cesium';
import * as THREE from 'three';

/**
 * Procedural animation configuration
 */
export interface ProceduralAnimationConfig {
  type: 'spiral' | 'orbital' | 'figure8' | 'bounce' | 'pulse' | 'wave' | 'rotation' | 'oscillation';
  axis?: 'x' | 'y' | 'z' | 'all';
  speed?: number;
  amplitude?: number;
  frequency?: number;
  radius?: number;
  height?: number;
  turns?: number;
  center?: { longitude: number; latitude: number; height: number };
  startAngle?: number;
  endAngle?: number;
  gravity?: number;
  bounceHeight?: number;
}

/**
 * Animation state for procedural animations
 */
export interface ProceduralAnimationState {
  startTime: number;
  startPosition: { x: number; y: number; z: number } | { longitude: number; latitude: number; height: number };
  startRotation?: { x: number; y: number; z: number };
  startScale?: { x: number; y: number; z: number } | number;
  elapsed: number;
}

/**
 * Procedural Animation Utilities
 */
export class ProceduralAnimationUtils {
  /**
   * Update procedural animation for Cesium entity
   */
  static updateCesiumEntity(
    entity: Cesium.Entity,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    _deltaTime: number
  ): void {
    if (!entity.position) return;

    const elapsed = (Date.now() - state.startTime) / 1000;
    const time = elapsed * (config.speed || 1.0) * (config.frequency || 1.0);

    switch (config.type) {
      case 'spiral':
        this.updateSpiralCesium(entity, config, state, time);
        break;
      case 'orbital':
        this.updateOrbitalCesium(entity, config, state, time);
        break;
      case 'figure8':
        this.updateFigure8Cesium(entity, config, state, time);
        break;
      case 'bounce':
        this.updateBounceCesium(entity, config, state, time);
        break;
      case 'pulse':
        this.updatePulseCesium(entity, config, state, time);
        break;
      case 'wave':
        this.updateWaveCesium(entity, config, state, time);
        break;
      case 'rotation':
        this.updateRotationCesium(entity, config, state, time);
        break;
      case 'oscillation':
        this.updateOscillationCesium(entity, config, state, time);
        break;
    }
  }

  /**
   * Update procedural animation for Three.js object
   */
  static updateThreeJSObject(
    object: THREE.Object3D,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    _deltaTime: number
  ): void {
    const elapsed = (Date.now() - state.startTime) / 1000;
    const time = elapsed * (config.speed || 1.0) * (config.frequency || 1.0);

    switch (config.type) {
      case 'spiral':
        this.updateSpiralThreeJS(object, config, state, time);
        break;
      case 'orbital':
        this.updateOrbitalThreeJS(object, config, state, time);
        break;
      case 'figure8':
        this.updateFigure8ThreeJS(object, config, state, time);
        break;
      case 'bounce':
        this.updateBounceThreeJS(object, config, state, time);
        break;
      case 'pulse':
        this.updatePulseThreeJS(object, config, state, time);
        break;
      case 'wave':
        this.updateWaveThreeJS(object, config, state, time);
        break;
      case 'rotation':
        this.updateRotationThreeJS(object, config, state, time);
        break;
      case 'oscillation':
        this.updateOscillationThreeJS(object, config, state, time);
        break;
    }
  }

  /**
   * Spiral animation - Cesium
   */
  private static updateSpiralCesium(
    entity: Cesium.Entity,
    _config: ProceduralAnimationConfig,
    _state: ProceduralAnimationState,
    _time: number
  ): void {
    // TODO: Use calculated values to update entity position
    // const radius = config.radius || 1.0;
    // const height = config.height || 0;
    // const turns = config.turns || 1.0;
    // const angle = (time * turns * Math.PI * 2) % (Math.PI * 2 * turns);
    // const currentRadius = radius * (angle / (Math.PI * 2 * turns));
    // const currentHeight = height * (angle / (Math.PI * 2 * turns));
    // const startPos = state.startPosition as { longitude: number; latitude: number; height: number };
    // const longitude = startPos.longitude + (currentRadius / 111000) * Math.cos(angle);
    // const latitude = startPos.latitude + (currentRadius / 111000) * Math.sin(angle);
    // const newHeight = startPos.height + currentHeight;

    if (entity.position) {
      // Update position using sampled property or direct assignment
      // This is a simplified version - full implementation would use Cesium properties
      console.log('[ProceduralAnimation] Spiral animation - Cesium position update needed');
    }
  }

  /**
   * Spiral animation - Three.js
   */
  private static updateSpiralThreeJS(
    object: THREE.Object3D,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    time: number
  ): void {
    const radius = config.radius || 1.0;
    const height = config.height || 0;
    const turns = config.turns || 1.0;
    
    const angle = (time * turns * Math.PI * 2) % (Math.PI * 2 * turns);
    const currentRadius = radius * (angle / (Math.PI * 2 * turns));
    const currentHeight = height * (angle / (Math.PI * 2 * turns));

    const startPos = state.startPosition as { x: number; y: number; z: number };
    object.position.x = startPos.x + Math.cos(angle) * currentRadius;
    object.position.z = startPos.z + Math.sin(angle) * currentRadius;
    object.position.y = startPos.y + currentHeight;
  }

  /**
   * Orbital animation - Cesium
   */
  private static updateOrbitalCesium(
    _entity: Cesium.Entity,
    _config: ProceduralAnimationConfig,
    _state: ProceduralAnimationState,
    _time: number
  ): void {
    // TODO: Use calculated values to update entity position
    // const radius = config.radius || 1.0;
    // const startAngle = (config.startAngle || 0) * Math.PI / 180;
    // const endAngle = (config.endAngle || 360) * Math.PI / 180;
    // const angleRange = endAngle - startAngle;
    // const angle = startAngle + (time % 1.0) * angleRange;
    // const center = config.center || (state.startPosition as { longitude: number; latitude: number; height: number });
    // const longitude = center.longitude + (radius / 111000) * Math.cos(angle);
    // const latitude = center.latitude + (radius / 111000) * Math.sin(angle);

    // Update entity position
    console.log('[ProceduralAnimation] Orbital animation - Cesium position update needed');
  }

  /**
   * Orbital animation - Three.js
   */
  private static updateOrbitalThreeJS(
    object: THREE.Object3D,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    time: number
  ): void {
    const radius = config.radius || 1.0;
    const startAngle = (config.startAngle || 0) * Math.PI / 180;
    const endAngle = (config.endAngle || 360) * Math.PI / 180;
    const angleRange = endAngle - startAngle;
    const angle = startAngle + (time % 1.0) * angleRange;

    const center = config.center 
      ? { x: 0, y: 0, z: 0 } // Would need to convert from lat/lng
      : (state.startPosition as { x: number; y: number; z: number });
    
    object.position.x = center.x + Math.cos(angle) * radius;
    object.position.z = center.z + Math.sin(angle) * radius;
    object.position.y = center.y;
  }

  /**
   * Figure-8 animation - Cesium
   */
  private static updateFigure8Cesium(
    _entity: Cesium.Entity,
    _config: ProceduralAnimationConfig,
    _state: ProceduralAnimationState,
    _time: number
  ): void {
    // TODO: Use calculated offsets to update entity position
    // const radius = _config.radius || 1.0;
    // const angle = (_time * Math.PI * 2) % (Math.PI * 2);
    // const startPos = _state.startPosition as { longitude: number; latitude: number; height: number };
    // const xOffset = Math.sin(angle) * radius / 111000;
    // const zOffset = Math.sin(angle * 2) * radius / 111000 * 0.5;
    // const longitude = startPos.longitude + xOffset;
    // const latitude = startPos.latitude + zOffset;

    console.log('[ProceduralAnimation] Figure-8 animation - Cesium position update needed');
  }

  /**
   * Figure-8 animation - Three.js
   */
  private static updateFigure8ThreeJS(
    object: THREE.Object3D,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    time: number
  ): void {
    const radius = config.radius || 1.0;
    const angle = (time * Math.PI * 2) % (Math.PI * 2);
    
    const startPos = state.startPosition as { x: number; y: number; z: number };
    object.position.x = startPos.x + Math.sin(angle) * radius;
    object.position.z = startPos.z + Math.sin(angle * 2) * radius * 0.5;
    object.position.y = startPos.y;
  }

  /**
   * Bounce animation - Cesium
   */
  private static updateBounceCesium(
    _entity: Cesium.Entity,
    _config: ProceduralAnimationConfig,
    _state: ProceduralAnimationState,
    _time: number
  ): void {
    // TODO: Use calculated height to update entity position
    // const gravity = _config.gravity || -9.81;
    // const bounceHeight = _config.bounceHeight || 10.0;
    // const bounceTime = Math.sqrt(2 * bounceHeight / Math.abs(gravity));
    // const cycleTime = bounceTime * 2;
    // const cycle = _time % cycleTime;
    // const startPos = _state.startPosition as { longitude: number; latitude: number; height: number };
    // let height: number;
    // if (cycle < bounceTime) {
    //   // Falling
    //   height = bounceHeight - 0.5 * Math.abs(gravity) * cycle * cycle;
    // } else {
    //   // Rising
    //   const riseTime = cycle - bounceTime;
    //   height = 0.5 * Math.abs(gravity) * riseTime * riseTime;
    // }

    console.log('[ProceduralAnimation] Bounce animation - Cesium position update needed');
  }

  /**
   * Bounce animation - Three.js
   */
  private static updateBounceThreeJS(
    object: THREE.Object3D,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    time: number
  ): void {
    const gravity = config.gravity || -9.81;
    const bounceHeight = config.bounceHeight || 10.0;
    const bounceTime = Math.sqrt(2 * bounceHeight / Math.abs(gravity));
    const cycleTime = bounceTime * 2;
    const cycle = time % cycleTime;
    
    const startPos = state.startPosition as { x: number; y: number; z: number };
    let height: number;
    
    if (cycle < bounceTime) {
      // Falling
      height = bounceHeight - 0.5 * Math.abs(gravity) * cycle * cycle;
    } else {
      // Rising
      const riseTime = cycle - bounceTime;
      height = 0.5 * Math.abs(gravity) * riseTime * riseTime;
    }

    object.position.y = startPos.y + height;
  }

  /**
   * Pulse animation (scale) - Cesium
   */
  private static updatePulseCesium(
    _entity: Cesium.Entity,
    _config: ProceduralAnimationConfig,
    _state: ProceduralAnimationState,
    _time: number
  ): void {
    // TODO: Use scale to update entity scale
    // const amplitude = config.amplitude || 0.2;
    // const scale = 1.0 + Math.sin(time * Math.PI * 2) * amplitude;
    
    // Update entity scale
    console.log('[ProceduralAnimation] Pulse animation - Cesium scale update needed');
  }

  /**
   * Pulse animation (scale) - Three.js
   */
  private static updatePulseThreeJS(
    object: THREE.Object3D,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    time: number
  ): void {
    const amplitude = config.amplitude || 0.2;
    const scale = 1.0 + Math.sin(time * Math.PI * 2) * amplitude;
    
    const startScale = state.startScale;
    if (typeof startScale === 'number') {
      object.scale.set(scale * startScale, scale * startScale, scale * startScale);
    } else if (startScale) {
      const s = startScale as { x: number; y: number; z: number };
      object.scale.set(scale * s.x, scale * s.y, scale * s.z);
    } else {
      object.scale.set(scale, scale, scale);
    }
  }

  /**
   * Wave animation - Cesium
   */
  private static updateWaveCesium(
    _entity: Cesium.Entity,
    _config: ProceduralAnimationConfig,
    _state: ProceduralAnimationState,
    _time: number
  ): void {
    // TODO: Use axis and offset to update entity position
    // const amplitude = config.amplitude || 1.0;
    // const axis = config.axis || 'y';
    // const offset = Math.sin(time * Math.PI * 2) * amplitude;
    
    console.log('[ProceduralAnimation] Wave animation - Cesium position update needed');
  }

  /**
   * Wave animation - Three.js
   */
  private static updateWaveThreeJS(
    object: THREE.Object3D,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    time: number
  ): void {
    const amplitude = config.amplitude || 1.0;
    const axis = config.axis || 'y';
    const offset = Math.sin(time * Math.PI * 2) * amplitude;
    
    const startPos = state.startPosition as { x: number; y: number; z: number };
    
    if (axis === 'x') {
      object.position.x = startPos.x + offset;
    } else if (axis === 'y') {
      object.position.y = startPos.y + offset;
    } else if (axis === 'z') {
      object.position.z = startPos.z + offset;
    }
  }

  /**
   * Rotation animation - Cesium
   */
  private static updateRotationCesium(
    _entity: Cesium.Entity,
    _config: ProceduralAnimationConfig,
    _state: ProceduralAnimationState,
    _time: number
  ): void {
    // TODO: Use axis and rotationAmount to update entity rotation
    // const axis = _config.axis || 'y';
    // const amplitude = _config.amplitude || 1.0;
    // const rotationAmount = _time * amplitude;
    
    console.log('[ProceduralAnimation] Rotation animation - Cesium rotation update needed');
  }

  /**
   * Rotation animation - Three.js
   */
  private static updateRotationThreeJS(
    object: THREE.Object3D,
    config: ProceduralAnimationConfig,
    _state: ProceduralAnimationState,
    time: number
  ): void {
    const axis = config.axis || 'y';
    const amplitude = config.amplitude || 1.0;
    const rotationAmount = time * amplitude;
    
    if (axis === 'x') {
      object.rotation.x = rotationAmount;
    } else if (axis === 'y') {
      object.rotation.y = rotationAmount;
    } else if (axis === 'z') {
      object.rotation.z = rotationAmount;
    }
  }

  /**
   * Oscillation animation - Cesium
   */
  private static updateOscillationCesium(
    _entity: Cesium.Entity,
    _config: ProceduralAnimationConfig,
    _state: ProceduralAnimationState,
    _time: number
  ): void {
    // TODO: Use axis and offset to update entity position
    // const axis = config.axis || 'y';
    // const amplitude = config.amplitude || 1.0;
    // const offset = Math.sin(time * Math.PI * 2) * amplitude;
    
    console.log('[ProceduralAnimation] Oscillation animation - Cesium position update needed');
  }

  /**
   * Oscillation animation - Three.js
   */
  private static updateOscillationThreeJS(
    object: THREE.Object3D,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    time: number
  ): void {
    const axis = config.axis || 'y';
    const amplitude = config.amplitude || 1.0;
    const offset = Math.sin(time * Math.PI * 2) * amplitude;
    
    const startPos = state.startPosition as { x: number; y: number; z: number };
    
    if (axis === 'x') {
      object.position.x = startPos.x + offset;
    } else if (axis === 'y') {
      object.position.y = startPos.y + offset;
    } else if (axis === 'z') {
      object.position.z = startPos.z + offset;
    }
  }
}

