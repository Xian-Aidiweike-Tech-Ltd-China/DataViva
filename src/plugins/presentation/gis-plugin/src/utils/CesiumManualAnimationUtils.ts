import * as Cesium from 'cesium';

/**
 * Configuration for manually controlled animations
 */
export interface ManualAnimationConfig {
  /**
   * Enable manual animation control (independent of Cesium clock)
   * When true, animations are controlled manually via start/stop/seek methods
   */
  enabled?: boolean;
  /**
   * Animation name to control (if not specified, controls all animations)
   */
  animationName?: string;
  /**
   * Loop mode: NONE, REPEAT, or MIRRORED_REPEAT
   */
  loop?: Cesium.ModelAnimationLoop;
  /**
   * Animation playback speed multiplier (1.0 = normal speed)
   */
  speedup?: number;
  /**
   * Play animation in reverse
   */
  reverse?: boolean;
  /**
   * Auto-start animation when model loads
   */
  autoStart?: boolean;
  /**
   * Update interval in milliseconds (default: 16ms for ~60fps)
   * Only used when manually controlling animation time
   */
  updateInterval?: number;
}

/**
 * Animation controller for a single model animation
 */
export interface AnimationController {
  /**
   * Animation instance
   */
  animation: Cesium.ModelAnimation;
  /**
   * Animation name
   */
  name: string;
  /**
   * Current animation time in seconds
   */
  currentTime: number;
  /**
   * Animation duration in seconds
   */
  duration: number;
  /**
   * Whether animation is playing
   */
  isPlaying: boolean;
  /**
   * Whether animation is paused
   */
  isPaused: boolean;
  /**
   * Start the animation
   */
  start: () => void;
  /**
   * Stop the animation
   */
  stop: () => void;
  /**
   * Pause the animation
   */
  pause: () => void;
  /**
   * Resume the animation
   */
  resume: () => void;
  /**
   * Seek to a specific time (in seconds)
   */
  seek: (time: number) => void;
  /**
   * Set playback speed
   */
  setSpeed: (speed: number) => void;
  /**
   * Remove the animation controller
   */
  remove: () => void;
}

/**
 * Utility class for manually controlling Cesium model animations
 * Allows animations to run independently of the Cesium clock/timeline
 */
export class CesiumManualAnimationUtils {
  private static animationControllers: Map<string, Map<string, AnimationController>> = new Map();
  private static updateIntervals: Map<string, number> = new Map();
  private static lastUpdateTimes: Map<string, number> = new Map();

  /**
   * Setup manual animation control for a Cesium model
   * @param modelId Unique identifier for the model
   * @param model Cesium Model instance
   * @param config Manual animation configuration
   * @returns Map of animation controllers keyed by animation name
   */
  static setupManualAnimation(
    modelId: string,
    model: Cesium.Model,
    config: ManualAnimationConfig = {}
  ): Promise<Map<string, AnimationController>> {
    return new Promise((resolve, reject) => {
      if (!config.enabled) {
        resolve(new Map());
        return;
      }

      // Wait for model to be ready
      // @ts-ignore - readyPromise may not be in type definitions
      (model as any).readyPromise
        .then(() => {
          try {
            const controllers = this.createAnimationControllers(modelId, model, config);
            
            // Auto-start if configured
            if (config.autoStart !== false) {
              controllers.forEach((controller) => {
                controller.start();
              });
            }

            // Start update loop if not already running
            this.startUpdateLoop(modelId, config.updateInterval || 16);

            resolve(controllers);
          } catch (error) {
            console.error(`[CesiumManualAnimationUtils] Failed to setup manual animation for ${modelId}:`, error);
            reject(error);
          }
        })
        .catch((error: unknown) => {
          console.error(`[CesiumManualAnimationUtils] Model not ready for ${modelId}:`, error);
          reject(error);
        });
    });
  }

