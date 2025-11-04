import type * as Cesium from 'cesium';

/**
 * Data source configuration
 */
export interface DataSourceConfig {
  type: 'geojson' | 'czml' | 'kml';
  url?: string;
  data?: any;
  options?: {
    markerSize?: number;
    markerColor?: string;
    stroke?: string;
    strokeWidth?: number;
    fill?: string;
    clampToGround?: boolean;
  };
}

/**
 * Utility class for loading and managing Cesium data sources
 */
export class CesiumDataSourceUtils {
  /**
   * Load GeoJSON data source
   */
  static async loadGeoJSON(
    cesium: typeof Cesium,
    viewer: Cesium.Viewer,
    config: DataSourceConfig
  ): Promise<Cesium.GeoJsonDataSource> {
    try {
      let geoJsonData: any;
      
      if (config.url) {
        // Load from URL
        geoJsonData = await cesium.GeoJsonDataSource.load(config.url);
      } else if (config.data) {
        // Load from data object
        geoJsonData = await cesium.GeoJsonDataSource.load(config.data);
      } else {
        throw new Error('GeoJSON requires either url or data property');
      }

      // Apply styling options if provided
      if (config.options) {
        geoJsonData.entities.values.forEach((entity: Cesium.Entity) => {
          // Style points
          if (entity.point) {
            entity.point.pixelSize = config.options?.markerSize || 10;
            entity.point.color = config.options?.markerColor 
              ? cesium.Color.fromCssColorString(config.options.markerColor)
              : cesium.Color.YELLOW;
          }

          // Style polylines
          if (entity.polyline) {
            entity.polyline.width = config.options?.strokeWidth || 2;
            entity.polyline.material = config.options?.stroke
              ? cesium.Color.fromCssColorString(config.options.stroke)
              : cesium.Color.BLUE;
          }

          // Style polygons
          if (entity.polygon) {
            entity.polygon.material = config.options?.fill
              ? cesium.Color.fromCssColorString(config.options.fill)
              : cesium.Color.GREEN.withAlpha(0.5);
            entity.polygon.outline = true;
            entity.polygon.outlineColor = cesium.Color.BLACK;

            // Clamp to ground if requested
            if (config.options?.clampToGround) {
              entity.polygon.heightReference = cesium.HeightReference.CLAMP_TO_GROUND;
            }
          }
        });
      }

      // Add to viewer
      await viewer.dataSources.add(geoJsonData);

      return geoJsonData;
    } catch (error) {
      console.error('[CesiumDataSourceUtils] Failed to load GeoJSON:', error);
      throw error;
    }
  }

  /**
   * Load CZML data source
   */
  static async loadCZML(
    cesium: typeof Cesium,
    viewer: Cesium.Viewer,
    config: DataSourceConfig
  ): Promise<Cesium.CzmlDataSource> {
    try {
      let czmlData: any;
      
      if (config.url) {
        // Load from URL
        czmlData = await cesium.CzmlDataSource.load(config.url);
      } else if (config.data) {
        // Load from data (CZML can be a single object or array)
        const czmlArray = Array.isArray(config.data) ? config.data : [config.data];
        czmlData = await cesium.CzmlDataSource.load(czmlArray);
      } else {
        throw new Error('CZML requires either url or data property');
      }

      // Add to viewer
      await viewer.dataSources.add(czmlData);

      return czmlData;
    } catch (error) {
      console.error('[CesiumDataSourceUtils] Failed to load CZML:', error);
      throw error;
    }
  }

  /**
   * Load KML data source
   */
  static async loadKML(
    cesium: typeof Cesium,
    viewer: Cesium.Viewer,
    config: DataSourceConfig
  ): Promise<Cesium.KmlDataSource> {
    try {
      let kmlData: any;
      
      if (config.url) {
        // Load from URL
        kmlData = await cesium.KmlDataSource.load(config.url, {
          camera: viewer.scene.camera,
          canvas: viewer.scene.canvas
        });
      } else if (config.data) {
        // Load from data string or object
        kmlData = await cesium.KmlDataSource.load(config.data, {
          camera: viewer.scene.camera,
          canvas: viewer.scene.canvas
        });
      } else {
        throw new Error('KML requires either url or data property');
      }

      // Add to viewer
      await viewer.dataSources.add(kmlData);

      return kmlData;
    } catch (error) {
      console.error('[CesiumDataSourceUtils] Failed to load KML:', error);
      throw error;
    }
  }

  /**
   * Load data source based on type
   */
  static async loadDataSource(
    cesium: typeof Cesium,
    viewer: Cesium.Viewer,
    config: DataSourceConfig
  ): Promise<Cesium.DataSource> {
    switch (config.type) {
      case 'geojson':
        return await this.loadGeoJSON(cesium, viewer, config);
      case 'czml':
        return await this.loadCZML(cesium, viewer, config);
      case 'kml':
        return await this.loadKML(cesium, viewer, config);
      default:
        throw new Error(`Unsupported data source type: ${config.type}`);
    }
  }

  /**
   * Remove data source from viewer
   */
  static removeDataSource(
    viewer: Cesium.Viewer,
    dataSource: Cesium.DataSource
  ): void {
    viewer.dataSources.remove(dataSource);
  }

  /**
   * Remove all data sources from viewer
   */
  static removeAllDataSources(viewer: Cesium.Viewer): void {
    viewer.dataSources.removeAll();
  }
}

