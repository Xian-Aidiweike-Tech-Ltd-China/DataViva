import type * as Cesium from 'cesium';

import {
  sanitizeCesiumData,
  sanitizeEntityArray,
  sanitizeEntityConfig,
} from '../../utils';

export function transformUnifiedDataToEntities(options: {
  unifiedData: any;
  config: any;
}): any[] {
  const { unifiedData, config } = options;

  if (!unifiedData) {
    return [];
  }

  // Sanitize input data first to prevent DataCloneError
  const sanitizedData = sanitizeCesiumData(unifiedData);

  // If data is already an array of entities, sanitize and return it
  if (Array.isArray(sanitizedData)) {
    return sanitizeEntityArray(sanitizedData);
  }

  // If data has entities property, sanitize and return it
  if (sanitizedData.entities && Array.isArray(sanitizedData.entities)) {
    return sanitizeEntityArray(sanitizedData.entities);
  }

  // If data has data property (UnifiedDataSet format), transform it
  if (unifiedData.data && Array.isArray(unifiedData.data)) {
    const entities: any[] = [];

    for (const dataPoint of unifiedData.data) {
      // Extract coordinates from data point
      const value = dataPoint.value || dataPoint;

      // Try to extract position information
      let position: any = null;

      // Check for various coordinate formats
      if (value.longitude !== undefined && value.latitude !== undefined) {
        position = {
          longitude: value.longitude,
          latitude: value.latitude,
          height: value.height || value.altitude || 0
        };
      } else if (value.lng !== undefined && value.lat !== undefined) {
        position = {
          longitude: value.lng,
          latitude: value.lat,
          height: value.height || value.altitude || 0
        };
      } else if (value.coordinates && Array.isArray(value.coordinates)) {
        // GeoJSON-style coordinates [lng, lat] or [lng, lat, height]
        position = {
          longitude: value.coordinates[0],
          latitude: value.coordinates[1],
          height: value.coordinates[2] || 0
        };
      } else if (value.position) {
        position = value.position;
      }

      if (position) {
        // Create entity configuration
        const entity: any = {
          id: dataPoint.id || value.id || `entity-${entities.length}`,
          type: value.type || config.defaultEntityType || 'point',
          position: position,
          properties: {
            ...(dataPoint.metadata || {}),
            ...(value.properties || {}),
            ...(value.metadata || {})
          }
        };

        // Add entity-specific properties
        if (value.name || dataPoint.name) {
          entity.properties.name = value.name || dataPoint.name;
        }

        // Add point styling if it's a point
        if (entity.type === 'point') {
          entity.point = value.point || config.defaultPointStyle || {
            pixelSize: 10,
            color: '#FF0000',
            outlineColor: '#FFFFFF',
            outlineWidth: 2
          };
        }

        // Add label if name is available
        if (entity.properties.name) {
          entity.label = value.label || config.defaultLabelStyle || {
            text: entity.properties.name,
            font: '14px sans-serif',
            fillColor: '#FFFFFF',
            outlineColor: '#000000',
            outlineWidth: 2
          };
        }

        entities.push(entity);
      }
    }

    return entities;
  }

  // If data is a single object with position, wrap it in an array
  if (unifiedData.longitude !== undefined && unifiedData.latitude !== undefined) {
    return [{
      id: unifiedData.id || 'entity-0',
      type: unifiedData.type || 'point',
      position: {
        longitude: unifiedData.longitude,
        latitude: unifiedData.latitude,
        height: unifiedData.height || unifiedData.altitude || 0
      },
      properties: unifiedData.properties || {}
    }];
  }

  return [];
}