  /**
   * Create animation controllers for a model
   */
  private static createAnimationControllers(
    modelId: string,
    model: Cesium.Model,
    config: ManualAnimationConfig
  ): Map<string, AnimationController> {
    const controllers = new Map<string, AnimationController>();
    
    // Access the active animations collection
    const animations = model.activeAnimations;
    
    // Get available animation names from the model
    const animationNames = this.getAnimationNames(model);
    
    // Determine which animations to control
    const targetAnimations = config.animationName
      ? [config.animationName]
      : animationNames;

    // Disable automatic clock-based animation updates
    // Set clock to not animate so we can control manually
    // @ts-ignore - primitive property may not be in type definitions
    if ((model as any).primitive && (model as any).primitive.scene) {
      // @ts-ignore
      const scene = (model as any).primitive.scene;
      if (scene && scene.clock) {
        // Temporarily disable clock animation for manual control
        scene.clock.shouldAnimate = false;
      }
    }

    targetAnimations.forEach((animationName) => {
      try {
        // Add animation to the collection
        const animation = animations.add({
          name: animationName,
          loop: config.loop || Cesium.ModelAnimationLoop.REPEAT,
          // @ts-ignore - speedup may not be in type definitions
          speedup: config.speedup || 1.0,
          reverse: config.reverse || false,
        });

        // Get animation duration
        const duration = this.getAnimationDuration(model, animationName);

        // Create controller
        const controller: AnimationController = {
          animation,
          name: animationName,
          currentTime: 0,
          duration,
          isPlaying: false,
          isPaused: false,
          start: () => {
            if (!controller.isPlaying) {
              controller.isPlaying = true;
              controller.isPaused = false;
              controller.currentTime = 0;
              // @ts-ignore - start method may not be in type definitions
              if (animation.start) {
                // @ts-ignore
                animation.start();
              }
            }
          },
          stop: () => {
            controller.isPlaying = false;
            controller.isPaused = false;
            controller.currentTime = 0;
            // @ts-ignore - stop method may not be in type definitions
            if (animation.stop) {
              // @ts-ignore
              animation.stop();
            }
          },
          pause: () => {
            if (controller.isPlaying) {
              controller.isPaused = true;
              // Note: Cesium animations don't have a direct pause method
              // We'll handle this in the update loop
            }
          },
          resume: () => {
            if (controller.isPaused) {
              controller.isPaused = false;
            }
          },
          seek: (time: number) => {
            controller.currentTime = Math.max(0, Math.min(time, duration));
            // Update animation time manually
            this.updateAnimationTime(model, animation, controller.currentTime);
          },
          setSpeed: (speed: number) => {
            // @ts-ignore - speedup may not be in type definitions
            (animation as any).speedup = speed;
          },
          remove: () => {
            animations.remove(animation);
            controllers.delete(animationName);
            if (controllers.size === 0) {
              this.stopUpdateLoop(modelId);
            }
          },
        };

        // Setup event listeners
        this.setupAnimationEvents(animation, controller);

        controllers.set(animationName, controller);
      } catch (error) {
        console.warn(`[CesiumManualAnimationUtils] Failed to create controller for animation ${animationName}:`, error);
      }
    });

    // Store controllers
    if (!this.animationControllers.has(modelId)) {
      this.animationControllers.set(modelId, new Map());
    }
    const modelControllers = this.animationControllers.get(modelId)!;
    controllers.forEach((controller, name) => {
      modelControllers.set(name, controller);
    });

    return controllers;
  }

  /**
   * Get available animation names from a model
   */
  private static getAnimationNames(model: Cesium.Model): string[] {
    const names: string[] = [];
    
    // @ts-ignore - animations property may not be in type definitions
    if (model.animations) {
      // @ts-ignore
      const animations = model.animations;
      if (Array.isArray(animations)) {
        animations.forEach((anim: any) => {
          if (anim.name) {
            names.push(anim.name);
          }
        });
      }
    }

    // If no animations found, try to get from activeAnimations
    if (names.length === 0 && model.activeAnimations) {
      // @ts-ignore - activeAnimations may have length or forEach
      if (model.activeAnimations.length !== undefined) {
        // @ts-ignore
        for (let i = 0; i < model.activeAnimations.length; i++) {
          // @ts-ignore
          const anim = model.activeAnimations.get(i);
          if (anim && anim.name) {
            names.push(anim.name);
          }
        }
      }
    }

    return names;
  }

  /**
   * Get animation duration in seconds
   */
  private static getAnimationDuration(model: Cesium.Model, animationName: string): number {
    // @ts-ignore - animations property may not be in type definitions
    if (model.animations) {
      // @ts-ignore
      const animations = model.animations;
      if (Array.isArray(animations)) {
        const anim = animations.find((a: any) => a.name === animationName);
        if (anim && anim.duration !== undefined) {
          return anim.duration;
        }
      }
    }

    // Default duration if not found
    return 1.0;
  }

  /**
   * Setup event listeners for animation events
   */
  private static setupAnimationEvents(
    animation: Cesium.ModelAnimation,
    controller: AnimationController
  ): void {
    // @ts-ignore - event listeners may not be in type definitions
    if (animation.start) {
      // @ts-ignore
      animation.start.addEventListener(() => {
        controller.isPlaying = true;
        controller.isPaused = false;
      });
    }

    // @ts-ignore
    if (animation.stop) {
      // @ts-ignore
      animation.stop.addEventListener(() => {
        controller.isPlaying = false;
        controller.isPaused = false;
        controller.currentTime = 0;
      });
    }

    // @ts-ignore
    if (animation.update) {
      // @ts-ignore
      animation.update.addEventListener((_model: Cesium.Model, _anim: Cesium.ModelAnimation, time: number) => {
        if (!controller.isPaused) {
          controller.currentTime = time;
        }
      });
    }
  }

