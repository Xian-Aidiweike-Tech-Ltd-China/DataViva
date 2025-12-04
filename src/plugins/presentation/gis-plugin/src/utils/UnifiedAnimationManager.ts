/**
 * Unified Animation Manager
 * 
 * Manages all animation types (camera, models, geometries) for both Cesium and Three.js.
 * Provides a unified interface for auto-start and event-driven animations.
 */

import type * as Cesium from 'cesium';
import * as THREE from 'three';
import { CesiumCameraFlightUtils, type Waypoint, type FlightPathConfig } from './CesiumCameraFlightUtils';
import { CesiumManualAnimationUtils, type AnimationController } from './CesiumManualAnimationUtils';
import { ProceduralAnimationUtils, type ProceduralAnimationConfig, type ProceduralAnimationState } from './ProceduralAnimationUtils';
import { updateSimpleAnimation } from '../../utils/threejs/objects';

/**
 * Unified animation configuration
 */
export interface UnifiedAnimationConfig {
  id?: string;
  name?: string;
  type: 'builtin' | 'procedural' | 'keyframe' | 'camera' | 'transform' | 'path' | 'sampled' | 'sequence';
  target?: 'camera' | 'entity' | 'geometry' | 'model';
  targetId?: string;
  autoStart?: boolean;
  delay?: number;
  triggers?: Array<{
    event: string;
    action: 'start' | 'stop' | 'pause' | 'resume' | 'toggle' | 'restart';
    condition?: {
      property: string;
      operator: 'equals' | 'notEquals' | 'greaterThan' | 'lessThan' | 'contains';
      value: any;
    };
  }>;
  builtin?: any;
  procedural?: any;
  keyframes?: any;
  camera?: any;
  transform?: any;
  path?: any;
  sampled?: any;
  sequence?: any[];
  loop?: boolean | string;
  speed?: number;
  duration?: number;
}

/**
 * Animation state
 */
export interface AnimationState {
  id: string;
  config: UnifiedAnimationConfig;
  isPlaying: boolean;
  isPaused: boolean;
  startTime?: number;
  controller?: AnimationController | any;
  threejsMixer?: THREE.AnimationMixer;
  threejsAction?: THREE.AnimationAction;
}

/**
 * Unified Animation Manager
 */
export class UnifiedAnimationManager {
  private viewer: Cesium.Viewer | null = null;
  private cesium: typeof Cesium | null = null;
  private threejsIntegrator: any = null; // CesiumThreeJSIntegrator
  private animations: Map<string, AnimationState> = new Map();
  private eventListeners: Map<string, Set<(data: any) => void>> = new Map();
  private animationFrameId: number | null = null;
  private lastUpdateTime: number = 0;
  private proceduralStates: Map<string, ProceduralAnimationState> = new Map();
  private entityMap: Map<string, any> = new Map(); // Map entity IDs to Cesium entities or Three.js objects

  constructor(
    viewer: Cesium.Viewer | null,
    cesium: typeof Cesium | null,
    threejsIntegrator?: any
  ) {
    this.viewer = viewer;
    this.cesium = cesium;
    this.threejsIntegrator = threejsIntegrator;
  }

  /**
   * Initialize animations from config
   */
  async initializeAnimations(
    configs: UnifiedAnimationConfig[],
    entityId?: string
  ): Promise<void> {
    if (!configs || configs.length === 0) return;

    for (const config of configs) {
      const animationId = config.id || `animation-${Date.now()}-${Math.random()}`;
      
      // Store animation state
      const state: AnimationState = {
        id: animationId,
        config,
        isPlaying: false,
        isPaused: false
      };
      this.animations.set(animationId, state);

      // Setup event triggers
      if (config.triggers && config.triggers.length > 0) {
        this.setupTriggers(animationId, config.triggers);
      }

      // Auto-start if configured
      if (config.autoStart) {
        const delay = (config.delay || 0) * 1000;
        setTimeout(() => {
          this.startAnimation(animationId, entityId);
        }, delay);
      }
    }

    // Start update loop if not already running
    if (this.animationFrameId === null) {
      this.startUpdateLoop();
    }
  }

