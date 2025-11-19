import * as Cesium from 'cesium';

/**
 * Geometry Instancing utility functions
 * Supports instanced geometry rendering for performance
 */

export interface InstanceConfig {
  geometry: Cesium.Geometry;
  appearance: Cesium.Appearance;
  modelMatrix?: Cesium.Matrix4;
  attributes?: Record<string, any>;
  id?: string;
}

/**
 * Geometry Instancing utility class
 */
export class CesiumInstancingUtils {
  /**
   * Create instanced geometry
   */
  static createInstancedGeometry(
    instances: InstanceConfig[]
  ): Cesium.Primitive {
    const geometryInstances = instances.map((instance) => {
      return new Cesium.GeometryInstance({
        geometry: instance.geometry,
        modelMatrix: instance.modelMatrix,
        attributes: instance.attributes,
        id: instance.id,
      });
    });

    return new Cesium.Primitive({
      geometryInstances,
      appearance: instances[0]?.appearance || new Cesium.PerInstanceColorAppearance(),
      releaseGeometryInstances: false,
      asynchronous: false,
    });
  }

  /**
   * Create instanced geometry with per-instance colors
   */
  static createColoredInstancedGeometry(
    instances: Array<{
      geometry: Cesium.Geometry;
      color: Cesium.Color;
      modelMatrix?: Cesium.Matrix4;
      id?: string;
    }>
  ): Cesium.Primitive {
    const geometryInstances = instances.map((instance, index) => {
      return new Cesium.GeometryInstance({
        geometry: instance.geometry,
        modelMatrix: instance.modelMatrix,
        attributes: {
          color: Cesium.ColorGeometryInstanceAttribute.fromColor(instance.color),
        },
        id: instance.id || `instance-${index}`,
      });
    });

    return new Cesium.Primitive({
      geometryInstances,
      appearance: new Cesium.PerInstanceColorAppearance({
        closed: true,
      }),
      releaseGeometryInstances: false,
      asynchronous: false,
    });
  }

  /**
   * Create instanced geometry with per-instance scales
   */
  static createScaledInstancedGeometry(
    baseGeometry: Cesium.Geometry,
    positions: Array<{ longitude: number; latitude: number; height: number }>,
    scales: Array<{ x: number; y: number; z: number }>,
    colors?: Cesium.Color[]
  ): Cesium.Primitive {
    const geometryInstances = positions.map((position, index) => {
      const scale = scales[index] || { x: 1, y: 1, z: 1 };
      const positionCartesian = Cesium.Cartesian3.fromDegrees(
        position.longitude,
        position.latitude,
        position.height || 0
      );
      const modelMatrix = Cesium.Matrix4.multiplyByUniformScale(
        Cesium.Matrix4.IDENTITY,
        scale.x,
        new Cesium.Matrix4()
      );
      Cesium.Matrix4.setTranslation(modelMatrix, positionCartesian, modelMatrix);

      const attributes: Record<string, any> = {};
      if (colors && colors[index]) {
        attributes.color = Cesium.ColorGeometryInstanceAttribute.fromColor(colors[index]);
      }

      return new Cesium.GeometryInstance({
        geometry: baseGeometry,
        modelMatrix,
        attributes,
        id: `instance-${index}`,
      });
    });

    const appearance = colors
      ? new Cesium.PerInstanceColorAppearance({ closed: true })
      : new Cesium.PerInstanceColorAppearance();

    return new Cesium.Primitive({
      geometryInstances,
      appearance,
      releaseGeometryInstances: false,
      asynchronous: false,
    });
  }
}