export function extractEntityData(options: {
  cesium: typeof Cesium | null;
  metadataId: string;
  entity: any;
}): any {
  const { cesium, metadataId, entity } = options;

  if (!entity) {
    return null;
  }

  // If entity is already a plain object, return it
  if (typeof entity === 'object' && !entity.id && !entity.properties) {
    return entity;
  }

  // Extract basic properties
  const entityData: any = {
    id: entity.id || entity.id,
    name: entity.name || entity.name,
    properties: {},
    type: null
  };

  // Extract properties from Cesium Entity
  if (entity.properties) {
    // Cesium Entity properties can be a PropertyBag or plain object
    if (entity.properties.getValue) {
      // It's a PropertyBag, take a snapshot at the current time.
      // Important: PropertyBag.getValue expects a JulianDate (not a property name).
      try {
        if (cesium) {
          const CesiumLib = cesium;
          const snapshot = entity.properties.getValue(CesiumLib.JulianDate.now());
          if (snapshot && typeof snapshot === 'object') {
            entityData.properties = { ...snapshot };
          }
        }
      } catch (e) {
        // Ignore property extraction errors
      }
    } else if (typeof entity.properties === 'object') {
      // Plain object, use directly
      entityData.properties = { ...entity.properties };
    }
  }

  // Extract position if available
  if (entity.position) {
    try {
      // Cesium position can be a Property, get its value
      const position = entity.position.getValue ? entity.position.getValue() : entity.position;

      if (position && cesium) {
        const CesiumLib = cesium;
        // Convert Cartesian3 to Cartographic (longitude, latitude, height)
        const cartographic = CesiumLib.Cartographic.fromCartesian(position);
        entityData.position = {
          longitude: CesiumLib.Math.toDegrees(cartographic.longitude),
          latitude: CesiumLib.Math.toDegrees(cartographic.latitude),
          height: cartographic.height
        };
      } else if (position && position.longitude !== undefined) {
        // Already in lat/lng format
        entityData.position = {
          longitude: position.longitude,
          latitude: position.latitude,
          height: position.height || 0
        };
      }
    } catch (e) {
      console.warn(`[${metadataId}] Failed to extract position from entity:`, e);
    }
  }

  // Determine entity type based on available graphics
  if (entity.point) {
    entityData.type = 'point';
  } else if (entity.polyline) {
    entityData.type = 'polyline';
  } else if (entity.polygon) {
    entityData.type = 'polygon';
  } else if (entity.model) {
    entityData.type = 'model';
  } else if (entity.label) {
    entityData.type = 'label';
  } else if (entity.billboard) {
    entityData.type = 'billboard';
  } else {
    entityData.type = 'point'; // Default
  }

  // Extract description if available
  if (entity.description) {
    try {
      const description = entity.description.getValue ? entity.description.getValue() : entity.description;
      if (description) {
        entityData.description = typeof description === 'string' ? description : description.toString();
      }
    } catch (e) {
      // Ignore description extraction errors
    }
  }

  return entityData;
}

export async function addEntities(options: {
  viewer: Cesium.Viewer | null;
  cesium: typeof Cesium | null;
  metadataId: string;
  entities: any[];
  createEntity: (entityConfig: any) => Promise<any>;
}): Promise<void> {
  const { viewer, cesium, metadataId, entities, createEntity } = options;

  if (!viewer || !cesium) return;

  // Sanitize entities array to prevent DataCloneError when Cesium uses workers
  const sanitizedEntities = sanitizeEntityArray(entities);

  for (const entityConfig of sanitizedEntities) {
    try {
      const id = entityConfig?.id;
      if (id) {
        const existing = viewer.entities.getById(id);
        if (existing) {
          viewer.entities.remove(existing);
        }
      }
      // Sanitize individual entity config before creating
      const sanitizedConfig = sanitizeEntityConfig(entityConfig);
      const entity = await createEntity(sanitizedConfig);
      viewer?.entities.add(entity);
    } catch (error) {
      console.error(`[${metadataId}] Failed to create entity ${entityConfig?.id || 'unknown'}:`, error);
    }
  }
}

