import * as Cesium from 'cesium';

/**
 * Enhanced Entity utilities
 * Supports clamping, availability, hierarchy, and advanced features
 */

export interface EntityClampingConfig {
  type: 'terrain' | '3dtiles' | 'both' | 'none';
  offset?: number;
}

export interface EntityAvailabilityConfig {
  start?: Cesium.JulianDate | string | Date;
  stop?: Cesium.JulianDate | string | Date;
}

/**
 * Enhanced Entity utility class
 */
export class CesiumEntityEnhancementUtils {
  /**
   * Clamp entity to terrain
   */
  static clampEntityToTerrain(
    entity: Cesium.Entity,
    config: EntityClampingConfig = { type: 'terrain', offset: 0 }
  ): void {
    const { type, offset = 0 } = config;

    if (entity.polyline) {
      // Wrap in ConstantProperty for type compatibility
      entity.polyline.clampToGround = new Cesium.ConstantProperty(type === 'terrain' || type === 'both') as any;
      if ((type === 'terrain' || type === 'both') && offset !== 0) {
        // @ts-ignore - height property may not exist on PolylineGraphics
      entity.polyline.height = new Cesium.ConstantProperty(offset) as any;
      }
    }

    if (entity.polygon) {
      // heightReference needs to be Property type
      const heightRef = type === 'terrain' || type === 'both'
        ? Cesium.HeightReference.CLAMP_TO_GROUND
        : Cesium.HeightReference.NONE;
      entity.polygon.heightReference = new Cesium.ConstantProperty(heightRef) as any;
      if (offset !== 0) {
        entity.polygon.height = new Cesium.ConstantProperty(offset) as any;
      }
    }

    if (entity.point) {
      entity.point.heightReference = new Cesium.ConstantProperty(
        type === 'terrain' || type === 'both'
          ? Cesium.HeightReference.CLAMP_TO_GROUND
          : Cesium.HeightReference.NONE
      ) as any;
      if (offset !== 0 && entity.position) {
        // Update position height
        const currentPosition = entity.position.getValue(Cesium.JulianDate.now());
        if (currentPosition) {
          const cartographic = Cesium.Cartographic.fromCartesian(currentPosition);
          cartographic.height = offset;
          entity.position = new Cesium.ConstantPositionProperty(Cesium.Cartographic.toCartesian(cartographic));
        }
      }
    }

    if (entity.label) {
      entity.label.heightReference = new Cesium.ConstantProperty(
        type === 'terrain' || type === 'both'
          ? Cesium.HeightReference.CLAMP_TO_GROUND
          : Cesium.HeightReference.NONE
      ) as any;
    }

    if (entity.billboard) {
      entity.billboard.heightReference = new Cesium.ConstantProperty(
        type === 'terrain' || type === 'both'
          ? Cesium.HeightReference.CLAMP_TO_GROUND
          : Cesium.HeightReference.NONE
      ) as any;
    }

    if (entity.model) {
      entity.model.heightReference = new Cesium.ConstantProperty(
        type === 'terrain' || type === 'both'
          ? Cesium.HeightReference.CLAMP_TO_GROUND
          : Cesium.HeightReference.NONE
      ) as any;
    }
  }

  /**
   * Clamp entity to 3D Tiles
   */
  static clampEntityTo3DTiles(
    entity: Cesium.Entity,
    _tilesets: Cesium.Cesium3DTileset[],
    config: EntityClampingConfig = { type: '3dtiles', offset: 0 }
  ): void {
    const { type, offset = 0 } = config;

    if (type !== '3dtiles' && type !== 'both') {
      return;
    }

    // For 3D Tiles clamping, we need to use classification
    if (entity.polyline) {
      entity.polyline.classificationType = new Cesium.ConstantProperty(Cesium.ClassificationType.CESIUM_3D_TILE) as any;
      if (offset !== 0) {
        // @ts-ignore - height property may not exist on PolylineGraphics
        entity.polyline.height = new Cesium.ConstantProperty(offset) as any;
      }
    }

    if (entity.polygon) {
      entity.polygon.classificationType = new Cesium.ConstantProperty(Cesium.ClassificationType.CESIUM_3D_TILE) as any;
      if (offset !== 0) {
        entity.polygon.height = new Cesium.ConstantProperty(offset) as any;
      }
    }
  }

