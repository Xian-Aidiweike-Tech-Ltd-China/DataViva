import * as Cesium from 'cesium';

/**
 * Time and clock utility functions for Cesium
 * Supports clock, timeline, animations, time-based properties
 */

export interface ClockConfig {
  startTime?: Cesium.JulianDate;
  stopTime?: Cesium.JulianDate;
  currentTime?: Cesium.JulianDate;
  clockRange?: Cesium.ClockRange;
  clockStep?: Cesium.ClockStep;
  multiplier?: number;
  shouldAnimate?: boolean;
}

export interface TimeIntervalConfig {
  start: Cesium.JulianDate | string | Date;
  stop: Cesium.JulianDate | string | Date;
  data?: any;
  isStartIncluded?: boolean;
  isStopIncluded?: boolean;
}

/**
 * Time and clock utility class
 */
export class CesiumTimeUtils {
  /**
   * Create a clock from configuration
   */
  static createClock(config: ClockConfig = {}): Cesium.Clock {
    const {
      startTime,
      stopTime,
      currentTime,
      clockRange = Cesium.ClockRange.LOOP_STOP,
      clockStep = Cesium.ClockStep.SYSTEM_CLOCK_MULTIPLIER,
      multiplier = 1.0,
      shouldAnimate = true,
    } = config;

    const now = Cesium.JulianDate.now();
    const start = startTime || Cesium.JulianDate.addDays(now, -1, new Cesium.JulianDate());
    const stop = stopTime || Cesium.JulianDate.addDays(now, 1, new Cesium.JulianDate());
    const current = currentTime || start;

    return new Cesium.Clock({
      startTime: start,
      stopTime: stop,
      currentTime: current,
      clockRange,
      clockStep,
      multiplier,
      shouldAnimate,
    });
  }

  /**
   * Create a time interval
   */
  static createTimeInterval(config: TimeIntervalConfig): Cesium.TimeInterval {
    const {
      start,
      stop,
      data,
      isStartIncluded = true,
      isStopIncluded = true,
    } = config;

    const startDate = this.toJulianDate(start);
    const stopDate = this.toJulianDate(stop);

    return new Cesium.TimeInterval({
      start: startDate,
      stop: stopDate,
      data,
      isStartIncluded,
      isStopIncluded,
    });
  }

  /**
   * Create a time interval collection
   */
  static createTimeIntervalCollection(intervals: TimeIntervalConfig[]): Cesium.TimeIntervalCollection {
    const collection = new Cesium.TimeIntervalCollection();
    
    intervals.forEach((interval) => {
      collection.addInterval(this.createTimeInterval(interval));
    });

    return collection;
  }

  /**
   * Convert various date formats to JulianDate
   */
  static toJulianDate(date: Cesium.JulianDate | string | Date): Cesium.JulianDate {
    if (date instanceof Cesium.JulianDate) {
      return date;
    }

    if (typeof date === 'string') {
      return Cesium.JulianDate.fromIso8601(date);
    }

    if (date instanceof Date) {
      return Cesium.JulianDate.fromDate(date);
    }

    throw new Error('Invalid date format');
  }

  /**
   * Create a time-based property (sampled property)
   */
  static createSampledProperty(type: 'position' | 'rotation' | 'scale' | 'color'): any {
    switch (type) {
      case 'position':
        return new Cesium.SampledProperty(Cesium.Cartesian3);

      case 'rotation':
        return new Cesium.SampledProperty(Cesium.Quaternion);

      case 'scale':
        return new Cesium.SampledProperty(Cesium.Cartesian3);

      case 'color':
        return new Cesium.SampledProperty(Cesium.Color);

      default:
        throw new Error(`Unknown property type: ${type}`);
    }
  }

  /**
   * Add sample to a sampled property
   */
  static addSample(
    property: any,
    time: Cesium.JulianDate | string | Date,
    value: any
  ): void {
    const julianDate = this.toJulianDate(time);
    property.addSample(julianDate, value);
  }

  /**
   * Create a path from positions and times
   */
  static createPath(
    positions: Cesium.Cartesian3[],
    times: (Cesium.JulianDate | string | Date)[]
  ): Cesium.PathGraphics {
    const sampledProperty = new Cesium.SampledProperty(Cesium.Cartesian3);

    positions.forEach((position, index) => {
      const time = this.toJulianDate(times[index] || times[0]);
      sampledProperty.addSample(time, position);
    });

    return new Cesium.PathGraphics({
      resolution: 120,
      material: new Cesium.PolylineGlowMaterialProperty({
        color: Cesium.Color.YELLOW,
        glowPower: 0.25,
      }),
      width: 10,
    });
  }

