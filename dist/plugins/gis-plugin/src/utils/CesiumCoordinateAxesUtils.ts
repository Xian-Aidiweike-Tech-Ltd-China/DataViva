import * as Cesium from 'cesium';

/**
 * Configuration for coordinate axes display
 */
export interface CoordinateAxesConfig {
  /**
   * Whether to show coordinate axes
   */
  enabled?: boolean;
  /**
   * Origin position of the coordinate system (longitude, latitude, height)
   */
  origin?: {
    longitude: number;
    latitude: number;
    height: number;
  };
  /**
   * Length of each axis in meters (default: 500)
   */
  axisLength?: number;
  /**
   * Width of the axis lines in pixels (default: 3)
   */
  lineWidth?: number;
  /**
   * Whether to show axis labels (default: true)
   */
  showLabels?: boolean;
  /**
   * Font size for labels in pixels (default: 16)
   */
  labelFontSize?: number;
}

/**
 * Coordinate axes utility class for displaying East-North-Up frame
 */
export class CesiumCoordinateAxesUtils {
  // @ts-ignore - Kept for potential future use
  private dataSource: Cesium.CustomDataSource | null = null;
  // @ts-ignore - Kept for potential future use
  private viewer: Cesium.Viewer | null = null;

  /**
   * Create coordinate axes in East-North-Up frame
   * @param viewer - Cesium viewer instance
   * @param config - Configuration for coordinate axes
   * @returns CustomDataSource containing the axes entities
   */
  static createCoordinateAxes(
    viewer: Cesium.Viewer,
    config: CoordinateAxesConfig
  ): Cesium.CustomDataSource {
    const {
      origin,
      axisLength = 500,
      lineWidth = 3,
      showLabels = true,
      labelFontSize = 16
    } = config;

    if (!origin) {
      throw new Error('Origin position is required for coordinate axes');
    }

    // Create a custom data source for the axes
    const dataSource = new Cesium.CustomDataSource('coordinate-axes');
    viewer.dataSources.add(dataSource);

    // Convert origin to Cartesian3
    const originCartesian = Cesium.Cartesian3.fromDegrees(
      origin.longitude,
      origin.latitude,
      origin.height
    );

    // Get the ellipsoid
    const ellipsoid = viewer.scene.globe.ellipsoid;

    // Calculate the local East-North-Up frame at the origin
    // Surface normal (Up direction)
    const up = ellipsoid.geodeticSurfaceNormal(originCartesian, new Cesium.Cartesian3());

    // East direction (perpendicular to Up and Z-axis)
    const east = Cesium.Cartesian3.cross(
      Cesium.Cartesian3.UNIT_Z,
      up,
      new Cesium.Cartesian3()
    );
    Cesium.Cartesian3.normalize(east, east);

    // North direction (perpendicular to Up and East)
    const north = Cesium.Cartesian3.cross(
      up,
      east,
      new Cesium.Cartesian3()
    );
    Cesium.Cartesian3.normalize(north, north);

    // Calculate axis endpoints
    const eastEnd = Cesium.Cartesian3.add(
      originCartesian,
      Cesium.Cartesian3.multiplyByScalar(east, axisLength, new Cesium.Cartesian3()),
      new Cesium.Cartesian3()
    );

    const northEnd = Cesium.Cartesian3.add(
      originCartesian,
      Cesium.Cartesian3.multiplyByScalar(north, axisLength, new Cesium.Cartesian3()),
      new Cesium.Cartesian3()
    );

    const upEnd = Cesium.Cartesian3.add(
      originCartesian,
      Cesium.Cartesian3.multiplyByScalar(up, axisLength, new Cesium.Cartesian3()),
      new Cesium.Cartesian3()
    );

    // Create East axis (X-axis, Red)
    dataSource.entities.add({
      id: 'axis-east',
      name: 'East Axis',
      polyline: {
        positions: [originCartesian, eastEnd],
        width: lineWidth,
        material: Cesium.Color.RED,
        clampToGround: false
      }
    });

    // Create North axis (Y-axis, Green)
    dataSource.entities.add({
      id: 'axis-north',
      name: 'North Axis',
      polyline: {
        positions: [originCartesian, northEnd],
        width: lineWidth,
        material: Cesium.Color.GREEN,
        clampToGround: false
      }
    });

    // Create Up axis (Z-axis, Blue)
    dataSource.entities.add({
      id: 'axis-up',
      name: 'Up Axis',
      polyline: {
        positions: [originCartesian, upEnd],
        width: lineWidth,
        material: Cesium.Color.BLUE,
        clampToGround: false
      }
    });

    // Add labels if enabled
    if (showLabels) {
      // East label (X-axis)
      dataSource.entities.add({
        id: 'label-east',
        name: 'East Label',
        position: eastEnd,
        label: {
          text: 'E / X',
          font: `${labelFontSize}px sans-serif`,
          fillColor: Cesium.Color.RED,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.CENTER,
          horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
          pixelOffset: new Cesium.Cartesian2(10, 0)
        }
      });

      // North label (Y-axis)
      dataSource.entities.add({
        id: 'label-north',
        name: 'North Label',
        position: northEnd,
        label: {
          text: 'N / Y',
          font: `${labelFontSize}px sans-serif`,
          fillColor: Cesium.Color.GREEN,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.CENTER,
          horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
          pixelOffset: new Cesium.Cartesian2(0, -10)
        }
      });

      // Up label (Z-axis)
      dataSource.entities.add({
        id: 'label-up',
        name: 'Up Label',
        position: upEnd,
        label: {
          text: 'U / Z',
          font: `${labelFontSize}px sans-serif`,
          fillColor: Cesium.Color.BLUE,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
          pixelOffset: new Cesium.Cartesian2(0, 10)
        }
      });
    }

    return dataSource;
  }

  /**
   * Remove coordinate axes from the viewer
   * @param viewer - Cesium viewer instance
   */
  static removeCoordinateAxes(viewer: Cesium.Viewer): void {
    const dataSource = viewer.dataSources.getByName('coordinate-axes');
    if (dataSource && dataSource.length > 0) {
      viewer.dataSources.remove(dataSource[0]);
    }
  }
}

