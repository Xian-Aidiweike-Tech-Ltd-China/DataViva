import * as Cesium from 'cesium';

const czml = [
  { id: 'document', name: 'CZML Geometries: Rectangle', version: '1.0' },
  {
    id: 'redRectangle',
    rectangle: {
      coordinates: { wsenDegrees: [-120, 40, -110, 50] },
      height: 600000,
      extrudedHeight: 0,
      material: { solidColor: { color: { rgba: [255, 0, 0, 100] } } },
      outline: true,
      outlineColor: { rgba: [0, 0, 0, 255] }
    }
  },
  {
    id: 'stripeRectangle',
    rectangle: {
      coordinates: { wsenDegrees: [-105, 40, -95, 50] },
      material: {
        stripe: {
          orientation: 'VERTICAL',
          evenColor: { rgba: [0, 255, 0, 255] },
          oddColor: { rgba: [0, 0, 255, 255] },
          repeat: 5
        }
      }
    }
  },
  {
    id: 'yellowRectangle',
    rectangle: {
      coordinates: { wsenDegrees: [-90, 40, -80, 50] },
      height: 600000,
      fill: false,
      outline: true,
      outlineColor: { rgba: [255, 255, 0, 255] },
      outlineWidth: 2,
      rotation: 0.5
    }
  },
  {
    id: 'textureRectangle',
    rectangle: {
      coordinates: { wsenDegrees: [-75, 40, -50, 45] },
      height: 600000,
      material: {
        image: {
          image: { uri: '../images/Cesium_Logo_Color.jpg' },
          color: { rgba: [255, 255, 255, 128] }
        }
      }
    }
  }
];

async function exampleUsage() {
  const viewer = new Cesium.Viewer('cesiumContainer');
  await viewer.dataSources.add(Cesium.CzmlDataSource.load(czml));
}

export { exampleUsage };