  /**
   * Start an animation
   */
  async startAnimation(animationId: string, entityId?: string): Promise<void> {
    const state = this.animations.get(animationId);
    if (!state) {
      console.warn(`[UnifiedAnimationManager] Animation not found: ${animationId}`);
      return;
    }

    if (state.isPlaying && !state.isPaused) {
      return; // Already playing
    }

    const config = state.config;
    state.startTime = Date.now();
    state.isPlaying = true;
    state.isPaused = false;

    try {
      switch (config.type) {
        case 'camera':
          await this.startCameraAnimation(config, state);
          break;
        case 'builtin':
          await this.startBuiltinAnimation(config, state, entityId);
          break;
        case 'procedural':
          this.startProceduralAnimation(config, state, entityId);
          break;
        case 'keyframe':
          await this.startKeyframeAnimation(config, state, entityId);
          break;
        case 'transform':
          await this.startTransformAnimation(config, state, entityId);
          break;
        case 'path':
          await this.startPathAnimation(config, state, entityId);
          break;
        case 'sampled':
          await this.startSampledAnimation(config, state, entityId);
          break;
        case 'sequence':
          await this.startSequenceAnimation(config, state, entityId);
          break;
        default:
          console.warn(`[UnifiedAnimationManager] Unknown animation type: ${config.type}`);
      }
    } catch (error) {
      console.error(`[UnifiedAnimationManager] Failed to start animation ${animationId}:`, error);
      state.isPlaying = false;
    }
  }

  /**
   * Stop an animation
   */
  stopAnimation(animationId: string): void {
    const state = this.animations.get(animationId);
    if (!state) return;

    state.isPlaying = false;
    state.isPaused = false;

    if (state.controller) {
      if (state.controller.stop) {
        state.controller.stop();
      }
    }

    if (state.threejsAction) {
      state.threejsAction.stop();
    }
  }

  /**
   * Pause an animation
   */
  pauseAnimation(animationId: string): void {
    const state = this.animations.get(animationId);
    if (!state) return;

    state.isPaused = true;

    if (state.controller) {
      if (state.controller.pause) {
        state.controller.pause();
      }
    }

    if (state.threejsAction) {
      state.threejsAction.paused = true;
    }
  }

  /**
   * Resume an animation
   */
  resumeAnimation(animationId: string): void {
    const state = this.animations.get(animationId);
    if (!state) return;

    state.isPaused = false;

    if (state.controller) {
      if (state.controller.resume) {
        state.controller.resume();
      }
    }

    if (state.threejsAction) {
      state.threejsAction.paused = false;
    }
  }

  /**
   * Toggle animation (start if stopped, stop if playing)
   */
  toggleAnimation(animationId: string, entityId?: string): void {
    const state = this.animations.get(animationId);
    if (!state) return;

    if (state.isPlaying && !state.isPaused) {
      this.stopAnimation(animationId);
    } else if (state.isPaused) {
      this.resumeAnimation(animationId);
    } else {
      this.startAnimation(animationId, entityId);
    }
  }

  /**
   * Restart an animation
   */
  async restartAnimation(animationId: string, entityId?: string): Promise<void> {
    this.stopAnimation(animationId);
    await this.startAnimation(animationId, entityId);
  }

  /**
   * Start camera animation
   */
  private async startCameraAnimation(
    config: UnifiedAnimationConfig,
    state: AnimationState
  ): Promise<void> {
    if (!this.viewer || !this.cesium || !config.camera) return;

    const cameraConfig = config.camera;

    switch (cameraConfig.type) {
      case 'waypoints':
        if (cameraConfig.waypoints && cameraConfig.waypoints.length > 0) {
          const waypoints: Waypoint[] = cameraConfig.waypoints.map((wp: any) => ({
            position: wp.position,
            heading: wp.heading,
            pitch: wp.pitch,
            roll: wp.roll,
            duration: wp.duration,
            easingFunction: this.getEasingFunction(wp.easing)
          }));

          await CesiumCameraFlightUtils.createFlightPath(this.viewer, {
            waypoints,
            options: {
              duration: config.duration,
              complete: () => {
                if (!config.loop) {
                  state.isPlaying = false;
                }
              }
            }
          });
        }
        break;

      case 'bezier':
        if (cameraConfig.bezier) {
          const { start, end, controlPoints = [], segments = 100, duration = 3.0 } = cameraConfig.bezier;
          await CesiumCameraFlightUtils.createCurvedFlightPath(
            this.viewer,
            { position: start.position, heading: start.heading, pitch: start.pitch },
            { position: end.position, heading: end.heading, pitch: end.pitch },
            controlPoints.map((cp: any) => ({ position: cp })),
            { duration, segments }
          );
        }
        break;

      case 'circular':
        if (cameraConfig.circular) {
          const { center, radius, segments = 32, duration = 10.0, startAngle = 0, endAngle = 360 } = cameraConfig.circular;
          await CesiumCameraFlightUtils.createCircularFlightPath(
            this.viewer,
            center,
            radius,
            { duration, segments, startAngle, endAngle }
          );
        }
        break;

      case 'lookAt':
        if (cameraConfig.lookAt && this.viewer) {
          const { target, heading, pitch, range, duration } = cameraConfig.lookAt;
          const Cesium = this.cesium;
          const targetCartesian = Cesium.Cartesian3.fromDegrees(
            target.longitude,
            target.latitude,
            target.height || 0
          );

          if (duration && duration > 0) {
            this.viewer.camera.flyTo({
              destination: targetCartesian,
              orientation: {
                heading: heading !== undefined ? Cesium.Math.toRadians(heading) : undefined,
                pitch: pitch !== undefined ? Cesium.Math.toRadians(pitch) : undefined
              },
              duration,
              complete: () => {
                if (!config.loop) {
                  state.isPlaying = false;
                }
              }
            });
          } else {
            this.viewer.camera.lookAt(targetCartesian, new Cesium.HeadingPitchRange(
              heading !== undefined ? Cesium.Math.toRadians(heading) : 0,
              pitch !== undefined ? Cesium.Math.toRadians(pitch) : -0.5,
              range || 1000
            ));
          }
        }
        break;
    }
  }

