import * as Cesium from 'cesium';

const czml = [
  { id: 'document', name: 'CZML Point', version: '1.0' },
  {
    id: 'point 1',
    position: { cartographicDegrees: [-111.0, 40.0, 0] },
    point: {
      color: { rgba: [255, 255, 255, 255] },
      outlineColor: { rgba: [255, 0, 0, 255] },
      outlineWidth: 4,
      pixelSize: 20,
    },
  },
];

async function exampleUsage() {
  const viewer = new Cesium.Viewer('cesiumContainer');
  const dataSource = await Cesium.CzmlDataSource.load(czml);
  await viewer.dataSources.add(dataSource);
  viewer.zoomTo(dataSource);
}

export { exampleUsage };
