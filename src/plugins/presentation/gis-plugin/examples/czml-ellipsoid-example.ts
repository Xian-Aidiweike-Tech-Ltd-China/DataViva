import * as Cesium from 'cesium';

const czml = [
  { id: 'document', name: 'CZML Geometries: Spheres and Ellipsoids', version: '1.0' },
  {
    id: 'blueEllipsoid',
    position: { cartographicDegrees: [-114.0, 40.0, 300000.0] },
    ellipsoid: {
      radii: { cartesian: [200000.0, 200000.0, 300000.0] },
      material: { solidColor: { color: { rgba: [0, 0, 255, 255] } } }
    }
  },
  {
    id: 'redSphere',
    position: { cartographicDegrees: [-107.0, 40.0, 300000.0] },
    ellipsoid: {
      radii: { cartesian: [300000.0, 300000.0, 300000.0] },
      material: { solidColor: { color: { rgba: [255, 0, 0, 100] } } },
      outline: true,
      outlineColor: { rgbaf: [0, 0, 0, 1] }
    }
  },
  {
    id: 'yellowEllipsoid',
    position: { cartographicDegrees: [-100.0, 40.0, 300000.0] },
    ellipsoid: {
      radii: { cartesian: [200000.0, 200000.0, 300000.0] },
      fill: false,
      outline: true,
      outlineColor: { rgba: [255, 255, 0, 255] },
      slicePartitions: 24,
      stackPartitions: 36
    }
  }
];

async function exampleUsage() {
  const viewer = new Cesium.Viewer('cesiumContainer');
  await viewer.dataSources.add(Cesium.CzmlDataSource.load(czml));
}

export { exampleUsage };
