/**
 * Animation utilities for building Cesium sampled properties and animations from JSON
 */

import * as Cesium from 'cesium';
import { CesiumTimeUtils } from './CesiumTimeUtils';
import { CoordinateTransformer } from './CoordinateTransformer';

/**
 * Build a sampled position property from JSON configuration
 */
export function buildSampledPosition(
  config: any,
  globalCoordinateSystem: string = 'WGS84'
): any {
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
    const algoKey = String(config.interpolationAlgorithm).toUpperCase();
    const interpolationAlgorithm =
      algoKey === 'LAGRANGE'
        ? Cesium.LagrangePolynomialApproximation
        : algoKey === 'HERMITE'
          ? Cesium.HermitePolynomialApproximation
          : Cesium.LinearApproximation;

    property.setInterpolationOptions({
      interpolationAlgorithm,
      interpolationDegree: typeof config.interpolationDegree === 'number' ? config.interpolationDegree : 1,
    });
  }

  // Set extrapolation behavior (outside the sample time range)
  if (config.extrapolationType) {
    const typeKey = String(config.extrapolationType).toUpperCase();
    const t = (Cesium.ExtrapolationType as any)[typeKey] ?? Cesium.ExtrapolationType.HOLD;

    // Cesium SampledProperty supports forward/backward extrapolation settings
    (property as any).forwardExtrapolationType = t;
    (property as any).backwardExtrapolationType = t;
    // Duration 0 means extrapolate indefinitely (for HOLD it will hold indefinitely)
    (property as any).forwardExtrapolationDuration = 0;
    (property as any).backwardExtrapolationDuration = 0;
  }

  return property;
}

/**
 * Build a sampled rotation property from JSON configuration
 */
export function buildSampledRotation(config: any): any {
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
      interpolationAlgorithm: (Cesium.InterpolationAlgorithm as any)[config.interpolationAlgorithm as keyof typeof Cesium.InterpolationAlgorithm] || (Cesium.InterpolationAlgorithm as any).LINEAR || (Cesium.InterpolationAlgorithm as any).HERMITE,
      interpolationDegree: 1
    });
  } else {
    // Default to spherical linear for rotations
    property.setInterpolationOptions({
      interpolationAlgorithm: (Cesium.InterpolationAlgorithm as any).LINEAR || (Cesium.InterpolationAlgorithm as any).HERMITE,
      interpolationDegree: 1
    });
  }

  return property;
}

/**
 * Build a sampled scale property from JSON configuration
 */