export async function createEntity(options: {
  viewer: Cesium.Viewer | null;
  cesium: typeof Cesium | null;
  modelLoader: any;
  geometryRenderer: any;
  coordinateManager: any;
  config: any;
  metadataId: string;
  entityConfig: any;
}): Promise<any> {
  const { viewer, cesium, modelLoader, geometryRenderer, coordinateManager, config, metadataId, entityConfig } = options;

  if (!cesium) throw new Error('Cesium not available');
  if (!modelLoader) throw new Error('Model loader not available');

  // Transform coordinates if needed
  const transformedEntityConfig = coordinateManager?.transformEntityCoordinates(entityConfig) || entityConfig;

  const CesiumLib = cesium;

  // For polygons and polylines, position is optional or calculated from positions
  // For points and models, position is required
  let position: any = undefined;
  if (transformedEntityConfig.position) {
    position = CesiumLib.Cartesian3.fromDegrees(
      transformedEntityConfig.position.longitude,
      transformedEntityConfig.position.latitude,
      transformedEntityConfig.position.height || 0
    );
  } else if (transformedEntityConfig.positions && transformedEntityConfig.positions.length > 0) {
    // Calculate center position from positions for polygons/polylines
    const centerLng = transformedEntityConfig.positions.reduce((sum: number, p: any) => sum + p.longitude, 0) / transformedEntityConfig.positions.length;
    const centerLat = transformedEntityConfig.positions.reduce((sum: number, p: any) => sum + p.latitude, 0) / transformedEntityConfig.positions.length;
    const centerHeight = transformedEntityConfig.positions[0]?.height || 0;
    position = CesiumLib.Cartesian3.fromDegrees(centerLng, centerLat, centerHeight);
  }

  const entityOptions: any = {
    id: entityConfig.id,
    properties: entityConfig.properties || {}
  };

  // Handle interactions configuration
  if (entityConfig.interactions) {
    // Store interactions in properties so it can be accessed during picking
    entityOptions.properties.interactions = entityConfig.interactions;

    // Set allowPicking based on clickable setting (for Cesium native entities)
    if (typeof entityConfig.interactions.clickable === 'boolean') {
      entityOptions.allowPicking = entityConfig.interactions.clickable;
    }
  }

  // Only set position if it exists (not required for polygons/polylines)
  if (position) {
    entityOptions.position = position;
  }

  switch (entityConfig.type) {
    case 'point':
      entityOptions.point = {
        pixelSize: entityConfig.point?.pixelSize || 10,
        color: entityConfig.point?.color ? (CesiumLib.Color as any)[entityConfig.point.color] : CesiumLib.Color.RED,
        outlineColor: entityConfig.point?.outlineColor ? (CesiumLib.Color as any)[entityConfig.point.outlineColor] : CesiumLib.Color.WHITE,
        outlineWidth: entityConfig.point?.outlineWidth || 2
      };
      break;

    case 'polyline':
      if (transformedEntityConfig.positions && Array.isArray(transformedEntityConfig.positions)) {
        const positions = transformedEntityConfig.positions.map((pos: any) =>
          CesiumLib.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
        );

        // Get color from material.color or style.material.color or style.color
        let lineColor = CesiumLib.Color.RED;
        if (transformedEntityConfig.material?.color) {
          lineColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.material.color);
          if (transformedEntityConfig.style?.opacity !== undefined) {
            lineColor = lineColor.withAlpha(transformedEntityConfig.style.opacity);
          }
        } else if (transformedEntityConfig.style?.material?.color) {
          lineColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.style.material.color);
          if (transformedEntityConfig.style.opacity !== undefined) {
            lineColor = lineColor.withAlpha(transformedEntityConfig.style.opacity);
          }
        } else if (transformedEntityConfig.style?.color) {
          lineColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.style.color);
          if (transformedEntityConfig.style.opacity !== undefined) {
            lineColor = lineColor.withAlpha(transformedEntityConfig.style.opacity);
          }
        }

        entityOptions.polyline = {
          positions: positions,
          width: transformedEntityConfig.style?.width || 5,
          material: lineColor
        };
      }
      break;

    case 'circle':
      if (transformedEntityConfig.position && transformedEntityConfig.circle) {
        const position = CesiumLib.Cartesian3.fromDegrees(
          transformedEntityConfig.position.longitude,
          transformedEntityConfig.position.latitude,
          transformedEntityConfig.position.height || 0
        );

        // Get radius in meters
        const radius = transformedEntityConfig.circle.radius || 100;

        // Get color and opacity
        let circleColor = CesiumLib.Color.RED.withAlpha(0.3);
        if (transformedEntityConfig.material?.color) {
          circleColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.material.color);
          const opacity = transformedEntityConfig.style?.opacity !== undefined
            ? transformedEntityConfig.style.opacity
            : 0.3;
          circleColor = circleColor.withAlpha(opacity);
        } else if (transformedEntityConfig.style?.color) {
          circleColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.style.color);
          const opacity = transformedEntityConfig.style.opacity !== undefined
            ? transformedEntityConfig.style.opacity
            : 0.3;
          circleColor = circleColor.withAlpha(opacity);
        }

        // Use Cesium's native ellipse support for circles (following Sandcastle example)
        // For circles, set both semiMajorAxis and semiMinorAxis to the same radius value
        entityOptions.position = position;
        entityOptions.ellipse = {
          semiMajorAxis: radius,
          semiMinorAxis: radius,
          material: circleColor,
          outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
          outlineColor: transformedEntityConfig.style?.outlineColor
            ? CesiumLib.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
            : circleColor,
          height: transformedEntityConfig.height || 0,
          extrudedHeight: transformedEntityConfig.extrudedHeight,
          heightReference: transformedEntityConfig.heightReference
            ? CesiumLib.HeightReference[transformedEntityConfig.heightReference as keyof typeof CesiumLib.HeightReference]
            : CesiumLib.HeightReference.NONE
        };
      }
      break;

    case 'ellipse':
      if (transformedEntityConfig.position && transformedEntityConfig.ellipse) {
        const position = CesiumLib.Cartesian3.fromDegrees(
          transformedEntityConfig.position.longitude,
          transformedEntityConfig.position.latitude,
          transformedEntityConfig.position.height || 0
        );

        const semiMajorAxis = transformedEntityConfig.ellipse.semiMajorAxis || 500;
        const semiMinorAxis = transformedEntityConfig.ellipse.semiMinorAxis || 300;
        const rotation = transformedEntityConfig.ellipse.rotation || 0;

        let ellipseColor = CesiumLib.Color.BLUE.withAlpha(0.5);
        if (transformedEntityConfig.material?.color) {
          ellipseColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.material.color);
          const opacity = transformedEntityConfig.style?.opacity !== undefined ? transformedEntityConfig.style.opacity : 0.5;
          ellipseColor = ellipseColor.withAlpha(opacity);
        }

        entityOptions.position = position;
        entityOptions.ellipse = {
          semiMajorAxis: semiMajorAxis,
          semiMinorAxis: semiMinorAxis,
          rotation: CesiumLib.Math.toRadians(rotation),
          material: ellipseColor,
          outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
          outlineColor: transformedEntityConfig.style?.outlineColor
            ? CesiumLib.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
            : ellipseColor,
          height: transformedEntityConfig.height || 0,
          extrudedHeight: transformedEntityConfig.extrudedHeight,
          heightReference: transformedEntityConfig.heightReference
            ? CesiumLib.HeightReference[transformedEntityConfig.heightReference as keyof typeof CesiumLib.HeightReference]
            : CesiumLib.HeightReference.NONE
        };
      }
      break;

    case 'box':
      if (transformedEntityConfig.position && transformedEntityConfig.box) {
        const position = CesiumLib.Cartesian3.fromDegrees(
          transformedEntityConfig.position.longitude,
          transformedEntityConfig.position.latitude,
          transformedEntityConfig.position.height || 0
        );

        const dimensions = transformedEntityConfig.box.dimensions || { x: 100, y: 100, z: 100 };
        let boxColor = CesiumLib.Color.YELLOW.withAlpha(0.8);
        if (transformedEntityConfig.material?.color) {
          boxColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.material.color);
          const opacity = transformedEntityConfig.style?.opacity !== undefined ? transformedEntityConfig.style.opacity : 0.8;
          boxColor = boxColor.withAlpha(opacity);
        }

        entityOptions.position = position;
        entityOptions.box = {
          dimensions: new CesiumLib.Cartesian3(dimensions.x, dimensions.y, dimensions.z),
          material: boxColor,
          outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
          outlineColor: transformedEntityConfig.style?.outlineColor
            ? CesiumLib.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
            : CesiumLib.Color.BLACK
        };
      }
      break;

    case 'cylinder':
      if (transformedEntityConfig.position && transformedEntityConfig.cylinder) {
        const position = CesiumLib.Cartesian3.fromDegrees(
          transformedEntityConfig.position.longitude,
          transformedEntityConfig.position.latitude,
          transformedEntityConfig.position.height || 0
        );

        const topRadius = transformedEntityConfig.cylinder.topRadius || 50;
        const bottomRadius = transformedEntityConfig.cylinder.bottomRadius || 50;
        const length = transformedEntityConfig.cylinder.length || 100;
        let cylinderColor = CesiumLib.Color.CYAN.withAlpha(0.8);
        if (transformedEntityConfig.material?.color) {
          cylinderColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.material.color);
          const opacity = transformedEntityConfig.style?.opacity !== undefined ? transformedEntityConfig.style.opacity : 0.8;
          cylinderColor = cylinderColor.withAlpha(opacity);
        }

        entityOptions.position = position;
        entityOptions.cylinder = {
          topRadius: topRadius,
          bottomRadius: bottomRadius,
          length: length,
          material: cylinderColor,
          outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
          outlineColor: transformedEntityConfig.style?.outlineColor
            ? CesiumLib.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
            : CesiumLib.Color.BLACK
        };
      }
      break;

    case 'corridor':
      if (transformedEntityConfig.positions && Array.isArray(transformedEntityConfig.positions)) {
        const positions = transformedEntityConfig.positions.map((pos: any) =>
          CesiumLib.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
        );

        const width = transformedEntityConfig.corridor?.width || 100;
        let corridorColor = CesiumLib.Color.ORANGE.withAlpha(0.7);
        if (transformedEntityConfig.material?.color) {
          corridorColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.material.color);
          const opacity = transformedEntityConfig.style?.opacity !== undefined ? transformedEntityConfig.style.opacity : 0.7;
          corridorColor = corridorColor.withAlpha(opacity);
        }

        entityOptions.corridor = {
          positions: positions,
          width: width,
          material: corridorColor,
          outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
          outlineColor: transformedEntityConfig.style?.outlineColor
            ? CesiumLib.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
            : CesiumLib.Color.BLACK,
          height: transformedEntityConfig.height || 0,
          extrudedHeight: transformedEntityConfig.extrudedHeight,
          heightReference: transformedEntityConfig.heightReference
            ? CesiumLib.HeightReference[transformedEntityConfig.heightReference as keyof typeof CesiumLib.HeightReference]
            : CesiumLib.HeightReference.NONE
        };
      }
      break;

    case 'wall':
      if (transformedEntityConfig.positions && Array.isArray(transformedEntityConfig.positions)) {
        const positions = transformedEntityConfig.positions.map((pos: any) =>
          CesiumLib.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
        );

        const maximumHeights = transformedEntityConfig.wall?.maximumHeights || positions.map(() => 100);
        const minimumHeights = transformedEntityConfig.wall?.minimumHeights || positions.map(() => 0);

        let wallColor = CesiumLib.Color.PURPLE.withAlpha(0.8);
        if (transformedEntityConfig.material?.color) {
          wallColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.material.color);
          const opacity = transformedEntityConfig.style?.opacity !== undefined ? transformedEntityConfig.style.opacity : 0.8;
          wallColor = wallColor.withAlpha(opacity);
        }

        entityOptions.wall = {
          positions: positions,
          maximumHeights: maximumHeights,
          minimumHeights: minimumHeights,
          material: wallColor,
          outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
          outlineColor: transformedEntityConfig.style?.outlineColor
            ? CesiumLib.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
            : CesiumLib.Color.BLACK
        };
      }
      break;

    case 'rectangle':
      if (transformedEntityConfig.position && transformedEntityConfig.rectangle) {
        const position = CesiumLib.Cartesian3.fromDegrees(
          transformedEntityConfig.position.longitude,
          transformedEntityConfig.position.latitude,
          transformedEntityConfig.position.height || 0
        );

        const coordinates = transformedEntityConfig.rectangle.coordinates || {
          west: transformedEntityConfig.position.longitude - 0.01,
          south: transformedEntityConfig.position.latitude - 0.01,
          east: transformedEntityConfig.position.longitude + 0.01,
          north: transformedEntityConfig.position.latitude + 0.01
        };

        let rectangleColor = CesiumLib.Color.GREEN.withAlpha(0.7);
        if (transformedEntityConfig.material?.color) {
          rectangleColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.material.color);
          const opacity = transformedEntityConfig.style?.opacity !== undefined ? transformedEntityConfig.style.opacity : 0.7;
          rectangleColor = rectangleColor.withAlpha(opacity);
        }

        entityOptions.position = position;
        entityOptions.rectangle = {
          coordinates: CesiumLib.Rectangle.fromDegrees(
            coordinates.west,
            coordinates.south,
            coordinates.east,
            coordinates.north
          ),
          material: rectangleColor,
          outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
          outlineColor: transformedEntityConfig.style?.outlineColor
            ? CesiumLib.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
            : CesiumLib.Color.BLACK,
          height: transformedEntityConfig.height || 0,
          extrudedHeight: transformedEntityConfig.extrudedHeight,
          heightReference: transformedEntityConfig.heightReference
            ? CesiumLib.HeightReference[transformedEntityConfig.heightReference as keyof typeof CesiumLib.HeightReference]
            : CesiumLib.HeightReference.NONE
        };
      }
      break;

    case 'label':
      if (transformedEntityConfig.position) {
        const position = CesiumLib.Cartesian3.fromDegrees(
          transformedEntityConfig.position.longitude,
          transformedEntityConfig.position.latitude,
          transformedEntityConfig.position.height || 0
        );

        entityOptions.position = position;
        entityOptions.label = {
          text: transformedEntityConfig.label?.text || transformedEntityConfig.properties?.name || transformedEntityConfig.id,
          font: transformedEntityConfig.label?.font || '16px sans-serif',
          fillColor: transformedEntityConfig.label?.fillColor
            ? CesiumLib.Color.fromCssColorString(transformedEntityConfig.label.fillColor)
            : CesiumLib.Color.WHITE,
          outlineColor: transformedEntityConfig.label?.outlineColor
            ? CesiumLib.Color.fromCssColorString(transformedEntityConfig.label.outlineColor)
            : CesiumLib.Color.BLACK,
          outlineWidth: transformedEntityConfig.label?.outlineWidth || 2,
          style: transformedEntityConfig.label?.style
            ? CesiumLib.LabelStyle[transformedEntityConfig.label.style as keyof typeof CesiumLib.LabelStyle]
            : CesiumLib.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: transformedEntityConfig.label?.verticalOrigin
            ? CesiumLib.VerticalOrigin[transformedEntityConfig.label.verticalOrigin as keyof typeof CesiumLib.VerticalOrigin]
            : CesiumLib.VerticalOrigin.BOTTOM,
          horizontalOrigin: transformedEntityConfig.label?.horizontalOrigin
            ? CesiumLib.HorizontalOrigin[transformedEntityConfig.label.horizontalOrigin as keyof typeof CesiumLib.HorizontalOrigin]
            : CesiumLib.HorizontalOrigin.CENTER,
          pixelOffset: transformedEntityConfig.label?.pixelOffset
            ? new CesiumLib.Cartesian2(transformedEntityConfig.label.pixelOffset.x || 0, transformedEntityConfig.label.pixelOffset.y || 0)
            : new CesiumLib.Cartesian2(0, 0),
          scale: transformedEntityConfig.label?.scale || 1.0,
          heightReference: transformedEntityConfig.heightReference
            ? CesiumLib.HeightReference[transformedEntityConfig.heightReference as keyof typeof CesiumLib.HeightReference]
            : CesiumLib.HeightReference.NONE
        };
      }
      break;

    case 'billboard':
      if (transformedEntityConfig.position) {
        const position = CesiumLib.Cartesian3.fromDegrees(
          transformedEntityConfig.position.longitude,
          transformedEntityConfig.position.latitude,
          transformedEntityConfig.position.height || 0
        );

        entityOptions.position = position;
        entityOptions.billboard = {
          image: transformedEntityConfig.billboard?.image || transformedEntityConfig.billboard?.imageUrl || '',
          scale: transformedEntityConfig.billboard?.scale || 1.0,
          rotation: transformedEntityConfig.billboard?.rotation
            ? CesiumLib.Math.toRadians(transformedEntityConfig.billboard.rotation)
            : 0,
          alignedAxis: transformedEntityConfig.billboard?.alignedAxis
            ? new CesiumLib.Cartesian3(
                transformedEntityConfig.billboard.alignedAxis.x || 0,
                transformedEntityConfig.billboard.alignedAxis.y || 0,
                transformedEntityConfig.billboard.alignedAxis.z || 0
              )
            : undefined,
          width: transformedEntityConfig.billboard?.width,
          height: transformedEntityConfig.billboard?.height,
          color: transformedEntityConfig.billboard?.color
            ? CesiumLib.Color.fromCssColorString(transformedEntityConfig.billboard.color)
            : CesiumLib.Color.WHITE,
          verticalOrigin: transformedEntityConfig.billboard?.verticalOrigin
            ? CesiumLib.VerticalOrigin[transformedEntityConfig.billboard.verticalOrigin as keyof typeof CesiumLib.VerticalOrigin]
            : CesiumLib.VerticalOrigin.CENTER,
          horizontalOrigin: transformedEntityConfig.billboard?.horizontalOrigin
            ? CesiumLib.HorizontalOrigin[transformedEntityConfig.billboard.horizontalOrigin as keyof typeof CesiumLib.HorizontalOrigin]
            : CesiumLib.HorizontalOrigin.CENTER,
          pixelOffset: transformedEntityConfig.billboard?.pixelOffset
            ? new CesiumLib.Cartesian2(transformedEntityConfig.billboard.pixelOffset.x || 0, transformedEntityConfig.billboard.pixelOffset.y || 0)
            : new CesiumLib.Cartesian2(0, 0),
          heightReference: transformedEntityConfig.heightReference
            ? CesiumLib.HeightReference[transformedEntityConfig.heightReference as keyof typeof CesiumLib.HeightReference]
            : CesiumLib.HeightReference.NONE
        };
      }
      break;

    case 'polylineVolume':
      if (transformedEntityConfig.positions && Array.isArray(transformedEntityConfig.positions) && transformedEntityConfig.polylineVolume) {
        const positions = transformedEntityConfig.positions.map((pos: any) =>
          CesiumLib.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
        );

        const shape = transformedEntityConfig.polylineVolume.shape || [
          new CesiumLib.Cartesian2(-50, -50),
          new CesiumLib.Cartesian2(50, -50),
          new CesiumLib.Cartesian2(50, 50),
          new CesiumLib.Cartesian2(-50, 50)
        ];

        let volumeColor = CesiumLib.Color.BLUE.withAlpha(0.7);
        if (transformedEntityConfig.material?.color) {
          volumeColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.material.color);
          const opacity = transformedEntityConfig.style?.opacity !== undefined ? transformedEntityConfig.style.opacity : 0.7;
          volumeColor = volumeColor.withAlpha(opacity);
        }

        entityOptions.polylineVolume = {
          positions: positions,
          shape: shape.map((pt: any) =>
            pt instanceof CesiumLib.Cartesian2
              ? pt
              : new CesiumLib.Cartesian2(pt.x || 0, pt.y || 0)
          ),
          material: volumeColor,
          outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
          outlineColor: transformedEntityConfig.style?.outlineColor
            ? CesiumLib.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
            : CesiumLib.Color.BLACK
        };
      }
      break;

    case 'polygon':
      if (transformedEntityConfig.positions && Array.isArray(transformedEntityConfig.positions)) {
        // Check if we should use Three.js renderer
        const useThreeJS = geometryRenderer?.shouldUseThreeJS('polygon', {
          ...transformedEntityConfig,
          geometryRenderer: config.geometryRenderer
        }) || false;

        if (useThreeJS && geometryRenderer) {
          // Use Three.js for complex polygons
          try {
            const geometry = geometryRenderer.createPolygonGeometry(transformedEntityConfig.positions);

            const renderOptions = {
              color: transformedEntityConfig.material?.color || transformedEntityConfig.style?.color || '#00ff00',
              opacity: transformedEntityConfig.style?.opacity !== undefined
                ? transformedEntityConfig.style.opacity
                : 0.7,
              height: transformedEntityConfig.height || 0,
              extrudedHeight: transformedEntityConfig.extrudedHeight,
              material: transformedEntityConfig.material || transformedEntityConfig.style?.material
            };

            // Get center position for positioning
            const centerPos = transformedEntityConfig.position || {
              longitude: transformedEntityConfig.positions.reduce((sum: number, p: any) => sum + p.longitude, 0) / transformedEntityConfig.positions.length,
              latitude: transformedEntityConfig.positions.reduce((sum: number, p: any) => sum + p.latitude, 0) / transformedEntityConfig.positions.length,
              height: transformedEntityConfig.positions[0]?.height || 0
            };

            const cesiumEntity = geometryRenderer.renderGeometryToCesium(
              geometry,
              renderOptions,
              centerPos
            );
            return cesiumEntity;
          } catch (error) {
            console.error(`[${metadataId}] Three.js rendering failed, falling back to Cesium:`, error);
            // Fall through to Cesium rendering
          }
        }

        // Use Cesium for simple polygons (default)
        // Following Cesium Sandcastle patterns: convert positions to Cartesian3
        const positions = transformedEntityConfig.positions.map((pos: any) =>
          CesiumLib.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
        );

        // Get color from material.color or style.material.color or style.color
        let polygonColor = CesiumLib.Color.BLUE.withAlpha(0.5);
        let opacity = 0.5; // Default opacity

        if (transformedEntityConfig.material?.color) {
          polygonColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.material.color);
          opacity = transformedEntityConfig.style?.opacity !== undefined
            ? transformedEntityConfig.style.opacity
            : 0.7;
          polygonColor = polygonColor.withAlpha(opacity);
        } else if (transformedEntityConfig.style?.material?.color) {
          polygonColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.style.material.color);
          opacity = transformedEntityConfig.style.opacity !== undefined
            ? transformedEntityConfig.style.opacity
            : 0.7;
          polygonColor = polygonColor.withAlpha(opacity);
        } else if (transformedEntityConfig.style?.color) {
          polygonColor = CesiumLib.Color.fromCssColorString(transformedEntityConfig.style.color);
          opacity = transformedEntityConfig.style.opacity !== undefined
            ? transformedEntityConfig.style.opacity
            : 0.7;
          polygonColor = polygonColor.withAlpha(opacity);
        }

        // Following Cesium API: PolygonHierarchy automatically closes the polygon
        // Don't manually close - PolygonHierarchy handles it
        const hierarchy = new CesiumLib.PolygonHierarchy(positions);

        // Determine default height reference based on terrain
        // If terrain is enabled (not ellipsoid), default to CLAMP_TO_GROUND
        // Otherwise, use NONE for absolute positioning
        const isTerrainEnabled = viewer?.terrainProvider &&
          !(viewer.terrainProvider instanceof CesiumLib.EllipsoidTerrainProvider);
        const defaultHeightReference = isTerrainEnabled && !transformedEntityConfig.heightReference
          ? CesiumLib.HeightReference.CLAMP_TO_GROUND
          : transformedEntityConfig.heightReference
            ? CesiumLib.HeightReference[transformedEntityConfig.heightReference as keyof typeof CesiumLib.HeightReference]
            : CesiumLib.HeightReference.NONE;

        // Following Cesium Sandcastle patterns for polygon entity creation
        entityOptions.polygon = {
          hierarchy: hierarchy,
          material: polygonColor,
          outline: transformedEntityConfig.style?.outline !== undefined ? transformedEntityConfig.style.outline : true,
          outlineColor: transformedEntityConfig.style?.outlineColor
            ? CesiumLib.Color.fromCssColorString(transformedEntityConfig.style.outlineColor)
            : CesiumLib.Color.BLACK,
          height: transformedEntityConfig.height || 0,
          extrudedHeight: transformedEntityConfig.extrudedHeight,
          perPositionHeight: transformedEntityConfig.perPositionHeight || false,
          heightReference: defaultHeightReference
        };
      }
      break;

    case 'model':
      if (entityConfig.modelUrl) {
        try {
          // Use hybrid model loader for 3D models
          // Note: Don't pass geographic position (longitude/latitude/height) to Three.js loader
          // Geographic position is only used when creating the Cesium primitive
          const modelResult = await modelLoader.loadModel(entityConfig.modelUrl, {
            scale: entityConfig.scale || 1.0,
            // position: entityConfig.position, // Geographic position not applicable to Three.js local space
            rotation: entityConfig.rotation,
            ...config.modelLoader?.threejsOptions
          });

          if (modelResult.success) {
            if (modelLoader.isCesiumFormat(modelResult.format)) {
              // Use Cesium's native model loading
              entityOptions.model = modelResult.model;
            } else {
              // Convert Three.js model to Cesium primitive
              // Pass the user scale for billboard display size
              // Use transformedEntityConfig.position which has been transformed to WGS84
              const cesiumPrimitive = modelLoader.createCesiumPrimitiveFromThreeJS(
                modelResult.model,
                cesium,
                transformedEntityConfig.position,
                { scale: entityConfig.scale || 1.0 }
              );
              return cesiumPrimitive;
            }
          } else {
            console.error(`[${metadataId}] Failed to load model:`, modelResult.error);
            // Fallback to point marker
            entityOptions.point = {
              pixelSize: 15,
              color: CesiumLib.Color.RED,
              outlineColor: CesiumLib.Color.WHITE,
              outlineWidth: 2
            };
          }
        } catch (error) {
          console.error(`[${metadataId}] Error loading model ${entityConfig.modelUrl}:`, error);
          // Fallback to point marker
          entityOptions.point = {
            pixelSize: 15,
            color: CesiumLib.Color.RED,
            outlineColor: CesiumLib.Color.WHITE,
            outlineWidth: 2
          };
        }
      }
      break;
  }

  return new CesiumLib.Entity(entityOptions);
}
