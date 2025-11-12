/**
 * Animation utilities for building Cesium sampled properties and animations from JSON
 */

import * as Cesium from 'cesium';
import { CesiumTimeUtils } from './CesiumTimeUtils';
import { CoordinateTransformer } from '../features/coordinates/CoordinateManager';

/**
 * Build a sampled position property from JSON configuration
 */
export function buildSampledPosition(
  config: any,
  globalCoordinateSystem: string = 'WGS84'
): Cesium.SampledProperty<Cesium.Cartesian3> {
  const property = CesiumTimeUtils.createSampledProperty('position');

  if (!config.samples || !Array.isArray(config.samples)) {
    throw new Error('SampledPosition requires a samples array');
  }

  config.samples.forEach((sample: any) => {
    const time = CesiumTimeUtils.toJulianDate(sample.time);
    
    // Transform coordinate if needed
    let longitude = sample.longitude;
    let latitude = sample.latitude;
    const height = sample.height || 0;
    
    const coordSystem = sample.coordinateSystem || globalCoordinateSystem;
    if (coordSystem && coordSystem !== 'WGS84') {
      const transformed = CoordinateTransformer.transform(
        { longitude, latitude },
        coordSystem as any,
        'WGS84'
      );
      longitude = transformed.longitude;
      latitude = transformed.latitude;
    }

    const position = Cesium.Cartesian3.fromDegrees(longitude, latitude, height);
    property.addSample(time, position);
  });

  // Set interpolation options
  if (config.interpolationAlgorithm) {
    property.setInterpolationOptions({
      interpolationAlgorithm: Cesium.InterpolationAlgorithm[config.interpolationAlgorithm as keyof typeof Cesium.InterpolationAlgorithm],
      interpolationDegree: config.interpolationDegree || 1,
      extrapolationType: Cesium.ExtrapolationType[config.extrapolationType as keyof typeof Cesium.ExtrapolationType] || Cesium.ExtrapolationType.HOLD
    });
  }

  return property;
}

/**
 * Build a sampled rotation property from JSON configuration
 */
export function buildSampledRotation(config: any): Cesium.SampledProperty<Cesium.Quaternion> {
  const property = CesiumTimeUtils.createSampledProperty('rotation');

  if (!config.samples || !Array.isArray(config.samples)) {
    throw new Error('SampledRotation requires a samples array');
  }

  config.samples.forEach((sample: any) => {
    const time = CesiumTimeUtils.toJulianDate(sample.time);
    let quaternion: Cesium.Quaternion;

    // Support both quaternion and Euler angles
    if (sample.x !== undefined && sample.y !== undefined && sample.z !== undefined && sample.w !== undefined) {
      // Quaternion format
      quaternion = new Cesium.Quaternion(sample.x, sample.y, sample.z, sample.w);
    } else if (sample.heading !== undefined || sample.pitch !== undefined || sample.roll !== undefined) {
      // Euler angles (convert to quaternion)
      const heading = Cesium.Math.toRadians(sample.heading || 0);
      const pitch = Cesium.Math.toRadians(sample.pitch || 0);
      const roll = Cesium.Math.toRadians(sample.roll || 0);
      quaternion = Cesium.Quaternion.fromHeadingPitchRoll(
        new Cesium.HeadingPitchRoll(heading, pitch, roll)
      );
    } else {
      throw new Error('Rotation sample must have either quaternion (x,y,z,w) or Euler angles (heading,pitch,roll)');
    }

    property.addSample(time, quaternion);
  });

  // Set interpolation options (spherical linear for rotations)
  if (config.interpolationAlgorithm) {
    property.setInterpolationOptions({
      interpolationAlgorithm: Cesium.InterpolationAlgorithm[config.interpolationAlgorithm as keyof typeof Cesium.InterpolationAlgorithm] || Cesium.InterpolationAlgorithm.SPHERICAL_LINEAR,
      interpolationDegree: 1
    });
  } else {
    // Default to spherical linear for rotations
    property.setInterpolationOptions({
      interpolationAlgorithm: Cesium.InterpolationAlgorithm.SPHERICAL_LINEAR,
      interpolationDegree: 1
    });
  }

  return property;
}

/**
 * Build a sampled scale property from JSON configuration
 */
export function buildSampledScale(config: any): Cesium.SampledProperty<Cesium.Cartesian3> {
  const property = CesiumTimeUtils.createSampledProperty('scale');

  if (!config.samples || !Array.isArray(config.samples)) {
    throw new Error('SampledScale requires a samples array');
  }

  config.samples.forEach((sample: any) => {
    const time = CesiumTimeUtils.toJulianDate(sample.time);
    const x = sample.x;
    const y = sample.y !== undefined ? sample.y : x; // Uniform scale if y not provided
    const z = sample.z !== undefined ? sample.z : x; // Uniform scale if z not provided
    
    const scale = new Cesium.Cartesian3(x, y, z);
    property.addSample(time, scale);
  });

  // Set interpolation options
  if (config.interpolationAlgorithm) {
    property.setInterpolationOptions({
      interpolationAlgorithm: Cesium.InterpolationAlgorithm[config.interpolationAlgorithm as keyof typeof Cesium.InterpolationAlgorithm],
      interpolationDegree: config.interpolationDegree || 1
    });
  }

  return property;
}