export function buildSampledScale(config: any): any {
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
  position: any;
  path?: Cesium.PathGraphics;
  velocityOrientation?: any;
} {
  if (!config.positions || !Array.isArray(config.positions) || config.positions.length < 2) {
    throw new Error('PathAnimation requires at least 2 positions');
  }

  const getVelocityOrientation = (positionProp: any): any => {
    const dtSeconds = typeof config.velocityOrientationDtSeconds === 'number'
      ? config.velocityOrientationDtSeconds
      : 0.2;
    const headingOffsetRad = Cesium.Math.toRadians(
      typeof config.velocityOrientationHeadingOffsetDeg === 'number'
        ? config.velocityOrientationHeadingOffsetDeg
        : 0
    );

    return new Cesium.CallbackProperty((time?: Cesium.JulianDate) => {
      if (!time) return undefined;
      if (!positionProp || typeof positionProp.getValue !== 'function') return undefined;

      const pNow = positionProp.getValue(time) as Cesium.Cartesian3 | undefined;
      if (!pNow) return undefined;

      const tNext = Cesium.JulianDate.addSeconds(time, dtSeconds, new Cesium.JulianDate());
      const pNext = positionProp.getValue(tNext) as Cesium.Cartesian3 | undefined;
      if (!pNext) return undefined;

      const v = Cesium.Cartesian3.subtract(pNext, pNow, new Cesium.Cartesian3());
      const speed = Cesium.Cartesian3.magnitude(v);
      if (!isFinite(speed) || speed <= 1e-6) {
        return undefined;
      }

      // Convert velocity into local ENU frame to compute heading/pitch
      const enu = Cesium.Transforms.eastNorthUpToFixedFrame(pNow);
      const invEnu = Cesium.Matrix4.inverse(enu, new Cesium.Matrix4());
      const vEnu = Cesium.Matrix4.multiplyByPointAsVector(invEnu, v, new Cesium.Cartesian3());

      const heading = Math.atan2(vEnu.x, vEnu.y) + headingOffsetRad; // east, north
      const pitch = Math.atan2(vEnu.z, Math.hypot(vEnu.x, vEnu.y));
      const roll = 0;

      return Cesium.Transforms.headingPitchRollQuaternion(
        pNow,
        new Cesium.HeadingPitchRoll(heading, pitch, roll)
      );
    }, false);
  };

  const applyHeadingOffsetToOrientation = (
    positionProp: any,
    orientationProp: any,
    headingOffsetRad: number
  ): any => {
    if (!headingOffsetRad) {
      return orientationProp;
    }

    return new Cesium.CallbackProperty((time?: Cesium.JulianDate) => {
      if (!time) return undefined;
      if (!positionProp || typeof positionProp.getValue !== 'function') return undefined;
      if (!orientationProp || typeof orientationProp.getValue !== 'function') return undefined;

      const pNow = positionProp.getValue(time) as Cesium.Cartesian3 | undefined;
      if (!pNow) return undefined;

      const base = orientationProp.getValue(time) as Cesium.Quaternion | undefined;
      if (!base) return undefined;

      // Rotate around local UP axis (geodetic normal) to correct model forward axis.
      const up = Cesium.Ellipsoid.WGS84.geodeticSurfaceNormal(pNow, new Cesium.Cartesian3());
      const offsetQ = Cesium.Quaternion.fromAxisAngle(up, headingOffsetRad, new Cesium.Quaternion());

      return Cesium.Quaternion.multiply(offsetQ, base, new Cesium.Quaternion());
    }, false);
  };

  // Times can be provided explicitly (ISO strings) OR generated from now using durationSeconds.
  // This makes it easier to author dashboards without hardcoding absolute timestamps.
  const hasTimes = Array.isArray(config.times) && config.times.length === config.positions.length;
  const durationSeconds = typeof config.durationSeconds === 'number' ? config.durationSeconds : undefined;
  const loop = config.loop === true;
  if (!hasTimes && !(durationSeconds !== undefined && durationSeconds > 0)) {
    throw new Error('PathAnimation requires times[] (same length as positions) or durationSeconds');
  }

  const now = Cesium.JulianDate.now();

  // Looping mode: use a CallbackProperty so it repeats without requiring the viewer clock to loop.
  // We intentionally keep this simple and deterministic: modulo durationSeconds.
  if (loop && !hasTimes) {
    const dur = durationSeconds as number;

    // Precompute Cartesian positions (in WGS84)
    const cartPositions: Cesium.Cartesian3[] = config.positions.map((pos: any) => {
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
      return Cesium.Cartesian3.fromDegrees(longitude, latitude, height);
    });

    const loopMode = String(config.loopMode || 'CLOSE').toUpperCase();

    // Loop smoothing: only enable Catmull-Rom when interpolationAlgorithm is explicitly configured
    // and not LINEAR. This keeps loop default behavior deterministic and lets authors opt-in.
    const loopInterpolationAlgorithm = config.interpolationAlgorithm
      ? String(config.interpolationAlgorithm).toUpperCase()
      : undefined;

    const shouldClose = loopMode !== 'RESTART';

    // CLOSE: include last->first segment so it keeps moving continuously.
    // RESTART: do not include last->first segment; it will teleport back to the first point.
    const closedPositions = shouldClose && cartPositions.length >= 2
      ? [...cartPositions, cartPositions[0]]
      : [...cartPositions];

    const spline = (() => {
      if (!loopInterpolationAlgorithm || loopInterpolationAlgorithm === 'LINEAR') return undefined;
      if (cartPositions.length < 3) return undefined;

      if (shouldClose) {
        // Add two extra points for smoother wrap-around.
        // points: p0..p(n-1), p0, p1
        const n = cartPositions.length;
        return new Cesium.CatmullRomSpline({
          times: Array.from({ length: n + 2 }, (_v, i) => i),
          points: [...cartPositions, cartPositions[0], cartPositions[1]],
        });
      }

      // RESTART mode: smooth only within the provided points (no wrap-around segment).
      const n = cartPositions.length;
      return new Cesium.CatmullRomSpline({
        times: Array.from({ length: n }, (_v, i) => i),
        points: [...cartPositions],
      });
    })();

    // CLOSE: N segments (including last->first). RESTART: N-1 segments.
    const segmentCount = Math.max(1, shouldClose ? cartPositions.length : cartPositions.length - 1);
    const position = new Cesium.CallbackProperty((time?: Cesium.JulianDate) => {
      if (!time) return cartPositions[0];
      const elapsed = Cesium.JulianDate.secondsDifference(time, now);
      const t = ((elapsed % dur) + dur) % dur; // keep in [0, dur)
      const total = t / dur;

      if (spline) {
        // RESTART: avoid evaluating exactly at the end to prevent clamping at last point.
        const u = shouldClose
          ? total * segmentCount // [0, N)
          : Math.min(total * segmentCount, segmentCount - 1e-9); // [0, N-1)
        return spline.evaluate(u);
      }

      const scaled = total * segmentCount;
      const idx = Math.min(segmentCount - 1, Math.max(0, Math.floor(scaled)));
      const localT = scaled - idx;
      const a = closedPositions[idx];
      const b = closedPositions[idx + 1];
      return Cesium.Cartesian3.lerp(a, b, localT, new Cesium.Cartesian3());
    }, false);

    const result: any = { position };

    if (config.velocityOrientation) {
      result.velocityOrientation = getVelocityOrientation(position);
    }

    return result;
  }

  const times: Array<Cesium.JulianDate | string | Date> = hasTimes
    ? config.times
    : config.positions.map((_p: any, idx: number) => {
        const t = (durationSeconds as number) * (idx / (config.positions.length - 1));
        return Cesium.JulianDate.addSeconds(now, t, new Cesium.JulianDate());
      });

  // Build sampled position property
  const positionProperty = CesiumTimeUtils.createSampledProperty('position');

  config.positions.forEach((pos: any, index: number) => {
    const rawTime = times[index];
    // Support numeric offsets (seconds) in addition to ISO strings.
    const time = typeof rawTime === 'number'
      ? Cesium.JulianDate.addSeconds(now, rawTime, new Cesium.JulianDate())
      : CesiumTimeUtils.toJulianDate(rawTime);
    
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

  // Allow configuring interpolation behavior for the sampled path.
  // Note: this only applies to non-loop mode (SampledProperty). Loop mode is a CallbackProperty.
  if (config.interpolationAlgorithm) {
    const algoKey = String(config.interpolationAlgorithm).toUpperCase();
    const interpolationAlgorithm =
      algoKey === 'LAGRANGE'
        ? Cesium.LagrangePolynomialApproximation
        : algoKey === 'HERMITE'
          ? Cesium.HermitePolynomialApproximation
          : Cesium.LinearApproximation;

    positionProperty.setInterpolationOptions({
      interpolationAlgorithm,
      interpolationDegree: typeof config.interpolationDegree === 'number' ? config.interpolationDegree : 1,
    });
  }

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
    const headingOffsetRad = Cesium.Math.toRadians(
      typeof config.velocityOrientationHeadingOffsetDeg === 'number'
        ? config.velocityOrientationHeadingOffsetDeg
        : 0
    );

    // Non-loop mode uses Cesium's built-in velocity orientation for sampled positions.
    // If a heading offset is specified (model forward axis mismatch), wrap it to apply
    // a correction rotation around local UP.
    const base = new Cesium.VelocityOrientationProperty(positionProperty);
    result.velocityOrientation = applyHeadingOffsetToOrientation(positionProperty, base, headingOffsetRad);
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
  positionProperty: any
): any {
  return new Cesium.VelocityVectorProperty(positionProperty, true);
}