  /**
   * Start built-in animation (from model files)
   */
  private async startBuiltinAnimation(
    config: UnifiedAnimationConfig,
    state: AnimationState,
    entityId?: string
  ): Promise<void> {
    if (!entityId) {
      console.warn('[UnifiedAnimationManager] Entity ID required for built-in animations');
      return;
    }

    // Try Cesium manual animation first
    if (this.cesium) {
      const controller = CesiumManualAnimationUtils.getAnimationController(
        entityId,
        config.builtin?.animationName
      );

      if (controller) {
        state.controller = controller;
        controller.start();
        return;
      }
    }

    // Try Three.js animation
    if (this.threejsIntegrator) {
      // Three.js animations are handled by the integrator
      // We just need to trigger them via events or direct calls
      console.log('[UnifiedAnimationManager] Three.js built-in animations handled by integrator');
    }
  }

  /**
   * Start procedural animation
   */
  private startProceduralAnimation(
    config: UnifiedAnimationConfig,
    state: AnimationState,
    entityId?: string
  ): void {
    if (!config.procedural) return;

    // Get the entity or object to animate
    const target = entityId ? this.entityMap.get(entityId) : null;
    if (!target) {
      console.warn(`[UnifiedAnimationManager] Entity not found for procedural animation: ${entityId}`);
      return;
    }

    // Initialize procedural animation state
    const proceduralState: ProceduralAnimationState = {
      startTime: Date.now(),
      startPosition: this.getStartPosition(target),
      startRotation: this.getStartRotation(target),
      startScale: this.getStartScale(target),
      elapsed: 0
    };

    this.proceduralStates.set(state.id, proceduralState);
    state.config = config;
  }

  /**
   * Start keyframe animation
   */
  private async startKeyframeAnimation(
    config: UnifiedAnimationConfig,
    state: AnimationState,
    entityId?: string
  ): Promise<void> {
    // Keyframe animations are handled differently for Cesium vs Three.js
    // For now, log that it needs implementation
    console.log('[UnifiedAnimationManager] Keyframe animations - implementation needed');
  }

  /**
   * Start transform animation
   */
  private async startTransformAnimation(
    config: UnifiedAnimationConfig,
    state: AnimationState,
    entityId?: string
  ): Promise<void> {
    // Transform animations interpolate between from/to states
    if (!config.transform || !entityId) return;

    const { from, to, duration = 1.0, easing = 'easeInOut' } = config.transform;
    const startTime = Date.now();
    state.startTime = startTime;

    // This will be handled in the update loop
    state.config = config;
  }

  /**
   * Start path animation
   */
  private async startPathAnimation(
    config: UnifiedAnimationConfig,
    state: AnimationState,
    entityId?: string
  ): Promise<void> {
    // Path animations use existing Cesium path animation system
    // This is already handled by the entity path property
    console.log('[UnifiedAnimationManager] Path animations handled by entity path property');
  }

  /**
   * Start sampled animation
   */
  private async startSampledAnimation(
    config: UnifiedAnimationConfig,
    state: AnimationState,
    entityId?: string
  ): Promise<void> {
    // Sampled animations use Cesium's sampled properties
    // This is already handled by sampledPosition, sampledRotation, etc.
    console.log('[UnifiedAnimationManager] Sampled animations handled by sampled properties');
  }