  /**
   * Update animation time manually
   */
  private static updateAnimationTime(
    _model: Cesium.Model,
    animation: Cesium.ModelAnimation,
    time: number
  ): void {
    // Manually update the animation time
    // This requires accessing internal animation state
    // @ts-ignore - internal properties may not be accessible
    if (animation._time !== undefined) {
      // @ts-ignore
      animation._time = time;
    }
  }

  /**
   * Start the update loop for manual animation control
   */
  private static startUpdateLoop(modelId: string, intervalMs: number): void {
    // Stop existing loop if any
    this.stopUpdateLoop(modelId);

    const lastTime = performance.now();
    this.lastUpdateTimes.set(modelId, lastTime);

    const updateLoop = () => {
      const controllers = this.animationControllers.get(modelId);
      if (!controllers || controllers.size === 0) {
        this.stopUpdateLoop(modelId);
        return;
      }

      const currentTime = performance.now();
      const lastUpdateTime = this.lastUpdateTimes.get(modelId) || currentTime;
      const deltaTime = (currentTime - lastUpdateTime) / 1000; // Convert to seconds
      this.lastUpdateTimes.set(modelId, currentTime);

      // Update each animation controller
      controllers.forEach((controller) => {
        if (controller.isPlaying && !controller.isPaused) {
          // Update animation time
          // @ts-ignore - speedup may not be in type definitions
          const speedup = (controller.animation as any).speedup || 1.0;
          controller.currentTime += deltaTime * speedup;

          // Handle looping
          if (controller.currentTime >= controller.duration) {
            if (controller.animation.loop === Cesium.ModelAnimationLoop.REPEAT) {
              controller.currentTime = controller.currentTime % controller.duration;
            } else if (controller.animation.loop === Cesium.ModelAnimationLoop.MIRRORED_REPEAT) {
              // Handle mirrored repeat (ping-pong)
              const cycle = Math.floor(controller.currentTime / controller.duration);
              if (cycle % 2 === 0) {
                controller.currentTime = controller.currentTime % controller.duration;
              } else {
                controller.currentTime = controller.duration - (controller.currentTime % controller.duration);
              }
            } else {
              // NONE - stop at end
              controller.currentTime = controller.duration;
              controller.stop();
            }
          }

          // Update the animation
          // @ts-ignore - model property may not be in type definitions
          const model = (controller.animation as any).model;
          if (model) {
            this.updateAnimationTime(
              model,
              controller.animation,
              controller.currentTime
            );
          }
        }
      });

      // Schedule next update
      const intervalId = setTimeout(updateLoop, intervalMs);
      this.updateIntervals.set(modelId, intervalId as any);
    };

    // Start the loop
    updateLoop();
  }

  /**
   * Stop the update loop for a model
   */
  private static stopUpdateLoop(modelId: string): void {
    const intervalId = this.updateIntervals.get(modelId);
    if (intervalId) {
      clearTimeout(intervalId as any);
      this.updateIntervals.delete(modelId);
      this.lastUpdateTimes.delete(modelId);
    }
  }

  /**
   * Get animation controllers for a model
   */
  static getAnimationControllers(modelId: string): Map<string, AnimationController> | undefined {
    return this.animationControllers.get(modelId);
  }

  /**
   * Get a specific animation controller
   */
  static getAnimationController(modelId: string, animationName: string): AnimationController | undefined {
    const controllers = this.animationControllers.get(modelId);
    return controllers?.get(animationName);
  }

  /**
   * Remove all animation controllers for a model
   */
  static removeModelAnimations(modelId: string): void {
    const controllers = this.animationControllers.get(modelId);
    if (controllers) {
      controllers.forEach((controller) => {
        controller.remove();
      });
      this.animationControllers.delete(modelId);
    }
    this.stopUpdateLoop(modelId);
  }

  /**
   * Start all animations for a model
   */
  static startAllAnimations(modelId: string): void {
    const controllers = this.animationControllers.get(modelId);
    if (controllers) {
      controllers.forEach((controller) => {
        controller.start();
      });
    }
  }

  /**
   * Stop all animations for a model
   */
  static stopAllAnimations(modelId: string): void {
    const controllers = this.animationControllers.get(modelId);
    if (controllers) {
      controllers.forEach((controller) => {
        controller.stop();
      });
    }
  }

  /**
   * Pause all animations for a model
   */
  static pauseAllAnimations(modelId: string): void {
    const controllers = this.animationControllers.get(modelId);
    if (controllers) {
      controllers.forEach((controller) => {
        controller.pause();
      });
    }
  }

  /**
   * Resume all animations for a model
   */
  static resumeAllAnimations(modelId: string): void {
    const controllers = this.animationControllers.get(modelId);
    if (controllers) {
      controllers.forEach((controller) => {
        controller.resume();
      });
    }
  }
}

