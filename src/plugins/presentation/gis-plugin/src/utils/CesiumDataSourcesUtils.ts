import * as Cesium from 'cesium';

/**
 * Data sources utility functions for Cesium
 * Supports CZML, GeoJSON, KML, TopoJSON
 */

export interface DataSourceConfig {
  type: 'czml' | 'geojson' | 'kml' | 'topojson' | 'custom';
  url?: string;
  data?: any;
  name?: string;
  show?: boolean;
  options?: any;
}

/**
 * Data sources utility class
 */
export class CesiumDataSourcesUtils {
  /**
   * Load a CZML data source
   */
  static async loadCZML(config: DataSourceConfig): Promise<Cesium.CzmlDataSource> {
    const { url, data, name: _name, show: _show = true, options = {} } = config;

    if (url) {
      return Cesium.CzmlDataSource.load(url, options);
    } else if (data) {
      return Cesium.CzmlDataSource.load(data, options);
    } else {
      throw new Error('CZML data source requires either url or data');
    }
  }

  /**
   * Load a GeoJSON data source
   */
  static async loadGeoJSON(config: DataSourceConfig): Promise<Cesium.GeoJsonDataSource> {
    const { url, data, name: _name, show: _show = true, options = {} } = config;

    // Default options for GeoJSON
    const defaultOptions: any = {
      markerSize: 48,
      markerSymbol: '?',
      markerColor: Cesium.Color.HOTPINK,
      stroke: Cesium.Color.HOTPINK,
      strokeWidth: 2,
      fill: Cesium.Color.HOTPINK.withAlpha(0.3),
      ...options,
    };

    if (url) {
      return Cesium.GeoJsonDataSource.load(url, defaultOptions);
    } else if (data) {
      return Cesium.GeoJsonDataSource.load(data, defaultOptions);
    } else {
      throw new Error('GeoJSON data source requires either url or data');
    }
  }

  /**
   * Load a KML data source
   */
  static async loadKML(config: DataSourceConfig): Promise<Cesium.KmlDataSource> {
    const { url, data, name: _name, show: _show = true, options = {} } = config;

    const defaultOptions: any = {
      camera: undefined,
      canvas: undefined,
      sourceUri: undefined,
      clampToGround: false,
      ...options,
    };

    if (url) {
      return Cesium.KmlDataSource.load(url, defaultOptions);
    } else if (data) {
      return Cesium.KmlDataSource.load(data, defaultOptions);
    } else {
      throw new Error('KML data source requires either url or data');
    }
  }

  /**
   * Load a TopoJSON data source
   */
  static async loadTopoJSON(config: DataSourceConfig): Promise<Cesium.GeoJsonDataSource> {
    // TopoJSON can be converted to GeoJSON using topojson library
    // For now, we'll treat it as GeoJSON if it's already converted
    const { url, data, name: _name, show: _show = true, options = {} } = config;

    // If TopoJSON is provided, it needs to be converted to GeoJSON first
    // This is a simplified version - in production, you'd use topojson library
    if (url) {
      // Load and convert TopoJSON to GeoJSON
      const response = await fetch(url);
      const topoJson = await response.json();
      
      // Convert TopoJSON to GeoJSON (simplified - assumes simple topology)
      const geoJson = this.convertTopoJSONToGeoJSON(topoJson);
      
      return Cesium.GeoJsonDataSource.load(geoJson, options);
    } else if (data) {
      const geoJson = this.convertTopoJSONToGeoJSON(data);
      return Cesium.GeoJsonDataSource.load(geoJson, options);
    } else {
      throw new Error('TopoJSON data source requires either url or data');
    }
  }

  /**
   * Convert TopoJSON to GeoJSON (simplified conversion)
   */
  private static convertTopoJSONToGeoJSON(topoJson: any): any {
    // This is a simplified conversion
    // In production, use the topojson library for proper conversion
    if (topoJson.type === 'FeatureCollection') {
      return topoJson; // Already GeoJSON
    }

    // Basic TopoJSON structure conversion
    const geoJson: any = {
      type: 'FeatureCollection',
      features: [],
    };

    if (topoJson.objects) {
      for (const key in topoJson.objects) {
        const object = topoJson.objects[key];
        if (object.type === 'FeatureCollection') {
          geoJson.features.push(...object.features);
        } else if (object.type === 'Feature') {
          geoJson.features.push(object);
        }
      }
    }

    return geoJson;
  }

  /**
   * Create a custom data source
   */
  static createCustomDataSource(name?: string): Cesium.CustomDataSource {
    return new Cesium.CustomDataSource(name);
  }

  /**
   * Load data source from configuration
   */
  static async loadDataSource(config: DataSourceConfig): Promise<Cesium.DataSource> {
    const { type } = config;

    switch (type) {
      case 'czml':
        return await this.loadCZML(config);

      case 'geojson':
        return await this.loadGeoJSON(config);

      case 'kml':
        return await this.loadKML(config);

      case 'topojson':
        return await this.loadTopoJSON(config);

      case 'custom':
        return this.createCustomDataSource(config.name);

      default:
        throw new Error(`Unknown data source type: ${type}`);
    }
  }

  /**
   * Style GeoJSON entities
   */
  static styleGeoJSONEntities(
    dataSource: Cesium.GeoJsonDataSource,
    styleFunction: (entity: Cesium.Entity, feature: any) => void
  ): void {
    dataSource.entities.values.forEach((entity) => {
      const feature = (entity as any).feature;
      if (feature) {
        styleFunction(entity, feature);
      }
    });
  }

