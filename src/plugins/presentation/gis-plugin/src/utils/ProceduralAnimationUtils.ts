/**
 * Procedural Animation Utilities
 * 
 * Handles procedural animations (spiral, orbital, figure8, bounce, pulse, wave, rotation, oscillation)
 * for both Cesium entities and Three.js objects.
 */

import * as Cesium from 'cesium';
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
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    time: number
  ): void {
    if (!entity.position) return;

    const radius = config.radius || 1.0;
    const height = config.height || 0;
    const turns = config.turns || 1.0;
    const angle = (time * turns * Math.PI * 2) % (Math.PI * 2 * turns);
    const currentRadius = radius * (angle / (Math.PI * 2 * turns));
    const currentHeight = height * (angle / (Math.PI * 2 * turns));
    const startPos = state.startPosition as { longitude: number; latitude: number; height: number };
    const longitude = startPos.longitude + (currentRadius / 111000) * Math.cos(angle);
    const latitude = startPos.latitude + (currentRadius / 111000) * Math.sin(angle);
    const newHeight = startPos.height + currentHeight;

    const newPosition = Cesium.Cartesian3.fromDegrees(longitude, latitude, newHeight);
    const currentTime = Cesium.JulianDate.now();

    if (entity.position instanceof Cesium.ConstantProperty) {
      entity.position = new Cesium.ConstantProperty(newPosition) as any;
    } else if (entity.position && 'setValue' in entity.position) {
      (entity.position as any).setValue(currentTime, newPosition);
    } else {
      entity.position = new Cesium.ConstantProperty(newPosition) as any;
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
    entity: Cesium.Entity,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    time: number
  ): void {
    if (!entity.position) return;

    const radius = config.radius || 1.0;
    const startAngle = (config.startAngle || 0) * Math.PI / 180;
    const endAngle = (config.endAngle || 360) * Math.PI / 180;
    const angleRange = endAngle - startAngle;
    const angle = startAngle + (time % 1.0) * angleRange;
    const center = config.center || (state.startPosition as { longitude: number; latitude: number; height: number });
    const longitude = center.longitude + (radius / 111000) * Math.cos(angle);
    const latitude = center.latitude + (radius / 111000) * Math.sin(angle);
    const height = center.height || 0;

    const newPosition = Cesium.Cartesian3.fromDegrees(longitude, latitude, height);
    const currentTime = Cesium.JulianDate.now();

    if (entity.position instanceof Cesium.ConstantProperty) {
      entity.position = new Cesium.ConstantProperty(newPosition) as any;
    } else if (entity.position && 'setValue' in entity.position) {
      (entity.position as any).setValue(currentTime, newPosition);
    } else {
      entity.position = new Cesium.ConstantProperty(newPosition) as any;
    }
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
    entity: Cesium.Entity,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    time: number
  ): void {
    if (!entity.position) return;

    const radius = config.radius || 1.0;
    const angle = (time * Math.PI * 2) % (Math.PI * 2);
    const startPos = state.startPosition as { longitude: number; latitude: number; height: number };
    const xOffset = Math.sin(angle) * radius / 111000;
    const zOffset = Math.sin(angle * 2) * radius / 111000 * 0.5;
    const longitude = startPos.longitude + xOffset;
    const latitude = startPos.latitude + zOffset;
    const height = startPos.height || 0;

    const newPosition = Cesium.Cartesian3.fromDegrees(longitude, latitude, height);
    const currentTime = Cesium.JulianDate.now();

    if (entity.position instanceof Cesium.ConstantProperty) {
      entity.position = new Cesium.ConstantProperty(newPosition) as any;
    } else if (entity.position && 'setValue' in entity.position) {
      (entity.position as any).setValue(currentTime, newPosition);
    } else {
      entity.position = new Cesium.ConstantProperty(newPosition) as any;
    }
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
    entity: Cesium.Entity,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    time: number
  ): void {
    if (!entity.position) return;

    const gravity = config.gravity || -9.81;
    const bounceHeight = config.bounceHeight || 10.0;
    const bounceTime = Math.sqrt(2 * bounceHeight / Math.abs(gravity));
    const cycleTime = bounceTime * 2;
    const cycle = time % cycleTime;
    const startPos = state.startPosition as { longitude: number; latitude: number; height: number };
    let height: number;
    
    if (cycle < bounceTime) {
      // Falling
      height = bounceHeight - 0.5 * Math.abs(gravity) * cycle * cycle;
    } else {
      // Rising
      const riseTime = cycle - bounceTime;
      height = 0.5 * Math.abs(gravity) * riseTime * riseTime;
    }

    const newHeight = startPos.height + height;
    const newPosition = Cesium.Cartesian3.fromDegrees(startPos.longitude, startPos.latitude, newHeight);
    const currentTime = Cesium.JulianDate.now();

    if (entity.position instanceof Cesium.ConstantProperty) {
      entity.position = new Cesium.ConstantProperty(newPosition) as any;
    } else if (entity.position && 'setValue' in entity.position) {
      (entity.position as any).setValue(currentTime, newPosition);
    } else {
      entity.position = new Cesium.ConstantProperty(newPosition) as any;
    }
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
    entity: Cesium.Entity,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    time: number
  ): void {
    const amplitude = config.amplitude || 0.2;
    const scale = 1.0 + Math.sin(time * Math.PI * 2) * amplitude;
    
    const startScale = state.startScale;
    let finalScale: number;
    
    if (typeof startScale === 'number') {
      finalScale = scale * startScale;
    } else if (startScale) {
      // Use average of x, y, z for uniform scaling
      const s = startScale as { x: number; y: number; z: number };
      finalScale = scale * ((s.x + s.y + s.z) / 3);
    } else {
      finalScale = scale;
    }

    // Update entity model scale if it exists
    if (entity.model) {
      if (entity.model.scale instanceof Cesium.ConstantProperty) {
        entity.model.scale = new Cesium.ConstantProperty(finalScale) as any;
      } else if (entity.model.scale && 'setValue' in entity.model.scale) {
        const currentTime = Cesium.JulianDate.now();
        (entity.model.scale as any).setValue(currentTime, finalScale);
      } else {
        entity.model.scale = new Cesium.ConstantProperty(finalScale) as any;
      }
    }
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
    entity: Cesium.Entity,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    time: number
  ): void {
    if (!entity.position) return;

    const amplitude = config.amplitude || 1.0;
    const axis = config.axis || 'y';
    const offset = Math.sin(time * Math.PI * 2) * amplitude;
    
    const startPos = state.startPosition as { longitude: number; latitude: number; height: number };
    let longitude = startPos.longitude;
    let latitude = startPos.latitude;
    let height = startPos.height || 0;

    // Convert offset to degrees (approximate: 1 meter ≈ 1/111000 degrees)
    const offsetInDegrees = offset / 111000;

    if (axis === 'x' || axis === 'all') {
      longitude = startPos.longitude + offsetInDegrees;
    }
    if (axis === 'y' || axis === 'all') {
      height = (startPos.height || 0) + offset;
    }
    if (axis === 'z' || axis === 'all') {
      latitude = startPos.latitude + offsetInDegrees;
    }

    const newPosition = Cesium.Cartesian3.fromDegrees(longitude, latitude, height);
    const currentTime = Cesium.JulianDate.now();

    if (entity.position instanceof Cesium.ConstantProperty) {
      entity.position = new Cesium.ConstantProperty(newPosition) as any;
    } else if (entity.position && 'setValue' in entity.position) {
      (entity.position as any).setValue(currentTime, newPosition);
    } else {
      entity.position = new Cesium.ConstantProperty(newPosition) as any;
    }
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
    entity: Cesium.Entity,
    config: ProceduralAnimationConfig,
    _state: ProceduralAnimationState,
    time: number
  ): void {
    const axis = config.axis || 'y';
    const amplitude = config.amplitude || 1.0;
    const rotationAmount = time * amplitude;

    // Cesium uses quaternions for orientation, so we need to create a rotation quaternion
    // For simplicity, we'll rotate around the specified axis
    let quaternion: Cesium.Quaternion;
    
    if (axis === 'x') {
      quaternion = Cesium.Quaternion.fromAxisAngle(Cesium.Cartesian3.UNIT_X, rotationAmount);
    } else if (axis === 'y') {
      quaternion = Cesium.Quaternion.fromAxisAngle(Cesium.Cartesian3.UNIT_Y, rotationAmount);
    } else if (axis === 'z') {
      quaternion = Cesium.Quaternion.fromAxisAngle(Cesium.Cartesian3.UNIT_Z, rotationAmount);
    } else {
      // Default to Y axis
      quaternion = Cesium.Quaternion.fromAxisAngle(Cesium.Cartesian3.UNIT_Y, rotationAmount);
    }

    const currentTime = Cesium.JulianDate.now();

    if (entity.orientation instanceof Cesium.ConstantProperty) {
      entity.orientation = new Cesium.ConstantProperty(quaternion) as any;
    } else if (entity.orientation && 'setValue' in entity.orientation) {
      (entity.orientation as any).setValue(currentTime, quaternion);
    } else {
      entity.orientation = new Cesium.ConstantProperty(quaternion) as any;
    }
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
    entity: Cesium.Entity,
    config: ProceduralAnimationConfig,
    state: ProceduralAnimationState,
    time: number
  ): void {
    if (!entity.position) return;

    const axis = config.axis || 'y';
    const amplitude = config.amplitude || 1.0;
    const offset = Math.sin(time * Math.PI * 2) * amplitude;
    
    const startPos = state.startPosition as { longitude: number; latitude: number; height: number };
    let longitude = startPos.longitude;
    let latitude = startPos.latitude;
    let height = startPos.height || 0;

    // Convert offset to degrees (approximate: 1 meter ≈ 1/111000 degrees)
    const offsetInDegrees = offset / 111000;

    if (axis === 'x' || axis === 'all') {
      longitude = startPos.longitude + offsetInDegrees;
    }
    if (axis === 'y' || axis === 'all') {
      height = (startPos.height || 0) + offset;
    }
    if (axis === 'z' || axis === 'all') {
      latitude = startPos.latitude + offsetInDegrees;
    }

    const newPosition = Cesium.Cartesian3.fromDegrees(longitude, latitude, height);
    const currentTime = Cesium.JulianDate.now();

    if (entity.position instanceof Cesium.ConstantProperty) {
      entity.position = new Cesium.ConstantProperty(newPosition) as any;
    } else if (entity.position && 'setValue' in entity.position) {
      (entity.position as any).setValue(currentTime, newPosition);
    } else {
      entity.position = new Cesium.ConstantProperty(newPosition) as any;
    }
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

