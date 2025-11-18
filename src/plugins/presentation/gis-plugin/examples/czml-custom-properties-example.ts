/**
 * CZML Custom Properties Example
 *
 * Loads CZML with custom properties (population datasets) and binds those
 * properties to a polygon's extruded height using the helper utilities.
 */

import * as Cesium from 'cesium';
import { CesiumDataSourcesUtils } from '../src/utils';

const czml = [
  {
    id: 'document',
    name: 'CZML Custom Properties',
    version: '1.0',
    clock: {
      interval: '1970/2010',
      currentTime: '1970',
      multiplier: 500000000,
    },
  },
  {
    id: 'custom_property_object',
    name: 'Population data',
    properties: {
      constant_property: true,
      population_intervals: [
        { interval: '1970/1980', number: 2209600 },
        { interval: '1980/1990', number: 2889700 },
        { interval: '1990/2000', number: 3307600 },
        { interval: '2000/2010', number: 4326900 },
      ],
      population_sampled: {
        number: [
          '1970', 2209600,
          '1980', 2889700,
          '1990', 3307600,
          '2000', 4326900,
          '2010', 5049100,
        ],
      },
    },
  },
  {
    id: 'colorado',
    name: 'Colorado',
    polygon: {
      positions: {
        cartographicDegrees: [
          -109.03, 41, 0,
          -102.03, 41, 0,
          -102.03, 37, 0,
          -109.03, 37, 0,
        ],
      },
      material: {
        solidColor: {
          color: { rgba: [0, 255, 0, 150] },
        },
      },
      height: 0,
      extrudedHeight: 0,
    },
  },
];

async function exampleUsage() {
  const viewer = new Cesium.Viewer('cesiumContainer', { shouldAnimate: true });
  const dataSource = await Cesium.CzmlDataSource.load(czml);
  await viewer.dataSources.add(dataSource);
  await viewer.zoomTo(dataSource);

  const scaleFactor = 1 / 50.0;

  // Helper to switch properties
  const applyProperty = (propertyPath: string | string[]) => {
    CesiumDataSourcesUtils.bindCustomPropertyToPolygonExtrusion({
      dataSource,
      targetEntityId: 'colorado',
      sourceEntityId: 'custom_property_object',
      propertyPath,
      scaleFactor,
    });
  };

  // Default to intervals
  applyProperty('population_intervals');

  // Sample switch using basic DOM buttons or any UI
  (document.getElementById('use-intervals') as HTMLButtonElement)?.addEventListener('click', () => {
    applyProperty('population_intervals');
  });
  (document.getElementById('use-sampled') as HTMLButtonElement)?.addEventListener('click', () => {
    applyProperty('population_sampled');
  });
}

export { exampleUsage };
