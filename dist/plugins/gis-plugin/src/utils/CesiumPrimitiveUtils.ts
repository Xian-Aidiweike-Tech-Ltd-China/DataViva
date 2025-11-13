import * as Cesium from 'cesium';

/**
 * Custom Primitive utility functions
 * Supports custom primitive rendering beyond entities
 */

export interface CustomPrimitiveConfig {
  geometry?: Cesium.Geometry;
  appearance?: Cesium.Appearance;
  modelMatrix?: Cesium.Matrix4;
  id?: string;
  attributes?: Record<string, Cesium.GeometryAttribute>;
  indices?: number[];
  primitiveType?: Cesium.PrimitiveType;
  boundingSphere?: Cesium.BoundingSphere;
}

/**
 * Custom Primitive utility class
 */
export class CesiumPrimitiveUtils {
  /**
   * Create a custom primitive
   */
  static createCustomPrimitive(config: CustomPrimitiveConfig): Cesium.Primitive {
    const {
      geometry,
      appearance,
      modelMatrix,
      attributes,
      primitiveType: _primitiveType = Cesium.PrimitiveType.TRIANGLES,
    } = config;

    if (!geometry && !attributes) {
      throw new Error('Either geometry or attributes must be provided');
    }

    const primitive = new Cesium.Primitive({
      geometryInstances: geometry
        ? new Cesium.GeometryInstance({
            geometry,
            attributes: attributes
              ? Object.keys(attributes).reduce((acc, key) => {
                  acc[key] = new Cesium.GeometryAttribute({
                    componentDatatype: Cesium.ComponentDatatype.FLOAT,
                    componentsPerAttribute: 3,
                    values: attributes[key].values || [],
                  });
                  return acc;
                }, {} as Record<string, Cesium.GeometryAttribute>)
              : undefined,
            id: config.id,
          })
        : undefined,
      appearance: appearance || new Cesium.PerInstanceColorAppearance(),
      modelMatrix,
      // primitiveType is not a direct property of Primitive constructor
      // It's determined by the geometry type
    });

    return primitive;
  }

  /**
   * Create a primitive from geometry
   */
  static createPrimitiveFromGeometry(
    geometry: Cesium.Geometry,
    appearance: Cesium.Appearance,
    modelMatrix?: Cesium.Matrix4
  ): Cesium.Primitive {
    return new Cesium.Primitive({
      geometryInstances: new Cesium.GeometryInstance({
        geometry,
      }),
      appearance,
      modelMatrix,
    });
  }

  /**
   * Create a colored primitive
   */
  static createColoredPrimitive(
    geometry: Cesium.Geometry,
    color: Cesium.Color,
    modelMatrix?: Cesium.Matrix4
  ): Cesium.Primitive {
    return this.createPrimitiveFromGeometry(
      geometry,
      new Cesium.PerInstanceColorAppearance({
        closed: true,
        translucent: color.alpha < 1.0,
      }),
      modelMatrix
    );
  }

  /**
   * Create a textured primitive
   */
  static createTexturedPrimitive(
    geometry: Cesium.Geometry,
    textureUrl: string,
    modelMatrix?: Cesium.Matrix4
  ): Cesium.Primitive {
    return this.createPrimitiveFromGeometry(
      geometry,
      new Cesium.MaterialAppearance({
        material: Cesium.Material.fromType('Image', {
          image: textureUrl,
        }),
        translucent: false,
      }),
      modelMatrix
    );
  }

  /**
   * Create a primitive with custom shader
   */
  static createShaderPrimitive(
    geometry: Cesium.Geometry,
    vertexShaderSource: string,
    fragmentShaderSource: string,
    uniforms?: Record<string, any>,
    modelMatrix?: Cesium.Matrix4
  ): Cesium.Primitive {
    const appearance = new Cesium.Appearance({
      vertexShaderSource,
      fragmentShaderSource,
      translucent: false,
    });

    // Set uniforms if provided
    if (uniforms) {
      Object.keys(uniforms).forEach((key) => {
        (appearance as any)[key] = uniforms[key];
      });
    }

    return this.createPrimitiveFromGeometry(geometry, appearance, modelMatrix);
  }
}

