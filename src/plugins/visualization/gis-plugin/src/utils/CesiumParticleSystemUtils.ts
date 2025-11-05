import * as Cesium from 'cesium';

/**
 * Particle System utility functions for Cesium
 * Supports fireworks, tails, weather effects, etc.
 */

export interface ParticleSystemConfig {
  type: 'fireworks' | 'tails' | 'weather' | 'custom';
  position: { longitude: number; latitude: number; height: number };
  options?: {
    image?: string;
    imageSize?: Cesium.Cartesian2;
    minimumParticleLife?: number;
    maximumParticleLife?: number;
    minimumSpeed?: number;
    maximumSpeed?: number;
    imageSizeX?: number;
    imageSizeY?: number;
    emissionRate?: number;
    bursts?: Array<{
      time: number;
      minimum: number;
      maximum: number;
    }>;
    lifetime?: number;
    emitter?: any;
    modelMatrix?: Cesium.Matrix4;
    emitterModelMatrix?: Cesium.Matrix4;
    emissionRate?: number;
    gravity?: number;
    minimumParticleLife?: number;
    maximumParticleLife?: number;
    minimumSpeed?: number;
    maximumSpeed?: number;
    startScale?: number;
    endScale?: number;
    minimumWidth?: number;
    maximumWidth?: number;
    minimumHeight?: number;
    maximumHeight?: number;
    life?: number;
    particleLife?: number;
    speed?: number;
    imageSize?: Cesium.Cartesian2;
    rate?: number;
    emitterRadius?: number;
    emitterHeight?: number;
    color?: Cesium.Color;
    endColor?: Cesium.Color;
    startColor?: Cesium.Color;
  };
}

/**
 * Particle System utility class
 */
export class CesiumParticleSystemUtils {
  /**
   * Create a particle system from configuration
   */
  static createParticleSystem(config: ParticleSystemConfig): Cesium.ParticleSystem {
    const { type, position, options = {} } = config;
    const cesiumPosition = Cesium.Cartesian3.fromDegrees(
      position.longitude,
      position.latitude,
      position.height || 0
    );

    const baseOptions: any = {
      image: options.image || this.getDefaultImage(type),
      imageSize: options.imageSize || new Cesium.Cartesian2(options.imageSizeX || 20, options.imageSizeY || 20),
      emissionRate: options.emissionRate || options.rate || 5.0,
      lifetime: options.lifetime || options.particleLife || 16.0,
      modelMatrix: Cesium.Matrix4.fromTranslation(cesiumPosition),
      emitter: options.emitter || this.getDefaultEmitter(type, options),
      startColor: options.startColor || options.color || Cesium.Color.WHITE,
      endColor: options.endColor || Cesium.Color.WHITE.withAlpha(0.0),
      startScale: options.startScale || 1.0,
      endScale: options.endScale || 1.0,
      minimumParticleLife: options.minimumParticleLife || options.life || 1.0,
      maximumParticleLife: options.maximumParticleLife || options.life || 1.0,
      minimumSpeed: options.minimumSpeed || options.speed || 1.0,
      maximumSpeed: options.maximumSpeed || options.speed || 1.0,
    };

    // Add bursts if provided
    if (options.bursts && options.bursts.length > 0) {
      baseOptions.bursts = options.bursts.map((burst) => ({
        time: burst.time,
        minimum: burst.minimum,
        maximum: burst.maximum,
      }));
    }

    // Merge with custom options
    const particleOptions = { ...baseOptions, ...options };
    
    // Remove non-particle system properties
    delete particleOptions.imageSizeX;
    delete particleOptions.imageSizeY;
    delete particleOptions.rate;
    delete particleOptions.life;
    delete particleOptions.particleLife;
    delete particleOptions.speed;
    delete particleOptions.color;

    return new Cesium.ParticleSystem(particleOptions);
  }

