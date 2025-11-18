/**
 * CZML Box Geometry Example
 *
 * Demonstrates how to describe 3D box geometries in CZML with solid colors,
 * outlines, and different fill options. Matches the Cesium Sandcastle sample
 * for CZML boxes.
 */

import GisPlugin from '../src/index';
import type { DataSourceConfig, CZMLOptions } from '../src/utils';

const czmlBoxes: DataSourceConfig = {
  type: 'czml',
  id: 'czml-boxes',
  name: 'CZML Boxes',
  data: [
    {
      id: 'document',
      name: 'box',
      version: '1.0',
    },
    {
      id: 'shape1',
      name: 'Blue box',
      position: {
        cartographicDegrees: [-114.0, 40.0, 300000.0],
      },
      box: {
        dimensions: {
          cartesian: [400000.0, 300000.0, 500000.0],
        },
        material: {
          solidColor: {
            color: {
              rgba: [0, 0, 255, 255],
            },
          },
        },
      },
    },
    {
      id: 'shape2',
      name: 'Red box with black outline',
      position: {
        cartographicDegrees: [-107.0, 40.0, 300000.0],
      },
      box: {
        dimensions: {
          cartesian: [400000.0, 300000.0, 500000.0],
        },
        material: {
          solidColor: {
            color: {
              rgba: [255, 0, 0, 128],
            },
          },
        },
        outline: true,
        outlineColor: {
          rgba: [0, 0, 0, 255],
        },
      },
    },
    {
      id: 'shape3',
      name: 'Yellow box outline',
      position: {
        cartographicDegrees: [-100.0, 40.0, 300000.0],
      },
      box: {
        dimensions: {
          cartesian: [400000.0, 300000.0, 500000.0],
        },
        fill: false,
        outline: true,
        outlineColor: {
          rgba: [255, 255, 0, 255],
        },
      },
    },
  ],
  show: true,
  options: {
    configureClock: false,
    zoomToEntity: 'shape1',
  } as CZMLOptions,
};

// Usage example
async function exampleUsage() {
  const plugin = new GisPlugin();
  const container = document.getElementById('map-container');
  if (!container) {
    throw new Error('Container not found');
  }

  await plugin.initialize();

  await plugin.render(container, null, {
    accessToken: 'your-cesium-ion-access-token',
    options: {
      dataSources: [czmlBoxes],
    },
  });
}

export { czmlBoxes, exampleUsage };
