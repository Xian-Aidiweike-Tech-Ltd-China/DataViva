/**
 * CZML Data Source Example
 * 
 * This example demonstrates how to use CZML (Cesium Language) data sources
 * with the GIS plugin, including time-based animations and clock configuration.
 */

import GisPlugin from '../src/index';
import type { DataSourceConfig, CZMLOptions } from '../src/utils';

// Example 1: Basic CZML from URL
const basicCZMLConfig: DataSourceConfig = {
  type: 'czml',
  id: 'satellite-track',
  url: 'https://example.com/path/to/satellite.czml',
  name: 'Satellite Track',
  show: true,
  options: {
    configureClock: true,
    startClock: false,
    clockMultiplier: 1.0,
    loop: true,
  } as CZMLOptions,
};

// Example 2: CZML with custom clock range
const czmlWithClockRange: DataSourceConfig = {
  type: 'czml',
  id: 'aircraft-path',
  url: 'https://example.com/path/to/aircraft.czml',
  name: 'Aircraft Path',
  show: true,
  options: {
    configureClock: true,
    startClock: true,
    clockMultiplier: 2.0, // 2x speed
    loop: false,
    clockRange: {
      start: '2024-01-01T00:00:00Z',
      stop: '2024-01-01T12:00:00Z',
      current: '2024-01-01T00:00:00Z',
    },
  } as CZMLOptions,
};

// Example 3: Inline CZML data
const inlineCZMLData = [
  {
    id: 'document',
    name: 'CZML Example',
    version: '1.0',
    clock: {
      interval: '2024-01-01T00:00:00Z/2024-01-01T12:00:00Z',
      currentTime: '2024-01-01T00:00:00Z',
      multiplier: 1.0,
    },
  },
  {
    id: 'satellite',
    name: 'Satellite',
    availability: '2024-01-01T00:00:00Z/2024-01-01T12:00:00Z',
    position: {
      epoch: '2024-01-01T00:00:00Z',
      cartographicDegrees: [
        0, -100, 0, 0,
        3600, -90, 0, 100000,
        7200, -80, 0, 200000,
      ],
    },
    point: {
      pixelSize: 10,
      color: {
        rgba: [255, 255, 0, 255],
      },
    },
    path: {
      resolution: 120,
      material: {
        polylineOutline: {
          color: {
            rgba: [255, 255, 0, 255],
          },
          outlineColor: {
            rgba: [0, 0, 0, 255],
          },
          outlineWidth: 2,
        },
      },
      width: 2,
    },
  },
];

const inlineCZMLConfig: DataSourceConfig = {
  type: 'czml',
  id: 'inline-czml',
  name: 'Inline CZML Example',
  data: inlineCZMLData,
  show: true,
  options: {
    configureClock: true,
    startClock: true,
    clockMultiplier: 1.0,
    loop: true,
  } as CZMLOptions,
};

// Example usage
async function exampleUsage() {
  const plugin = new GisPlugin();
  const container = document.getElementById('map-container')!;

  // Initialize plugin
  await plugin.initialize();

  // Render with CZML data sources
  await plugin.render(container, null, {
    accessToken: 'your-cesium-ion-access-token',
    options: {
      dataSources: [
        basicCZMLConfig,
        czmlWithClockRange,
        inlineCZMLConfig,
      ],
    },
  });

  // Example: Update CZML data source programmatically
  // Note: This requires access to the viewer instance
  // In practice, you would use the plugin's update method or
  // access the data source through the CesiumMap component
}

// Example: Working with CZML utilities directly
import { CesiumDataSourcesUtils } from '../src/utils';

async function czmlUtilitiesExample() {
  // Load CZML data source
  const dataSource = await CesiumDataSourcesUtils.loadCZML(
    basicCZMLConfig,
    undefined // viewer would be passed here in actual usage
  );

  // Get clock information
  const clockInfo = CesiumDataSourcesUtils.getCZMLClockInfo(dataSource);
  console.log('Clock info:', clockInfo);

  // Get time range from entities
  const timeRange = CesiumDataSourcesUtils.getCZMLTimeRange(dataSource);
  console.log('Time range:', timeRange);

  // Update CZML data
  const updatedData = [
    {
      id: 'satellite',
      position: {
        epoch: '2024-01-01T00:00:00Z',
        cartographicDegrees: [
          0, -110, 0, 0,
          3600, -100, 0, 150000,
        ],
      },
    },
  ];
  await CesiumDataSourcesUtils.updateCZML(dataSource, updatedData);

  // Reload from URL
  if (basicCZMLConfig.url) {
    await CesiumDataSourcesUtils.reloadCZML(dataSource, basicCZMLConfig.url);
  }
}

export {
  basicCZMLConfig,
  czmlWithClockRange,
  inlineCZMLConfig,
  inlineCZMLData,
  exampleUsage,
  czmlUtilitiesExample,
};