  /**
   * Set entity availability (time-based visibility)
   */
  static setEntityAvailability(
    entity: Cesium.Entity,
    config: EntityAvailabilityConfig
  ): void {
    if (!config.start && !config.stop) {
      entity.availability = undefined;
      return;
    }

    const { start, stop } = config;
    const startDate = start
      ? start instanceof Cesium.JulianDate
        ? start
        : typeof start === 'string'
        ? Cesium.JulianDate.fromIso8601(start)
        : Cesium.JulianDate.fromDate(start)
      : undefined;

    const stopDate = stop
      ? stop instanceof Cesium.JulianDate
        ? stop
        : typeof stop === 'string'
        ? Cesium.JulianDate.fromIso8601(stop)
        : Cesium.JulianDate.fromDate(stop)
      : undefined;

    if (startDate && stopDate) {
      entity.availability = new Cesium.TimeIntervalCollection([
        new Cesium.TimeInterval({
          start: startDate,
          stop: stopDate,
        })
      ]);
    } else if (startDate) {
      entity.availability = new Cesium.TimeIntervalCollection([
        new Cesium.TimeInterval({
          start: startDate,
          stop: Cesium.JulianDate.addDays(startDate, 1, new Cesium.JulianDate()),
        })
      ]);
    } else if (stopDate) {
      entity.availability = new Cesium.TimeIntervalCollection([
        new Cesium.TimeInterval({
          start: Cesium.JulianDate.addDays(stopDate, -1, new Cesium.JulianDate()),
          stop: stopDate,
        })
      ]);
    }
  }

  /**
   * Create entity hierarchy (parent-child relationships)
   */
  static setEntityParent(
    child: Cesium.Entity,
    parent: Cesium.Entity
  ): void {
    // Cesium doesn't have built-in parent-child, but we can use properties
    child.parent = parent;
    
    // Update child position relative to parent
    if (parent.position && child.position) {
      const parentPosition = parent.position.getValue(Cesium.JulianDate.now());
      const childPosition = child.position.getValue(Cesium.JulianDate.now());
      
      // Store relative position
      if (childPosition && parentPosition) {
        (child as any).__relativePosition = Cesium.Cartesian3.subtract(
          childPosition,
          parentPosition,
          new Cesium.Cartesian3()
        );
      }
    }
  }

  /**
   * Update child entity positions relative to parent
   */
  static updateEntityHierarchy(
    parent: Cesium.Entity,
    children: Cesium.Entity[]
  ): void {
    if (!parent.position) return;

    const parentPosition = parent.position.getValue(Cesium.JulianDate.now());
    const currentTime = Cesium.JulianDate.now();

    children.forEach((child) => {
      if (child.parent === parent && (child as any).__relativePosition) {
        const relativePosition = (child as any).__relativePosition as Cesium.Cartesian3;
        if (relativePosition && parentPosition) {
          const newPosition = Cesium.Cartesian3.add(
            parentPosition,
            relativePosition,
            new Cesium.Cartesian3()
          );

          if (child.position instanceof Cesium.ConstantProperty) {
            child.position = new Cesium.ConstantProperty(newPosition) as any;
          } else if (child.position && 'setValue' in child.position) {
            // Update existing position property
            (child.position as any).setValue(currentTime, newPosition);
          }
        }
      }
    });
  }

  /**
   * Get all child entities
   */
  static getChildEntities(
    parent: Cesium.Entity,
    entities: Cesium.EntityCollection
  ): Cesium.Entity[] {
    return Array.from(entities.values).filter(
      (entity) => (entity as any).parent === parent
    );
  }

  /**
   * Remove parent-child relationship
   */
  static removeEntityParent(child: Cesium.Entity): void {
    child.parent = undefined;
    delete (child as any).__relativePosition;
  }

  /**
   * Create entity with velocity vector
   */
  static createEntityWithVelocity(
    positionProperty: Cesium.PositionProperty,
    options?: {
      show?: boolean;
      length?: number;
      color?: Cesium.Color;
    }
  ): Cesium.Entity {
    const {
      show = true,
      length: _length = 1000.0,
      color = Cesium.Color.YELLOW,
    } = options || {};

    const velocityVectorProperty = new Cesium.VelocityVectorProperty(
      positionProperty,
      true
    );

    return new Cesium.Entity({
      polyline: {
        positions: [
          positionProperty,
          velocityVectorProperty,
        ] as any,
        width: 2,
        material: color,
        show,
      },
    });
  }

  /**
   * Create entity with orientation from velocity
   */
  static createEntityWithVelocityOrientation(
    positionProperty: Cesium.PositionProperty,
    options?: {
      modelUrl?: string;
      scale?: number;
    }
  ): Cesium.Entity {
    const {
      modelUrl,
      scale = 1.0,
    } = options || {};

    const velocityOrientationProperty = new Cesium.VelocityOrientationProperty(
      positionProperty
    );

    const entity = new Cesium.Entity({
      position: positionProperty,
      orientation: velocityOrientationProperty,
    });

    if (modelUrl) {
      entity.model = {
        uri: new Cesium.ConstantProperty(modelUrl),
        scale: new Cesium.ConstantProperty(scale),
      } as any;
    }

    return entity;
  }
}