  /**
   * Create a velocity vector property
   */
  static createVelocityVectorProperty(
    positions: Cesium.Cartesian3[],
    times: (Cesium.JulianDate | string | Date)[]
  ): any {
    const sampledProperty = new Cesium.SampledProperty(Cesium.Cartesian3);

    positions.forEach((position, index) => {
      const time = this.toJulianDate(times[index] || times[0]);
      sampledProperty.addSample(time, position);
    });

    // VelocityVectorProperty requires PositionProperty, not SampledProperty directly
    // Create a path property first
    const pathProperty = new Cesium.PathGraphics({
      resolution: 120,
    });
    // @ts-ignore - position property assignment
    pathProperty.position = sampledProperty;
    
    return new Cesium.VelocityVectorProperty(sampledProperty as any, true);
  }

  /**
   * Create a time-varying material property
   */
  static createTimeVaryingMaterial(
    _materialType: string,
    values: Array<{ time: Cesium.JulianDate | string | Date; value: any }>
  ): any {
    const property = new Cesium.SampledProperty(Cesium.Color);

    values.forEach((item) => {
      const time = this.toJulianDate(item.time);
      property.addSample(time, item.value);
    });

    return property;
  }

  /**
   * Create a time interval material property
   */
  static createIntervalMaterial(
    intervals: Array<{
      start: Cesium.JulianDate | string | Date;
      stop: Cesium.JulianDate | string | Date;
      material: any;
    }>
  ): Cesium.TimeIntervalCollectionProperty {
    const property = new Cesium.TimeIntervalCollectionProperty();

    intervals.forEach((interval) => {
      const timeInterval = this.createTimeInterval({
        start: interval.start,
        stop: interval.stop,
        data: interval.material,
      });
      property.intervals.addInterval(timeInterval);
    });

    return property;
  }

  /**
   * Format JulianDate to string
   */
  static formatJulianDate(date: Cesium.JulianDate, format?: number): string {
    // toIso8601 second parameter is milliseconds, not format string
    return Cesium.JulianDate.toIso8601(date, format);
  }

  /**
   * Get current time as JulianDate
   */
  static now(): Cesium.JulianDate {
    return Cesium.JulianDate.now();
  }

  /**
   * Add time to a JulianDate
   */
  static addTime(
    date: Cesium.JulianDate,
    duration: { seconds?: number; days?: number; hours?: number; minutes?: number }
  ): Cesium.JulianDate {
    const result = date.clone();
    
    if (duration.seconds) {
      Cesium.JulianDate.addSeconds(date, duration.seconds, result);
    }
    if (duration.days) {
      Cesium.JulianDate.addDays(date, duration.days, result);
    }
    if (duration.hours) {
      Cesium.JulianDate.addHours(date, duration.hours, result);
    }
    if (duration.minutes) {
      Cesium.JulianDate.addMinutes(date, duration.minutes, result);
    }

    return result;
  }

  /**
   * Create a callback property (for computed values)
   */
  static createCallbackProperty<T>(
    callback: (time: Cesium.JulianDate | undefined, result?: T) => T
  ): any {
    return new Cesium.CallbackProperty(callback, false);
  }

  /**
   * Create a constant property
   */
  static createConstantProperty<T>(value: T): any {
    return new Cesium.ConstantProperty(value);
  }

  /**
   * Create a conditional property
   * Note: ConditionalProperty doesn't exist in current Cesium version
   * Using TimeIntervalCollectionProperty as alternative
   */
  static createConditionalProperty<T>(
    _condition: any,
    trueValue: T,
    _falseValue: T
  ): any {
    // ConditionalProperty doesn't exist, return a constant property with trueValue
    // In a real implementation, you'd use TimeIntervalCollectionProperty
    console.warn('[CesiumTimeUtils] ConditionalProperty not available, using constant property');
    return new Cesium.ConstantProperty(trueValue);
  }

  /**
   * Create a velocity orientation property (for entity orientation based on velocity)
   */
  static createVelocityOrientationProperty(
    positionProperty: any
  ): any {
    return new Cesium.VelocityOrientationProperty(positionProperty);
  }

  /**
   * Create a velocity reference frame property
   * Note: VelocityReferenceFrameProperty doesn't exist in current Cesium version
   */
  static createVelocityReferenceFrameProperty(
    _positionProperty: any
  ): any {
    // VelocityReferenceFrameProperty doesn't exist
    console.warn('[CesiumTimeUtils] VelocityReferenceFrameProperty not available');
    return null;
  }
}