  /**
   * Apply default styling to GeoJSON entities
   */
  static applyDefaultGeoJSONStyle(
    dataSource: Cesium.GeoJsonDataSource,
    options: {
      pointColor?: Cesium.Color;
      pointSize?: number;
      polylineColor?: Cesium.Color;
      polylineWidth?: number;
      polygonColor?: Cesium.Color;
      polygonOutlineColor?: Cesium.Color;
      polygonOutlineWidth?: number;
    } = {}
  ): void {
    const {
      pointColor = Cesium.Color.YELLOW,
      pointSize = 10,
      polylineColor = Cesium.Color.CYAN,
      polylineWidth = 2,
      polygonColor = Cesium.Color.BLUE.withAlpha(0.5),
      polygonOutlineColor = Cesium.Color.BLUE,
      polygonOutlineWidth = 2,
    } = options;

    this.styleGeoJSONEntities(dataSource, (entity) => {
      if (entity.point) {
        // Wrap in ConstantProperty for type compatibility
        entity.point.color = new Cesium.ConstantProperty(pointColor) as any;
        entity.point.pixelSize = new Cesium.ConstantProperty(pointSize) as any;
      }
      if (entity.polyline) {
        entity.polyline.material = new Cesium.ColorMaterialProperty(polylineColor) as any;
        entity.polyline.width = new Cesium.ConstantProperty(polylineWidth) as any;
      }
      if (entity.polygon) {
        entity.polygon.material = new Cesium.ColorMaterialProperty(polygonColor) as any;
        entity.polygon.outline = new Cesium.ConstantProperty(true) as any;
        entity.polygon.outlineColor = new Cesium.ConstantProperty(polygonOutlineColor) as any;
        entity.polygon.outlineWidth = new Cesium.ConstantProperty(polygonOutlineWidth) as any;
      }
    });
  }

  /**
   * Get all entities from a data source
   */
  static getEntities(dataSource: Cesium.DataSource): Cesium.Entity[] {
    return Array.from(dataSource.entities.values);
  }

  /**
   * Find entity by ID
   */
  static findEntityById(dataSource: Cesium.DataSource, id: string): Cesium.Entity | undefined {
    return dataSource.entities.getById(id);
  }

  /**
   * Filter entities by property
   */
  static filterEntities(
    dataSource: Cesium.DataSource,
    predicate: (entity: Cesium.Entity) => boolean
  ): Cesium.Entity[] {
    return Array.from(dataSource.entities.values).filter(predicate);
  }

  /**
   * Update entity properties
   */
  static updateEntityProperties(
    entity: Cesium.Entity,
    properties: Record<string, any>
  ): void {
    if (entity.properties) {
      for (const key in properties) {
        entity.properties[key] = properties[key];
      }
    }
  }

  /**
   * Create entity from GeoJSON feature
   */
  static createEntityFromGeoJSONFeature(feature: any): Cesium.Entity {
    const entity = new Cesium.Entity();

    if (feature.properties) {
      entity.properties = feature.properties;
    }

    if (feature.geometry) {
      const geometry = feature.geometry;

      switch (geometry.type) {
        case 'Point':
          if (geometry.coordinates && geometry.coordinates.length >= 2) {
            // Wrap position in ConstantProperty
            const position = Cesium.Cartesian3.fromDegrees(
              geometry.coordinates[0],
              geometry.coordinates[1],
              geometry.coordinates[2] || 0
            );
            entity.position = new Cesium.ConstantPositionProperty(position) as any;
            entity.point = new Cesium.PointGraphics({
              pixelSize: new Cesium.ConstantProperty(10),
              color: new Cesium.ConstantProperty(Cesium.Color.YELLOW),
            } as any);
          }
          break;

        case 'LineString':
          if (geometry.coordinates) {
            const positions = geometry.coordinates.map((coord: number[]) =>
              Cesium.Cartesian3.fromDegrees(coord[0], coord[1], coord[2] || 0)
            );
            entity.polyline = new Cesium.PolylineGraphics({
              positions: new Cesium.ConstantProperty(positions),
              width: new Cesium.ConstantProperty(2),
              material: new Cesium.ColorMaterialProperty(Cesium.Color.CYAN),
            } as any);
          }
          break;

        case 'Polygon':
          if (geometry.coordinates && geometry.coordinates[0]) {
            const positions = geometry.coordinates[0].map((coord: number[]) =>
              Cesium.Cartesian3.fromDegrees(coord[0], coord[1], coord[2] || 0)
            );
            entity.polygon = new Cesium.PolygonGraphics({
              hierarchy: new Cesium.ConstantProperty(positions),
              material: new Cesium.ColorMaterialProperty(Cesium.Color.BLUE.withAlpha(0.5)),
              outline: new Cesium.ConstantProperty(true) as any,
              outlineColor: new Cesium.ConstantProperty(Cesium.Color.BLUE) as any,
            } as any);
          }
          break;

        case 'MultiPoint':
        case 'MultiLineString':
        case 'MultiPolygon':
          // Handle multi-geometry types
          console.warn(`[CesiumDataSourcesUtils] Multi-geometry type ${geometry.type} not fully supported`);
          break;
      }
    }

    return entity;
  }
}

