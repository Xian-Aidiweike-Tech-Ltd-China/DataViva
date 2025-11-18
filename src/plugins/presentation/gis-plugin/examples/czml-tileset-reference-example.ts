/**
 * CZML with 3D Tiles Reference Example
 * 
 * This example demonstrates how CZML packets can directly reference 3D Tiles
 * using the tileset property. When Cesium loads such CZML, it automatically
 * handles the 3D Tiles reference.
 * 
 * Based on Cesium Sandcastle example: https://sandcastle.cesium.com/?id=czml-3d-tiles
 */

import GisPlugin from '../src/index';
import { CesiumDataSourcesUtils } from '../src/utils';
import type { DataSourceConfig, CZMLOptions } from '../src/utils';

// Example 1: CZML with embedded 3D Tiles reference
// This is the pattern shown in the Cesium Sandcastle example
const czmlWithTilesetReference: DataSourceConfig = {
  type: 'czml',
  id: 'czml-with-tileset',
  name: 'CZML with 3D Tiles Reference',
  data: [
    {
      id: 'document',
      version: '1.0',
    },
    {
      id: 'BatchedColors',
      name: 'BatchedColors',
      tileset: {
        uri: '../../SampleData/Cesium3DTiles/Batched/BatchedColors/tileset.json',
      },
    },
  ],
  show: true,
  options: {
    configureClock: true,
    startClock: false,
  } as CZMLOptions,
};

// Example 2: CZML with multiple tileset references
const czmlWithMultipleTilesets: DataSourceConfig = {
  type: 'czml',
  id: 'czml-multiple-tilesets',
  name: 'CZML with Multiple 3D Tiles',
  data: [
    {
      id: 'document',
      version: '1.0',
    },
    {
      id: 'Buildings',
      name: '3D Buildings',
      tileset: {
        uri: 'https://tile.googleapis.com/v1/3dtiles/root.json?key=YOUR_GOOGLE_MAPS_API_KEY',
      },
    },
    {
      id: 'Terrain',
      name: '3D Terrain',
      tileset: {
        uri: 'https://assets.cesium.com/1/',
      },
    },
  ],
  show: true,
  options: {
    configureClock: true,
    startClock: false,
  } as CZMLOptions,
};

// Example 3: CZML with tileset and time-dynamic entities
const czmlWithTilesetAndEntities: DataSourceConfig = {
  type: 'czml',
  id: 'czml-combined',
  name: 'CZML with Tileset and Entities',
  data: [
    {
      id: 'document',
      version: '1.0',
      clock: {
        interval: '2024-01-01T00:00:00Z/2024-01-01T12:00:00Z',
        currentTime: '2024-01-01T00:00:00Z',
        multiplier: 1.0,
      },
    },
    {
      id: 'Buildings',
      name: '3D Buildings',
      tileset: {
        uri: 'https://tile.googleapis.com/v1/3dtiles/root.json?key=YOUR_GOOGLE_MAPS_API_KEY',
      },
    },
    {
      id: 'satellite',
      name: 'Satellite',
      availability: '2024-01-01T00:00:00Z/2024-01-01T12:00:00Z',
      position: {
        epoch: '2024-01-01T00:00:00Z',
        cartographicDegrees: [
          0, -75.59777, 40.03883, 500000,
          3600, -75.0, 40.5, 550000,
          7200, -74.5, 41.0, 600000,
        ],
      },
      point: {
        pixelSize: 10,
        color: {
          rgba: [255, 0, 0, 255],
        },
      },
      path: {
        resolution: 120,
        material: {
          polylineGlow: {
            color: {
              rgba: [255, 0, 0, 255],
            },
            glowPower: 0.25,
          },
        },
        width: 3,
      },
    },
  ],
  show: true,
  options: {
    configureClock: true,
    startClock: true,
    clockMultiplier: 1.0,
    loop: true,
  } as CZMLOptions,
};

// Usage example
async function exampleUsage() {
  const plugin = new GisPlugin();
  const container = document.getElementById('map-container')!;

  // Initialize plugin
  await plugin.initialize();

  // Render with CZML that contains tileset references
  await plugin.render(container, null, {
    accessToken: 'your-cesium-ion-access-token',
    options: {
      dataSources: [czmlWithTilesetReference],
    },
  });

  // Cesium automatically handles the tileset reference in the CZML
  // The 3D Tiles will be loaded and displayed automatically
}

// Example: Extract tileset references from CZML
function extractTilesetExample() {
  const czmlData = [
    {
      id: 'document',
      version: '1.0',
    },
    {
      id: 'BatchedColors',
      name: 'BatchedColors',
      tileset: {
        uri: '../../SampleData/Cesium3DTiles/Batched/BatchedColors/tileset.json',
      },
    },
  ];

  // Extract tileset references
  const tilesetRefs = CesiumDataSourcesUtils.extractTilesetReferencesFromCZML(czmlData);
  console.log('Tileset references:', tilesetRefs);
  // Output: [{ id: 'BatchedColors', name: 'BatchedColors', uri: '...' }]

  // Check if CZML has tileset references
  const hasTilesets = CesiumDataSourcesUtils.hasTilesetReferences(czmlData);
  console.log('Has tileset references:', hasTilesets);
  // Output: true
}

// Example: Load CZML and zoom to tileset entity
async function loadAndZoomExample() {
  const plugin = new GisPlugin();
  const container = document.getElementById('map-container')!;

  await plugin.initialize();

  // Render with CZML
  await plugin.render(container, null, {
    accessToken: 'your-cesium-ion-access-token',
    options: {
      dataSources: [czmlWithTilesetReference],
    },
  });

  // Wait for CZML to load, then zoom to the tileset entity
  // Note: In a real scenario, you'd need to access the viewer and data source
  // This is a conceptual example
  /*
  const viewer = plugin.getViewer(); // Assuming such a method exists
  const dataSource = await CesiumDataSourcesUtils.loadCZML(czmlWithTilesetReference, viewer);
  
  // Zoom to the tileset entity
  await CesiumDataSourcesUtils.zoomToCZMLEntity(
    viewer,
    dataSource,
    'BatchedColors',
    2.0 // 2 second animation
  );
  */
}

// Example: Programmatic approach (similar to Cesium Sandcastle example)
async function programmaticExample() {
  const plugin = new GisPlugin();
  const container = document.getElementById('map-container')!;

  await plugin.initialize();

  // Create CZML data with tileset reference
  const czml = [
    {
      id: 'document',
      version: '1.0',
    },
    {
      id: 'BatchedColors',
      name: 'BatchedColors',
      tileset: {
        uri: '../../SampleData/Cesium3DTiles/Batched/BatchedColors/tileset.json',
      },
    },
  ];

  // Load CZML through the plugin
  await plugin.render(container, null, {
    accessToken: 'your-cesium-ion-access-token',
    options: {
      dataSources: [
        {
          type: 'czml',
          data: czml,
          show: true,
          options: {
            configureClock: true,
            startClock: false,
          },
        },
      ],
    },
  });

  // Cesium automatically:
  // 1. Loads the CZML data source
  // 2. Detects the tileset reference
  // 3. Loads the 3D Tiles
  // 4. Displays both in the scene
}

export {
  czmlWithTilesetReference,
  czmlWithMultipleTilesets,
  czmlWithTilesetAndEntities,
  exampleUsage,
  extractTilesetExample,
  loadAndZoomExample,
  programmaticExample,
};

