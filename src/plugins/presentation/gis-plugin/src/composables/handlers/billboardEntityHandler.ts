import type * as Cesium from 'cesium';

export async function handleBillboardEntity(params: {
  Cesium: typeof Cesium;
  entityConfig: any;
  entityOptions: any;
  transformCoordinate: (pos: any) => any;
}): Promise<void> {
  const { Cesium, entityConfig, entityOptions, transformCoordinate } = params;

  if (!entityConfig.position) {
    return;
  }

  const transformed = transformCoordinate(entityConfig.position);
  const position = Cesium.Cartesian3.fromDegrees(transformed.longitude, transformed.latitude, transformed.height || 0);

  entityOptions.position = position;
  entityOptions.billboard = {
    image: entityConfig.billboard?.image || entityConfig.billboard?.imageUrl || '',
    scale: entityConfig.billboard?.scale || 1.0,
    rotation: entityConfig.billboard?.rotation ? Cesium.Math.toRadians(entityConfig.billboard.rotation) : 0,
    alignedAxis: entityConfig.billboard?.alignedAxis
      ? new Cesium.Cartesian3(
          entityConfig.billboard.alignedAxis.x || 0,
          entityConfig.billboard.alignedAxis.y || 0,
          entityConfig.billboard.alignedAxis.z || 0
        )
      : undefined,
    width: entityConfig.billboard?.width,
    height: entityConfig.billboard?.height,
    color: entityConfig.billboard?.color ? Cesium.Color.fromCssColorString(entityConfig.billboard.color) : Cesium.Color.WHITE,
    verticalOrigin: entityConfig.billboard?.verticalOrigin
      ? Cesium.VerticalOrigin[entityConfig.billboard.verticalOrigin as keyof typeof Cesium.VerticalOrigin]
      : Cesium.VerticalOrigin.CENTER,
    horizontalOrigin: entityConfig.billboard?.horizontalOrigin
      ? Cesium.HorizontalOrigin[entityConfig.billboard.horizontalOrigin as keyof typeof Cesium.HorizontalOrigin]
      : Cesium.HorizontalOrigin.CENTER,
    pixelOffset: entityConfig.billboard?.pixelOffset
      ? new Cesium.Cartesian2(entityConfig.billboard.pixelOffset.x || 0, entityConfig.billboard.pixelOffset.y || 0)
      : new Cesium.Cartesian2(0, 0),
    heightReference: entityConfig.heightReference
      ? Cesium.HeightReference[entityConfig.heightReference as keyof typeof Cesium.HeightReference]
      : Cesium.HeightReference.NONE
  };
}
