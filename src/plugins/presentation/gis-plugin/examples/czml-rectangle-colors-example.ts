/**
 * CZML Rectangle Colors Example
 *
 * Demonstrates solidColor materials using both RGBA (0-255) and RGBAF (0-1)
 * color arrays for rectangle geometries. Matches the Cesium sample for CZML
 * color materials.
 */

import GisPlugin from '../src/index';
import type { DataSourceConfig, CZMLOptions } from '../src/utils';

const rectangleColorsCZML: DataSourceConfig = {
  type: 'czml',
  id: 'czml-rectangle-colors',
  name: 'CZML Rectangle Colors',
  data: [
    {
      id: 'document',
      name: 'CZML Colors',
      version: '1.0',
    },
    {
      id: 'rgba',
      name: 'Rectangle with outline using RGBA Colors',
      rectangle: {
        coordinates: {
          wsenDegrees: [-120, 40, -110, 50],
        },
        fill: true,
        material: {
          solidColor: {
            color: {
              rgba: [255, 0, 0, 100],
            },
          },
        },
        height: 0,
        outline: true,
        outlineColor: {
          rgba: [0, 0, 0, 255],
        },
      },
    },
    {
      id: 'rgbaf',
      name: 'Rectangle using RGBAF Colors',
      rectangle: {
        coordinates: {
          wsenDegrees: [-100, 40, -90, 50],
        },
        fill: true,
        material: {
          solidColor: {
            color: {
              rgbaf: [1, 0, 0, 0.39],
            },
          },
        },
        height: 0,
        outline: true,
        outlineColor: {
          rgba: [0, 0, 0, 255],
        },
      },
    },
  ],
  show: true,
  options: {
    configureClock: false,
    zoomToEntity: 'rgba',
  } as CZMLOptions,
};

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
      dataSources: [rectangleColorsCZML],
    },
  });
}

export { rectangleColorsCZML, exampleUsage };
