import type * as Cesium from 'cesium';

export async function handlePolylineVolumeEntity(params: {
  Cesium: typeof Cesium;
  entityConfig: any;
  entityOptions: any;
  transformCoordinate: (pos: any) => any;
}): Promise<void> {
  const { Cesium, entityConfig, entityOptions, transformCoordinate } = params;

  if (!entityConfig.positions || !Array.isArray(entityConfig.positions) || !entityConfig.polylineVolume) {
    return;
  }

  const transformedPositions = entityConfig.positions.map((pos: any) => {
    const transformed = transformCoordinate(pos);
    return Cesium.Cartesian3.fromDegrees(transformed.longitude, transformed.latitude, transformed.height || 0);
  });

  const shape = entityConfig.polylineVolume.shape || [
    new Cesium.Cartesian2(-50, -50),
    new Cesium.Cartesian2(50, -50),
    new Cesium.Cartesian2(50, 50),
    new Cesium.Cartesian2(-50, 50)
  ];

  let volumeColor = entityConfig.material?.color ? Cesium.Color.fromCssColorString(entityConfig.material.color) : Cesium.Color.BLUE;
  const opacity = entityConfig.style?.opacity !== undefined ? entityConfig.style.opacity : 0.7;
  volumeColor = volumeColor.withAlpha(opacity);

  entityOptions.polylineVolume = {
    positions: transformedPositions,
    shape: shape.map((pt: any) => (pt instanceof Cesium.Cartesian2 ? pt : new Cesium.Cartesian2(pt.x || 0, pt.y || 0))),
    material: volumeColor,
    outline: entityConfig.style?.outline !== undefined ? entityConfig.style.outline : true,
    outlineColor: entityConfig.style?.outlineColor
      ? Cesium.Color.fromCssColorString(entityConfig.style.outlineColor)
      : Cesium.Color.BLACK
  };
}