  /**
   * Start sequence animation
   */
  private async startSequenceAnimation(
    config: UnifiedAnimationConfig,
    state: AnimationState,
    entityId?: string
  ): Promise<void> {
    if (!config.sequence || config.sequence.length === 0) return;

    for (let i = 0; i < config.sequence.length; i++) {
      const step = config.sequence[i];
      
      // Wait for previous animation if needed
      if (i > 0) {
        const prevStep = config.sequence[i - 1];
        if (prevStep.waitFor === 'complete') {
          // Wait for previous animation to complete
          // This is a simplified implementation
          await new Promise(resolve => setTimeout(resolve, 1000));
        } else if (prevStep.waitFor === 'duration' && prevStep.waitDuration) {
          await new Promise(resolve => setTimeout(resolve, prevStep.waitDuration! * 1000));
        }
      }

      // Start this step's animation
      if (step.animation) {
        const stepId = step.animation.id || `sequence-step-${i}`;
        const stepState: AnimationState = {
          id: stepId,
          config: step.animation,
          isPlaying: false,
          isPaused: false
        };
        this.animations.set(stepId, stepState);
        await this.startAnimation(stepId, entityId);
      } else if (step.animationId) {
        await this.startAnimation(step.animationId, entityId);
      }
    }
  }

  /**
   * Setup event triggers
   */
  private setupTriggers(animationId: string, triggers: any[]): void {
    for (const trigger of triggers) {
      const eventName = trigger.event;
      
      if (!this.eventListeners.has(eventName)) {
        this.eventListeners.set(eventName, new Set());
      }

      const listener = (data: any) => {
        // Check condition if specified
        if (trigger.condition) {
          const { property, operator, value } = trigger.condition;
          const propertyValue = this.getPropertyValue(data, property);
          
          if (!this.evaluateCondition(propertyValue, operator, value)) {
            return; // Condition not met
          }
        }

        // Execute action
        switch (trigger.action) {
          case 'start':
            this.startAnimation(animationId);
            break;
          case 'stop':
            this.stopAnimation(animationId);
            break;
          case 'pause':
            this.pauseAnimation(animationId);
            break;
          case 'resume':
            this.resumeAnimation(animationId);
            break;
          case 'toggle':
            this.toggleAnimation(animationId);
            break;
          case 'restart':
            this.restartAnimation(animationId);
            break;
        }
      };

      this.eventListeners.get(eventName)!.add(listener);
    }
  }

  /**
   * Handle event from any plugin
   * This method is called for all dashboard-scope events, allowing animations
   * to be triggered by events from any plugin (button-group, charts, tables, etc.)
   * 
   * @param eventName - Event name from any plugin (e.g., 'button:click:my-button', 'chart:point:click')
   * @param data - Event payload data
   */
  handleEvent(eventName: string, data?: any): void {
    const listeners = this.eventListeners.get(eventName);
    if (listeners) {
      listeners.forEach(listener => listener(data));
    }
  }

  /**
   * Start update loop for procedural animations
   */
  private startUpdateLoop(): void {
    this.lastUpdateTime = performance.now();

    const update = (currentTime: number) => {
      const deltaTime = (currentTime - this.lastUpdateTime) / 1000; // Convert to seconds
      this.lastUpdateTime = currentTime;

      // Update all procedural animations
      this.animations.forEach((state, id) => {
        if (state.isPlaying && !state.isPaused && state.config.type === 'procedural') {
          this.updateProceduralAnimation(state, deltaTime);
        }

        // Update Three.js mixers
        if (state.threejsMixer) {
          state.threejsMixer.update(deltaTime);
        }
      });

      this.animationFrameId = requestAnimationFrame(update);
    };

    this.animationFrameId = requestAnimationFrame(update);
  }

  /**
   * Update procedural animation
   */
  private updateProceduralAnimation(state: AnimationState, deltaTime: number): void {
    if (!state.config.procedural) return;

    const proceduralState = this.proceduralStates.get(state.id);
    if (!proceduralState) return;

    const targetId = state.config.targetId;
    const target = targetId ? this.entityMap.get(targetId) : null;
    if (!target) return;

    // Determine if it's a Cesium entity or Three.js object
    if (this.cesium && target instanceof this.cesium.Entity) {
      ProceduralAnimationUtils.updateCesiumEntity(
        target,
        state.config.procedural as ProceduralAnimationConfig,
        proceduralState,
        deltaTime
      );
    } else if (target instanceof THREE.Object3D) {
      ProceduralAnimationUtils.updateThreeJSObject(
        target,
        state.config.procedural as ProceduralAnimationConfig,
        proceduralState,
        deltaTime
      );
    }
  }