  /**
   * Create fireworks particle system
   */
  static createFireworksParticleSystem(
    position: { longitude: number; latitude: number; height: number },
    options?: {
      color?: Cesium.Color;
      emissionRate?: number;
      bursts?: Array<{ time: number; minimum: number; maximum: number }>;
    }
  ): Cesium.ParticleSystem {
    return this.createParticleSystem({
      type: 'fireworks',
      position,
      options: {
        ...options,
        image: this.createFireworkImage(),
        emissionRate: options?.emissionRate || 0,
        bursts: options?.bursts || [
          { time: 0.0, minimum: 30, maximum: 40 },
          { time: 0.25, minimum: 10, maximum: 15 },
          { time: 0.5, minimum: 10, maximum: 15 },
          { time: 0.75, minimum: 10, maximum: 15 },
        ],
        startColor: options?.color || Cesium.Color.YELLOW,
        endColor: Cesium.Color.WHITE.withAlpha(0.0),
        startScale: 1.0,
        endScale: 0.0,
        lifetime: 2.0,
        minimumSpeed: 50.0,
        maximumSpeed: 100.0,
        emitter: new Cesium.CircleEmitter(5.0),
      },
    });
  }

  /**
   * Create particle tails (for moving objects)
   */
  static createTailsParticleSystem(
    position: { longitude: number; latitude: number; height: number },
    options?: {
      color?: Cesium.Color;
      emissionRate?: number;
      life?: number;
      speed?: number;
    }
  ): Cesium.ParticleSystem {
    return this.createParticleSystem({
      type: 'tails',
      position,
      options: {
        ...options,
        image: this.createTailImage(),
        emissionRate: options?.emissionRate || 100.0,
        lifetime: options?.life || 1.0,
        minimumParticleLife: options?.life || 1.0,
        maximumParticleLife: options?.life || 1.0,
        minimumSpeed: options?.speed || 1.0,
        maximumSpeed: options?.speed || 1.0,
        startColor: options?.color || Cesium.Color.CYAN,
        endColor: options?.color?.withAlpha(0.0) || Cesium.Color.CYAN.withAlpha(0.0),
        startScale: 1.0,
        endScale: 0.0,
        emitter: new Cesium.CircleEmitter(2.0),
      },
    });
  }

  /**
   * Create weather particle system (rain, snow)
   */
  static createWeatherParticleSystem(
    position: { longitude: number; latitude: number; height: number },
    weatherType: 'rain' | 'snow',
    options?: {
      emissionRate?: number;
      gravity?: number;
      life?: number;
      speed?: number;
    }
  ): Cesium.ParticleSystem {
    const isRain = weatherType === 'rain';
    
    return this.createParticleSystem({
      type: 'weather',
      position,
      options: {
        ...options,
        image: isRain ? this.createRainImage() : this.createSnowImage(),
        emissionRate: options?.emissionRate || (isRain ? 9000.0 : 15000.0),
        lifetime: options?.life || 15.0,
        minimumParticleLife: options?.life || 15.0,
        maximumParticleLife: options?.life || 15.0,
        minimumSpeed: options?.speed || (isRain ? 10.0 : 2.0),
        maximumSpeed: options?.speed || (isRain ? 10.0 : 2.0),
        startColor: isRain ? Cesium.Color.WHITE.withAlpha(0.8) : Cesium.Color.WHITE,
        endColor: (isRain ? Cesium.Color.WHITE : Cesium.Color.WHITE).withAlpha(0.0),
        startScale: isRain ? 1.0 : 0.5,
        endScale: isRain ? 1.0 : 0.5,
        gravity: options?.gravity || (isRain ? -9.8 : -2.0),
        emitter: new Cesium.CircleEmitter(100000.0),
        emitterHeight: 200000.0,
      },
    });
  }

  /**
   * Get default image for particle type
   */
  private static getDefaultImage(type: string): string {
    switch (type) {
      case 'fireworks':
        return this.createFireworkImage();
      case 'tails':
        return this.createTailImage();
      case 'weather':
        return this.createRainImage();
      default:
        return this.createCircleImage();
    }
  }

