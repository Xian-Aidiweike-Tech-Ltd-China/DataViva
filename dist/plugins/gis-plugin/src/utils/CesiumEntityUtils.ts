import * as Cesium from 'cesium';

/**
 * Entity configuration types
 */
export interface EntityConfig {
  id: string;
  type: 'point' | 'polyline' | 'polygon' | 'model';
  position?: {
    longitude: number;
    latitude: number;
    height: number;
    coordinateSystem?: string;
  };
  positions?: Array<{
    longitude: number;
    latitude: number;
    height: number;
    coordinateSystem?: string;
  }>;
  properties?: Record<string, any>;
  point?: {
    pixelSize?: number;
    color?: string;
    outlineColor?: string;
    outlineWidth?: number;
    heightReference?: string;
  };
  label?: {
    text?: string;
    font?: string;
    fillColor?: string;
    outlineColor?: string;
    outlineWidth?: number;
    style?: string;
    verticalOrigin?: string;
    horizontalOrigin?: string;
    pixelOffset?: { x: number; y: number };
  };
  material?: {
    color?: string;
  };
  modelUrl?: string;
  scale?: number;
}

/**
 * Entity utility functions for Cesium
 */
export class CesiumEntityUtils {
  /**
   * Create entity from configuration
   */
  static createEntityFromConfig(entityConfig: EntityConfig): Cesium.Entity | null {
    if (!Cesium) return null;

    // Validate entity config
    if (!entityConfig) {
      console.error('[CesiumMap] Entity config is undefined');
      return null;
    }

    // Check for position data - different entity types use different properties
    let positionData = null;
    let coordinateSystem = 'WGS84';
    
    if (entityConfig.position) {
      // Point entities use 'position'
      positionData = entityConfig.position;
      coordinateSystem = entityConfig.position.coordinateSystem || 'WGS84';
    } else if (entityConfig.positions && Array.isArray(entityConfig.positions) && entityConfig.positions.length > 0) {
      // Polygon/polyline entities use 'positions' array
      const firstPos = entityConfig.positions[0] as any;
      positionData = firstPos; // Use first position for coordinate system detection
      coordinateSystem = firstPos?.coordinateSystem || 'WGS84';
    } else {
      console.error('[CesiumMap] Entity has no position or positions data for entity:', entityConfig.id);
      console.error('[CesiumMap] Entity config:', entityConfig);
      return null;
    }

    if (!positionData) {
      console.error('[CesiumMap] Entity position data is invalid for entity:', entityConfig.id);
      return null;
    }

    // Handle coordinate transformation based on entity type
    if (entityConfig.type === 'polygon' || entityConfig.type === 'polyline') {
      // For polygons and polylines, transform all positions
      
      // Transform all positions if needed
      if (coordinateSystem !== 'WGS84') {
        try {
          const coordtransform = require('coordtransform');
          if (entityConfig.positions) {
            entityConfig.positions = entityConfig.positions.map((pos: any) => {
              let transformedLng = pos.longitude;
              let transformedLat = pos.latitude;
              
              if (coordinateSystem === 'GCJ02') {
                [transformedLng, transformedLat] = coordtransform.gcj02towgs84(pos.longitude, pos.latitude);
              } else if (coordinateSystem === 'BD09') {
                [transformedLng, transformedLat] = coordtransform.bd09towgs84(pos.longitude, pos.latitude);
              }
              
              return {
                ...pos,
                longitude: transformedLng,
                latitude: transformedLat,
                coordinateSystem: 'WGS84'
              };
            });
          }
        } catch (error) {
          console.warn(`[CesiumMap] Failed to transform coordinates for ${entityConfig.id}:`, error);
        }
      }
    } else {
      // For point entities, use the single position data
      let { longitude, latitude, height: _height } = positionData;
      
      
      // Apply coordinate transformation for point entities if needed
      if (coordinateSystem === 'GCJ02') {
        try {
          const coordtransform = require('coordtransform');
          const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);
          longitude = wgs84Lng;
          latitude = wgs84Lat;
        } catch (error) {
          console.warn(`[CesiumMap] Failed to transform coordinates for ${entityConfig.id}:`, error);
        }
      } else if (coordinateSystem === 'BD09') {
        try {
          const coordtransform = require('coordtransform');
          const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
          longitude = wgs84Lng;
          latitude = wgs84Lat;
        } catch (error) {
          console.warn(`[CesiumMap] Failed to transform coordinates for ${entityConfig.id}:`, error);
        }
      }
      
    }

    // Create position for point entities
    let position = null;
    if (entityConfig.type === 'point') {
      const { longitude, latitude, height } = positionData;
      position = Cesium.Cartesian3.fromDegrees(
        longitude,
        latitude,
        height || 0
      );
    }

    const entityOptions: any = {
      id: entityConfig.id,
      position: position,
      properties: entityConfig.properties || {}
    };