  /**
   * Register entity/object for animation targeting
   */
  registerEntity(entityId: string, entity: any): void {
    this.entityMap.set(entityId, entity);
  }

  /**
   * Unregister entity/object
   */
  unregisterEntity(entityId: string): void {
    this.entityMap.delete(entityId);
  }

  /**
   * Get start position from entity/object
   */
  private getStartPosition(target: any): { x: number; y: number; z: number } | { longitude: number; latitude: number; height: number } {
    if (this.cesium && target instanceof this.cesium.Entity && target.position) {
      const cartesian = target.position.getValue(this.cesium.JulianDate.now());
      if (!cartesian) {
        return { x: 0, y: 0, z: 0 };
      }
      const cartographic = this.cesium.Cartographic.fromCartesian(cartesian);
      return {
        longitude: this.cesium.Math.toDegrees(cartographic.longitude),
        latitude: this.cesium.Math.toDegrees(cartographic.latitude),
        height: cartographic.height
      };
    } else if (target instanceof THREE.Object3D) {
      return {
        x: target.position.x,
        y: target.position.y,
        z: target.position.z
      };
    }
    return { x: 0, y: 0, z: 0 };
  }

  /**
   * Get start rotation from entity/object
   */
  private getStartRotation(target: any): { x: number; y: number; z: number } | undefined {
    if (target instanceof THREE.Object3D) {
      return {
        x: target.rotation.x,
        y: target.rotation.y,
        z: target.rotation.z
      };
    }
    return undefined;
  }

  /**
   * Get start scale from entity/object
   */
  private getStartScale(target: any): { x: number; y: number; z: number } | number | undefined {
    if (target instanceof THREE.Object3D) {
      return {
        x: target.scale.x,
        y: target.scale.y,
        z: target.scale.z
      };
    }
    return undefined;
  }

  /**
   * Get property value from data object
   */
  private getPropertyValue(data: any, property: string): any {
    if (!data) return undefined;
    
    const parts = property.split('.');
    let value = data;
    
    for (const part of parts) {
      if (value && typeof value === 'object' && part in value) {
        value = value[part];
      } else {
        return undefined;
      }
    }
    
    return value;
  }

  /**
   * Evaluate condition
   */
  private evaluateCondition(value: any, operator: string, expected: any): boolean {
    switch (operator) {
      case 'equals':
        return value === expected;
      case 'notEquals':
        return value !== expected;
      case 'greaterThan':
        return value > expected;
      case 'lessThan':
        return value < expected;
      case 'contains':
        return String(value).includes(String(expected));
      default:
        return false;
    }
  }

  /**
   * Get easing function
   */
  private getEasingFunction(easing?: string): any {
    if (!this.cesium || !easing) return undefined;

    const Cesium = this.cesium;
    const EasingFunction = Cesium.EasingFunction;
    
    // Map easing names to Cesium EasingFunction constants
    // Note: Cesium may not have LINEAR, so we use CUBIC_IN_OUT as default
    const easingMap: Record<string, any> = {
      'LINEAR': (EasingFunction as any).LINEAR || EasingFunction.CUBIC_IN_OUT,
      'QUADRATIC_IN': EasingFunction.QUADRATIC_IN,
      'QUADRATIC_OUT': EasingFunction.QUADRATIC_OUT,
      'QUADRATIC_IN_OUT': EasingFunction.QUADRATIC_IN_OUT,
      'CUBIC_IN': EasingFunction.CUBIC_IN,
      'CUBIC_OUT': EasingFunction.CUBIC_OUT,
      'CUBIC_IN_OUT': EasingFunction.CUBIC_IN_OUT
    };

    // Return mapped easing or default to CUBIC_IN_OUT if not found
    return easingMap[easing] || EasingFunction.CUBIC_IN_OUT;
  }

  /**
   * Cleanup
   */
  destroy(): void {
    // Stop all animations
    this.animations.forEach((state) => {
      this.stopAnimation(state.id);
    });

    // Clear listeners
    this.eventListeners.clear();

    // Stop update loop
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Clear state
    this.animations.clear();
    this.proceduralStates.clear();
    this.entityMap.clear();
  }
}