/**
 * Build a path animation from JSON configuration
 */
export function buildPathAnimation(
  config: any,
  globalCoordinateSystem: string = 'WGS84'
): {
  position: Cesium.SampledProperty<Cesium.Cartesian3>;
  path?: Cesium.PathGraphics;
  velocityOrientation?: Cesium.VelocityOrientationProperty;
} {
  if (!config.positions || !Array.isArray(config.positions) || config.positions.length < 2) {
    throw new Error('PathAnimation requires at least 2 positions');
  }

  if (!config.times || !Array.isArray(config.times) || config.times.length !== config.positions.length) {
    throw new Error('PathAnimation requires times array with same length as positions');
  }

  // Build sampled position property
  const positionProperty = CesiumTimeUtils.createSampledProperty('position');

  config.positions.forEach((pos: any, index: number) => {
    const time = CesiumTimeUtils.toJulianDate(config.times[index]);
    
    // Transform coordinate if needed
    let longitude = pos.longitude;
    let latitude = pos.latitude;
    const height = pos.height || 0;
    
    const coordSystem = pos.coordinateSystem || globalCoordinateSystem;
    if (coordSystem && coordSystem !== 'WGS84') {
      const transformed = CoordinateTransformer.transform(
        { longitude, latitude },
        coordSystem as any,
        'WGS84'
      );
      longitude = transformed.longitude;
      latitude = transformed.latitude;
    }

    const position = Cesium.Cartesian3.fromDegrees(longitude, latitude, height);
    positionProperty.addSample(time, position);
  });

  const result: any = {
    position: positionProperty
  };

  // Build path graphics if enabled
  if (config.showPath !== false) {
    const pathStyle = config.pathStyle || {};
    result.path = new Cesium.PathGraphics({
      resolution: pathStyle.resolution || 120,
      material: new Cesium.PolylineGlowMaterialProperty({
        color: Cesium.Color.fromCssColorString(pathStyle.color || '#ffff00'),
        glowPower: 0.25
      }),
      width: pathStyle.width || 2,
      leadTime: pathStyle.leadTime || 0,
      trailTime: pathStyle.trailTime || 0
    });
  }

  // Build velocity orientation if enabled
  if (config.velocityOrientation) {
    result.velocityOrientation = CesiumTimeUtils.createVelocityOrientationProperty(positionProperty);
  }

  return result;
}

/**
 * Build a time-varying material property from JSON configuration
 */
export function buildTimeVaryingMaterial(config: any): Cesium.Property {
  if (config.type === 'sampled') {
    if (!config.samples || !Array.isArray(config.samples)) {
      throw new Error('TimeVaryingMaterial (sampled) requires a samples array');
    }

    const property = new Cesium.SampledProperty(Cesium.Color);

    config.samples.forEach((sample: any) => {
      const time = CesiumTimeUtils.toJulianDate(sample.time);
      let value: Cesium.Color;

      if (config.property === 'opacity') {
        // For opacity, we need to create a color with the opacity value
        // This is a workaround - Cesium doesn't have a direct opacity property
        // You would typically use this with a material's color property
        value = Cesium.Color.WHITE.withAlpha(sample.value);
      } else {
        // For color or emissive
        value = Cesium.Color.fromCssColorString(sample.value);
      }

      property.addSample(time, value);
    });

    return property;
  } else if (config.type === 'interval') {
    if (!config.intervals || !Array.isArray(config.intervals)) {
      throw new Error('TimeVaryingMaterial (interval) requires an intervals array');
    }

    const property = new Cesium.TimeIntervalCollectionProperty();

    config.intervals.forEach((interval: any) => {
      const timeInterval = CesiumTimeUtils.createTimeInterval({
        start: interval.start,
        stop: interval.stop
      });

      let value: Cesium.Color;
      if (config.property === 'opacity') {
        value = Cesium.Color.WHITE.withAlpha(interval.value);
      } else {
        value = Cesium.Color.fromCssColorString(interval.value);
      }

      timeInterval.data = value;
      property.intervals.addInterval(timeInterval);
    });

    return property;
  } else {
    throw new Error(`Unknown TimeVaryingMaterial type: ${config.type}`);
  }
}

/**
 * Build velocity vector property from JSON configuration
 * Note: This creates a velocity vector property from an existing position property
 */
export function buildVelocityVector(
  positionProperty: Cesium.SampledProperty<Cesium.Cartesian3>
): Cesium.VelocityVectorProperty {
  return new Cesium.VelocityVectorProperty(positionProperty, true);
}

