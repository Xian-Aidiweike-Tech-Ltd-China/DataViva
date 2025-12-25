import type * as Cesium from 'cesium';

export async function handlePolygonEntity(params: {
  Cesium: typeof Cesium;
  entityConfig: any;
  entityOptions: any;
  transformCoordinate: (pos: any) => any;
  geometryRenderer: any;
  getDefaultHeightReference: (hr: any) => any;
}): Promise<Cesium.Entity | null> {
  const { Cesium, entityConfig, entityOptions, transformCoordinate, geometryRenderer, getDefaultHeightReference } = params;

  if (!entityConfig.positions || !Array.isArray(entityConfig.positions)) {
    console.warn('[CesiumMap] Polygon entity missing positions:', entityConfig.id);
    return null;
  }

  const transformedPositions = entityConfig.positions.map((pos: any) => {
    const transformed = transformCoordinate(pos);
    return { longitude: transformed.longitude, latitude: transformed.latitude, height: transformed.height || 0 };
  });

  const useThreeJS = geometryRenderer?.shouldUseThreeJS('polygon', entityConfig) || false;

  if (useThreeJS && geometryRenderer) {
    try {
      const geometry = geometryRenderer.createPolygonGeometry(transformedPositions);

      const renderOptions = {
        color: entityConfig.material?.color || entityConfig.style?.color || '#00ff00',
        opacity: entityConfig.style?.opacity !== undefined ? entityConfig.style.opacity : 0.7,
        height: entityConfig.height || 0,
        extrudedHeight: entityConfig.extrudedHeight,
        material: entityConfig.material || entityConfig.style?.material
      };

      const centerPos = entityConfig.position || {
        longitude: transformedPositions.reduce((sum: number, p: any) => sum + p.longitude, 0) / transformedPositions.length,
        latitude: transformedPositions.reduce((sum: number, p: any) => sum + p.latitude, 0) / transformedPositions.length,
        height: transformedPositions[0]?.height || 0
      };

      const cesiumEntity = geometryRenderer.renderGeometryToCesium(geometry, renderOptions, centerPos);
      return cesiumEntity;
    } catch (error) {
      console.error('[CesiumMap] Three.js rendering failed, falling back to Cesium:', error);
    }
  }

  const positions = transformedPositions.map((pos: any) => Cesium.Cartesian3.fromDegrees(pos.longitude, pos.latitude, pos.height || 0));
  const hierarchy = new Cesium.PolygonHierarchy(positions);

  let polygonColor = entityConfig.material?.color
    ? Cesium.Color.fromCssColorString(entityConfig.material.color)
    : Cesium.Color.BLUE;

  const opacity = entityConfig.style?.opacity !== undefined ? entityConfig.style.opacity : 0.7;
  polygonColor = polygonColor.withAlpha(opacity);

  let finalPolygonMaterial: Cesium.Color | Cesium.Property = polygonColor;
  if (entityOptions._timeVaryingMaterial && entityOptions._timeVaryingMaterialProperty === 'color') {
    finalPolygonMaterial = entityOptions._timeVaryingMaterial;
  }

  entityOptions.polygon = {
    hierarchy: hierarchy,
    material: finalPolygonMaterial,
    outline: entityConfig.style?.outline !== undefined ? entityConfig.style.outline : true,
    outlineColor: entityConfig.style?.outlineColor
      ? Cesium.Color.fromCssColorString(entityConfig.style.outlineColor)
      : Cesium.Color.BLACK,
    height: entityConfig.height || 0,
    extrudedHeight: entityConfig.extrudedHeight,
    perPositionHeight: entityConfig.perPositionHeight || false,
    heightReference: getDefaultHeightReference(entityConfig.heightReference)
  };

  return null;
}