  /**
   * Get default emitter for particle type
   */
  private static getDefaultEmitter(type: string, options?: any): Cesium.ParticleEmitter {
    switch (type) {
      case 'fireworks':
        return new Cesium.CircleEmitter(options?.emitterRadius || 5.0);
      case 'tails':
        return new Cesium.CircleEmitter(options?.emitterRadius || 2.0);
      case 'weather':
        return new Cesium.CircleEmitter(options?.emitterRadius || 100000.0);
      default:
        return new Cesium.CircleEmitter(1.0);
    }
  }

  /**
   * Create firework particle image (canvas)
   */
  private static createFireworkImage(): string {
    const canvas = document.createElement('canvas');
    canvas.width = 20;
    canvas.height = 20;
    const ctx = canvas.getContext('2d')!;
    
    const gradient = ctx.createRadialGradient(10, 10, 0, 10, 10, 10);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.5, 'rgba(255, 255, 0, 0.8)');
    gradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 20, 20);
    
    return canvas.toDataURL();
  }

  /**
   * Create tail particle image (canvas)
   */
  private static createTailImage(): string {
    const canvas = document.createElement('canvas');
    canvas.width = 15;
    canvas.height = 15;
    const ctx = canvas.getContext('2d')!;
    
    const gradient = ctx.createRadialGradient(7.5, 7.5, 0, 7.5, 7.5, 7.5);
    gradient.addColorStop(0, 'rgba(0, 255, 255, 1)');
    gradient.addColorStop(1, 'rgba(0, 255, 255, 0)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 15, 15);
    
    return canvas.toDataURL();
  }

  /**
   * Create rain particle image (canvas)
   */
  private static createRainImage(): string {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 10;
    const ctx = canvas.getContext('2d')!;
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillRect(0, 0, 2, 10);
    
    return canvas.toDataURL();
  }

  /**
   * Create snow particle image (canvas)
   */
  private static createSnowImage(): string {
    const canvas = document.createElement('canvas');
    canvas.width = 10;
    canvas.height = 10;
    const ctx = canvas.getContext('2d')!;
    
    const gradient = ctx.createRadialGradient(5, 5, 0, 5, 5, 5);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 10, 10);
    
    return canvas.toDataURL();
  }

  /**
   * Create circle particle image (canvas)
   */
  private static createCircleImage(): string {
    const canvas = document.createElement('canvas');
    canvas.width = 20;
    canvas.height = 20;
    const ctx = canvas.getContext('2d')!;
    
    const gradient = ctx.createRadialGradient(10, 10, 0, 10, 10, 10);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 20, 20);
    
    return canvas.toDataURL();
  }

  /**
   * Update particle system position
   */
  static updateParticleSystemPosition(
    particleSystem: Cesium.ParticleSystem,
    position: { longitude: number; latitude: number; height: number }
  ): void {
    const cesiumPosition = Cesium.Cartesian3.fromDegrees(
      position.longitude,
      position.latitude,
      position.height || 0
    );
    particleSystem.modelMatrix = Cesium.Matrix4.fromTranslation(cesiumPosition);
  }

  /**
   * Set particle system emission rate
   */
  static setEmissionRate(particleSystem: Cesium.ParticleSystem, rate: number): void {
    particleSystem.emissionRate = rate;
  }

  /**
   * Set particle system lifetime
   */
  static setLifetime(particleSystem: Cesium.ParticleSystem, lifetime: number): void {
    particleSystem.lifetime = lifetime;
  }

  /**
   * Set particle system minimum/maximum speed
   */
  static setSpeed(
    particleSystem: Cesium.ParticleSystem,
    minSpeed: number,
    maxSpeed: number
  ): void {
    particleSystem.minimumSpeed = minSpeed;
    particleSystem.maximumSpeed = maxSpeed;
  }

  /**
   * Set particle system colors
   */
  static setColors(
    particleSystem: Cesium.ParticleSystem,
    startColor: Cesium.Color,
    endColor: Cesium.Color
  ): void {
    particleSystem.startColor = startColor;
    particleSystem.endColor = endColor;
  }

  /**
   * Set particle system scales
   */
  static setScales(
    particleSystem: Cesium.ParticleSystem,
    startScale: number,
    endScale: number
  ): void {
    particleSystem.startScale = startScale;
    particleSystem.endScale = endScale;
  }
}