    switch (entityConfig.type) {
      case 'point':
        entityOptions.point = {
          pixelSize: entityConfig.point?.pixelSize || 20,
          color: entityConfig.point?.color ? (Cesium.Color as any)[entityConfig.point.color] || Cesium.Color.RED : Cesium.Color.RED,
          outlineColor: entityConfig.point?.outlineColor ? (Cesium.Color as any)[entityConfig.point.outlineColor] || Cesium.Color.WHITE : Cesium.Color.WHITE,
          outlineWidth: entityConfig.point?.outlineWidth || 3,
          heightReference: entityConfig.point?.heightReference ? (Cesium.HeightReference as any)[entityConfig.point.heightReference] : undefined
        };
        
        if (entityConfig.label) {
          entityOptions.label = {
            text: entityConfig.label.text || entityConfig.properties?.name || entityConfig.id,
            font: entityConfig.label.font || '16px sans-serif',
            fillColor: entityConfig.label.fillColor ? (Cesium.Color as any)[entityConfig.label.fillColor] || Cesium.Color.WHITE : Cesium.Color.WHITE,
            outlineColor: entityConfig.label.outlineColor ? (Cesium.Color as any)[entityConfig.label.outlineColor] || Cesium.Color.BLACK : Cesium.Color.BLACK,
            outlineWidth: entityConfig.label.outlineWidth || 2,
            style: (entityConfig.label as any).style ? (Cesium.LabelStyle as any)[(entityConfig.label as any).style] || Cesium.LabelStyle.FILL_AND_OUTLINE : Cesium.LabelStyle.FILL_AND_OUTLINE,
            verticalOrigin: entityConfig.label.verticalOrigin ? (Cesium.VerticalOrigin as any)[entityConfig.label.verticalOrigin] || Cesium.VerticalOrigin.BOTTOM : Cesium.VerticalOrigin.BOTTOM,
            horizontalOrigin: entityConfig.label.horizontalOrigin ? (Cesium.HorizontalOrigin as any)[entityConfig.label.horizontalOrigin] || Cesium.HorizontalOrigin.CENTER : Cesium.HorizontalOrigin.CENTER,
            pixelOffset: entityConfig.label.pixelOffset ? new Cesium.Cartesian2(entityConfig.label.pixelOffset.x || 0, entityConfig.label.pixelOffset.y || -25) : new Cesium.Cartesian2(0, -25),
          };
        } else {
          entityOptions.label = {
            text: entityConfig.properties?.name || entityConfig.id,
            font: '16px sans-serif',
            fillColor: Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            pixelOffset: new Cesium.Cartesian2(0, -25),
          };
        }
        break;

      case 'polyline':
        if (entityConfig.positions && Array.isArray(entityConfig.positions)) {
          const positions = entityConfig.positions.map((pos: any) =>
            Cesium.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
          );
          entityOptions.polyline = {
            positions: positions,
            width: 5,
            material: Cesium.Color.RED
          };
        }
        break;

      case 'polygon':
        if (entityConfig.positions && Array.isArray(entityConfig.positions)) {
          // Following Cesium Sandcastle patterns: convert positions to Cartesian3
          const positions = entityConfig.positions.map((pos: any) =>
            Cesium.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0)
          );
          
          // Following Cesium API: PolygonHierarchy automatically closes the polygon
          const hierarchy = new Cesium.PolygonHierarchy(positions);
          
          entityOptions.polygon = {
            hierarchy: hierarchy,
            material: entityConfig.material?.color ? 
              Cesium.Color.fromCssColorString(entityConfig.material.color) : 
              Cesium.Color.BLUE.withAlpha(0.5),
            outline: (entityConfig as any).style?.outline !== undefined ? (entityConfig as any).style.outline : true,
            outlineColor: (entityConfig as any).style?.outlineColor 
              ? Cesium.Color.fromCssColorString((entityConfig as any).style.outlineColor)
              : Cesium.Color.BLACK,
            height: (entityConfig as any).height || 0,
            extrudedHeight: (entityConfig as any).extrudedHeight,
            perPositionHeight: (entityConfig as any).perPositionHeight || false,
            heightReference: Cesium.HeightReference.NONE
          };
        }
        break;

      case 'model':
        if (entityConfig.modelUrl) {
          
          // Check if it's a Cesium-supported format
          const extension = entityConfig.modelUrl.split('.').pop()?.toLowerCase();
          const cesiumFormats = ['gltf', 'glb'];
          
          if (extension && cesiumFormats.includes(extension)) {
            // Use Cesium's native model loading
            entityOptions.model = {
              uri: entityConfig.modelUrl,
              scale: entityConfig.scale || 1.0,
              minimumPixelSize: 64,
              maximumScale: 20000
            };
          } else {
            // For other formats, we'll handle them in the main plugin
            // This is a fallback for when the Vue component is used directly
            console.warn('[CesiumMap] Non-Cesium format detected, should be handled by main plugin:', extension);
            entityOptions.point = {
              pixelSize: 15,
              color: Cesium.Color.ORANGE,
              outlineColor: Cesium.Color.WHITE,
              outlineWidth: 2
            };
          }
          
        } else {
          console.warn('[CesiumMap] Model entity missing modelUrl:', entityConfig);
        }
        break;

      default:
        console.warn('[CesiumMap] Unknown entity type:', entityConfig.type);
        return null;
    }

    return new Cesium.Entity(entityOptions);
  }
}
