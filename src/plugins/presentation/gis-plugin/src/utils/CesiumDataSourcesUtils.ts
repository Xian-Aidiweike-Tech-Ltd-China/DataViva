import * as Cesium from 'cesium';

/**
 * Data sources utility functions for Cesium
 * Supports CZML, GeoJSON, KML, TopoJSON
 */

/**
 * CZML-specific configuration options
 */
export interface CZMLOptions {
  /**
   * Whether to automatically configure the viewer's clock based on CZML clock settings
   * @default true
   */
  configureClock?: boolean;
  
  /**
   * Whether to start the clock automatically when CZML is loaded
   * @default false
   */
  startClock?: boolean;
  
  /**
   * Clock multiplier (speed of time animation)
   * @default 1.0
   */
  clockMultiplier?: number;
  
  /**
   * Whether to loop the animation
   * @default false
   */
  loop?: boolean;
  
  /**
   * Custom clock range (start and stop times)
   */
  clockRange?: {
    start?: string | Date;
    stop?: string | Date;
    current?: string | Date;
  };
  
  /**
   * Additional Cesium.CzmlDataSource.load options
   */
  [key: string]: any;
}

export interface DataSourceConfig {
  id?: string;
  type: 'czml' | 'geojson' | 'kml' | 'topojson' | 'custom';
  url?: string;
  data?: any;
  name?: string;
  show?: boolean;
  options?: CZMLOptions | any;
}

/**
 * Data sources utility class
 */
export class CesiumDataSourcesUtils {
  /**
   * Load a CZML data source with enhanced options
   * @param config - CZML data source configuration
   * @param viewer - Optional Cesium viewer for clock configuration
   * @returns Promise resolving to the loaded CZML data source
   */
  static async loadCZML(
    config: DataSourceConfig,
    viewer?: Cesium.Viewer
  ): Promise<Cesium.CzmlDataSource> {
    const { url, data, name, show = true, options = {} } = config;
    const czmlOptions = options as CZMLOptions;

    // Extract CZML-specific options
    const {
      configureClock = true,
      startClock = false,
      clockMultiplier = 1.0,
      loop = false,
      clockRange,
      ...cesiumOptions
    } = czmlOptions;

    let dataSource: Cesium.CzmlDataSource;

    try {
      // Load CZML data source
      if (url) {
        dataSource = await Cesium.CzmlDataSource.load(url, cesiumOptions);
      } else if (data) {
        // Handle both array and single object CZML data
        const czmlData = Array.isArray(data) ? data : [data];
        dataSource = await Cesium.CzmlDataSource.load(czmlData, cesiumOptions);
      } else {
        throw new Error('CZML data source requires either url or data');
      }

      // Set name if provided
      if (name) {
        dataSource.name = name;
      }

      // Set visibility
      dataSource.show = show;

      // Configure viewer clock if viewer is provided and configureClock is true
      if (viewer && configureClock) {
        this.configureViewerClockForCZML(viewer, dataSource, {
          startClock,
          clockMultiplier,
          loop,
          clockRange,
        });
      }

      return dataSource;
    } catch (error) {
      console.error('[CesiumDataSourcesUtils] Failed to load CZML:', error);
      throw new Error(`Failed to load CZML data source: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Configure the viewer's clock based on CZML data source clock settings
   * @param viewer - Cesium viewer instance
   * @param dataSource - CZML data source
   * @param options - Clock configuration options
   */
  static configureViewerClockForCZML(
    viewer: Cesium.Viewer,
    dataSource: Cesium.CzmlDataSource,
    options: {
      startClock?: boolean;
      clockMultiplier?: number;
      loop?: boolean;
      clockRange?: {
        start?: string | Date;
        stop?: string | Date;
        current?: string | Date;
      };
    } = {}
  ): void {
    const {
      startClock = false,
      clockMultiplier = 1.0,
      loop = false,
      clockRange,
    } = options;

    // Get clock settings from CZML packet if available
    const clock = dataSource.clock;
    if (clock && viewer) {
      // Use CZML clock settings - update clock properties instead of replacing
      const clonedClock = clock.clone();
      if (viewer.clock) {
        viewer.clock.startTime = clonedClock.startTime;
        viewer.clock.stopTime = clonedClock.stopTime;
        viewer.clock.currentTime = clonedClock.currentTime;
        viewer.clock.clockRange = clonedClock.clockRange;
        viewer.clock.clockStep = clonedClock.clockStep;
        viewer.clock.multiplier = clonedClock.multiplier;
        if ('shouldAnimate' in clonedClock) {
          (viewer.clock as any).shouldAnimate = (clonedClock as any).shouldAnimate;
        }
      }
    } else if (clockRange) {
      // Use provided clock range
      const start = clockRange.start
        ? Cesium.JulianDate.fromIso8601(
            typeof clockRange.start === 'string' ? clockRange.start : clockRange.start.toISOString()
          )
        : Cesium.JulianDate.now();
      const stop = clockRange.stop
        ? Cesium.JulianDate.fromIso8601(
            typeof clockRange.stop === 'string' ? clockRange.stop : clockRange.stop.toISOString()
          )
        : Cesium.JulianDate.addSeconds(start, 3600, new Cesium.JulianDate());
      const current = clockRange.current
        ? Cesium.JulianDate.fromIso8601(
            typeof clockRange.current === 'string' ? clockRange.current : clockRange.current.toISOString()
          )
        : start;

      if (viewer && viewer.clock) {
        viewer.clock.startTime = start;
        viewer.clock.stopTime = stop;
        viewer.clock.currentTime = current;
        viewer.clock.clockRange = loop ? Cesium.ClockRange.LOOP_STOP : Cesium.ClockRange.CLAMPED;
        viewer.clock.clockStep = Cesium.ClockStep.SYSTEM_CLOCK_MULTIPLIER;
        viewer.clock.multiplier = clockMultiplier;
        viewer.clock.shouldAnimate = startClock;
      }
    } else {
      // Try to infer clock from entities
      const entities = dataSource.entities.values;
      let minTime: Cesium.JulianDate | undefined;
      let maxTime: Cesium.JulianDate | undefined;

      for (const entity of entities) {
        if (entity.availability) {
          const availability = entity.availability;
          const start = availability.start;
          const stop = availability.stop;

          if (start && (!minTime || Cesium.JulianDate.lessThan(start, minTime))) {
            minTime = start;
          }
          if (stop && (!maxTime || Cesium.JulianDate.greaterThan(stop, maxTime))) {
            maxTime = stop;
          }
        }
      }

      if (minTime && maxTime && viewer && viewer.clock) {
        viewer.clock.startTime = minTime;
        viewer.clock.stopTime = maxTime;
        viewer.clock.currentTime = minTime;
        viewer.clock.clockRange = loop ? Cesium.ClockRange.LOOP_STOP : Cesium.ClockRange.CLAMPED;
        viewer.clock.clockStep = Cesium.ClockStep.SYSTEM_CLOCK_MULTIPLIER;
        viewer.clock.multiplier = clockMultiplier;
        if ('shouldAnimate' in viewer.clock) {
          (viewer.clock as any).shouldAnimate = startClock;
        }
      }
    }

    // Apply multiplier if specified
    if (clockMultiplier !== 1.0) {
      viewer.clock.multiplier = clockMultiplier;
    }

    // Set loop behavior
    if (loop) {
      viewer.clock.clockRange = Cesium.ClockRange.LOOP_STOP;
    }
  }

  /**
   * Update CZML data source with new data
   * @param dataSource - Existing CZML data source
   * @param data - New CZML data (array or single object)
   * @returns Promise resolving when update is complete
   */
  static async updateCZML(
    dataSource: Cesium.CzmlDataSource,
    data: any
  ): Promise<void> {
    try {
      const czmlData = Array.isArray(data) ? data : [data];
      await dataSource.process(czmlData);
    } catch (error) {
      console.error('[CesiumDataSourcesUtils] Failed to update CZML:', error);
      throw new Error(`Failed to update CZML data source: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Reload CZML data source from URL
   * @param dataSource - Existing CZML data source
   * @param url - URL to reload from
   * @returns Promise resolving to the reloaded data source
   */
  static async reloadCZML(
    dataSource: Cesium.CzmlDataSource,
    url: string
  ): Promise<Cesium.CzmlDataSource> {
    try {
      // Clear existing entities
      dataSource.entities.removeAll();
      
      // Reload from URL
      await dataSource.load(url);
      
      return dataSource;
    } catch (error) {
      console.error('[CesiumDataSourcesUtils] Failed to reload CZML:', error);
      throw new Error(`Failed to reload CZML data source: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get clock information from CZML data source
   * @param dataSource - CZML data source
   * @returns Clock information or null if not available
   */
  static getCZMLClockInfo(dataSource: Cesium.CzmlDataSource): {
    start?: Cesium.JulianDate;
    stop?: Cesium.JulianDate;
    current?: Cesium.JulianDate;
    multiplier?: number;
  } | null {
    const clock = dataSource.clock;
    if (!clock) {
      return null;
    }

    return {
      start: clock.startTime,
      stop: clock.stopTime,
      current: clock.currentTime,
      multiplier: clock.multiplier,
    };
  }

  /**
   * Get time range from CZML entities
   * @param dataSource - CZML data source
   * @returns Time range or null if not available
   */
  static getCZMLTimeRange(dataSource: Cesium.CzmlDataSource): {
    start: Cesium.JulianDate;
    stop: Cesium.JulianDate;
  } | null {
    const entities = dataSource.entities.values;
    let minTime: Cesium.JulianDate | undefined;
    let maxTime: Cesium.JulianDate | undefined;

    for (const entity of entities) {
      if (entity.availability) {
        const availability = entity.availability;
        const start = availability.start;
        const stop = availability.stop;

        if (start && (!minTime || Cesium.JulianDate.lessThan(start, minTime))) {
          minTime = start;
        }
        if (stop && (!maxTime || Cesium.JulianDate.greaterThan(stop, maxTime))) {
          maxTime = stop;
        }
      }
    }

    if (minTime && maxTime) {
      return { start: minTime, stop: maxTime };
    }

    return null;
  }

  /**
   * Resolve nested property path (supports PropertyBag and plain objects)
   */
  private static resolvePropertyPath(
    container: any,
    path: string | string[]
  ): any {
    if (!container) return undefined;
    const segments = Array.isArray(path) ? path : path.split('.');
    let current = container;
    for (const segment of segments) {
      if (!current) {
        return undefined;
      }
      current = current[segment];
    }
    return current;
  }

  /**
   * Bind a custom property to a polygon's extruded height using a scaling factor
   */
  static bindCustomPropertyToPolygonExtrusion(options: {
    dataSource: Cesium.DataSource;
    targetEntityId: string;
    sourceEntityId: string;
    propertyPath: string | string[];
    scaleFactor?: number;
    fallbackValue?: number;
  }): void {
    const {
      dataSource,
      targetEntityId,
      sourceEntityId,
      propertyPath,
      scaleFactor = 1,
      fallbackValue = 0
    } = options;

    const target = dataSource.entities.getById(targetEntityId);
    if (!target?.polygon) {
      console.warn('[CesiumDataSourcesUtils] Target entity missing polygon:', targetEntityId);
      return;
    }

    const source = dataSource.entities.getById(sourceEntityId);
    if (!source?.properties) {
      console.warn('[CesiumDataSourcesUtils] Source entity missing properties:', sourceEntityId);
      return;
    }

    const property = this.resolvePropertyPath(source.properties, propertyPath);
    if (!property) {
      console.warn('[CesiumDataSourcesUtils] Property path not found:', propertyPath);
      return;
    }

    const callback = new Cesium.CallbackProperty((time?: Cesium.JulianDate, result?: any) => {
      if (!time) {
        return fallbackValue;
      }
      let value: any;
      if (property && typeof property.getValue === 'function') {
        value = property.getValue(time, result);
      } else {
        value = property;
      }

      if (value === undefined || value === null) {
        return fallbackValue;
      }

      if (typeof value === 'number') {
        return value * scaleFactor;
      }

      if (typeof value === 'object' && 'number' in value) {
        return (value.number as number) * scaleFactor;
      }

      return fallbackValue;
    }, (property && typeof property === 'object' && 'isConstant' in property) ? (property as any).isConstant : false);

    (target.polygon as Cesium.PolygonGraphics).extrudedHeight = callback as any;
  }

  /**
   * Convenience helper for toggling between different property paths (interval vs sampled)
   */
  static switchExtrudedHeightProperty(options: {
    dataSource: Cesium.DataSource;
    targetEntityId: string;
    sourceEntityId: string;
    propertyPath: string | string[];
    scaleFactor?: number;
    fallbackValue?: number;
  }): void {
    this.bindCustomPropertyToPolygonExtrusion(options);
  }

  /**
   * Extract 3D Tiles references from CZML data
   * CZML packets can contain tileset references using the tileset property
   * @param czmlData - CZML data (array or single object)
   * @returns Array of tileset references found in CZML
   */
  static extractTilesetReferencesFromCZML(czmlData: any): Array<{
    id: string;
    name?: string;
    uri: string;
  }> {
    const tilesetRefs: Array<{ id: string; name?: string; uri: string }> = [];
    const czmlArray = Array.isArray(czmlData) ? czmlData : [czmlData];

    for (const packet of czmlArray) {
      // Skip document packet
      if (packet.id === 'document') {
        continue;
      }

      // Check if packet has a tileset property
      if (packet.tileset && packet.tileset.uri) {
        tilesetRefs.push({
          id: packet.id || 'unknown',
          name: packet.name,
          uri: packet.tileset.uri,
        });
      }
    }

    return tilesetRefs;
  }

  /**
   * Check if CZML data contains tileset references
   * @param czmlData - CZML data (array or single object)
   * @returns True if CZML contains tileset references
   */
  static hasTilesetReferences(czmlData: any): boolean {
    return this.extractTilesetReferencesFromCZML(czmlData).length > 0;
  }

  /**
   * Zoom to a specific entity in a CZML data source
   * Useful for zooming to tileset entities after loading
   * @param viewer - Cesium viewer instance
   * @param dataSource - CZML data source
   * @param entityId - ID of the entity to zoom to
   * @param duration - Animation duration in seconds (default: 2.0)
   * @returns Promise resolving when zoom completes
   */
  static async zoomToCZMLEntity(
    viewer: Cesium.Viewer,
    dataSource: Cesium.CzmlDataSource,
    entityId: string,
    duration: number = 2.0
  ): Promise<void> {
    const entity = dataSource.entities.getById(entityId);
    if (entity) {
      // Use camera.flyTo for duration support, or zoomTo without duration
      if (duration > 0) {
        viewer.camera.flyTo({
          destination: entity.position?.getValue(Cesium.JulianDate.now()) || viewer.camera.position,
          duration: duration,
        });
      } else {
        await viewer.zoomTo(entity);
      }
    } else {
      console.warn(`[CesiumDataSourcesUtils] Entity with id "${entityId}" not found in CZML data source`);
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
   * @param config - Data source configuration
   * @param viewer - Optional Cesium viewer (required for CZML clock configuration)
   * @returns Promise resolving to the loaded data source
   */
  static async loadDataSource(
    config: DataSourceConfig,
    viewer?: Cesium.Viewer
  ): Promise<Cesium.DataSource> {
    const { type } = config;

    switch (type) {
      case 'czml':
        return await this.loadCZML(config, viewer);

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

