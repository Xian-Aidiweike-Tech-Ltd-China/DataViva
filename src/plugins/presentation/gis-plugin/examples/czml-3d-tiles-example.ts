/**
 * CZML with 3D Tiles Integration Example
 * 
 * This example demonstrates how to use CZML data sources together with 3D Tiles
 * in the GIS plugin. This is useful for visualizing time-dynamic entities (like
 * satellites or aircraft) over 3D terrain and buildings.
 * 
 * Based on Cesium Sandcastle example: https://sandcastle.cesium.com/?id=czml-3d-tiles
 */

import * as Cesium from 'cesium';
import GisPlugin from '../src/index';
import type { DataSourceConfig, CZMLOptions } from '../src/utils';
import type { Tileset3DConfig } from '../src/utils/Cesium3DTilesUtils';

// Example 1: CZML with 3D Tiles - Satellite track over buildings
const satelliteWithBuildingsConfig = {
  accessToken: 'your-cesium-ion-access-token',
  initialView: {
    longitude: -75.59777,
    latitude: 40.03883,
    height: 20000000,
  },
  options: {
    // Load 3D Tiles for buildings
    tilesets: [
      {
        id: 'buildings-tileset',
        url: 'https://tile.googleapis.com/v1/3dtiles/root.json?key=YOUR_GOOGLE_MAPS_API_KEY',
        options: {
          maximumScreenSpaceError: 16,
          show: true,
          shadows: Cesium.ShadowMode.ENABLED,
        },
      } as Tileset3DConfig,
    ],
    // Load CZML for satellite track
    dataSources: [
      {
        id: 'satellite-track',
        type: 'czml' as const,
        url: 'https://example.com/path/to/satellite-track.czml',
        name: 'Satellite Track',
        show: true,
        options: {
          configureClock: true,
          startClock: true,
          clockMultiplier: 1.0,
          loop: true,
        } as CZMLOptions,
      } as DataSourceConfig,
    ],
  },
};

// Example 2: CZML with 3D Model and 3D Tiles
const aircraftWithTilesConfig = {
  accessToken: 'your-cesium-ion-access-token',
  initialView: {
    longitude: -75.59777,
    latitude: 40.03883,
    height: 50000,
  },
  options: {
    tilesets: [
      {
        id: 'terrain-tileset',
        url: 'https://assets.cesium.com/1/',
        options: {
          maximumScreenSpaceError: 16,
          show: true,
        },
      } as Tileset3DConfig,
    ],
    dataSources: [
      {
        id: 'aircraft-path',
        type: 'czml' as const,
        name: 'Aircraft Path',
        data: [
          {
            id: 'document',
            name: 'Aircraft Path',
            version: '1.0',
            clock: {
              interval: '2024-01-01T00:00:00Z/2024-01-01T12:00:00Z',
              currentTime: '2024-01-01T00:00:00Z',
              multiplier: 1.0,
            },
          },
          {
            id: 'aircraft',
            name: 'Aircraft',
            availability: '2024-01-01T00:00:00Z/2024-01-01T12:00:00Z',
            position: {
              epoch: '2024-01-01T00:00:00Z',
              cartographicDegrees: [
                0, -75.59777, 40.03883, 10000,
                3600, -75.5, 40.1, 12000,
                7200, -75.4, 40.15, 15000,
              ],
            },
            // 3D Model in CZML
            model: {
              gltf: 'https://example.com/models/aircraft.glb',
              scale: 1.0,
              minimumPixelSize: 64,
              maximumScale: 20000,
              runAnimations: true,
            },
            // Orient model along velocity vector
            orientation: {
              velocityReference: '#position',
            },
            // Path visualization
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
              leadTime: 3600, // Show path 1 hour ahead
              trailTime: 3600, // Show path 1 hour behind
            },
            label: {
              text: 'Aircraft',
              font: '14pt sans-serif',
              fillColor: {
                rgba: [255, 255, 255, 255],
              },
              outlineColor: {
                rgba: [0, 0, 0, 255],
              },
              outlineWidth: 2,
              style: 'FILL_AND_OUTLINE',
              verticalOrigin: 'BOTTOM',
              pixelOffset: {
                cartesian2: [0, -32],
              },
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
      } as DataSourceConfig,
    ],
  },
};

// Example 3: Multiple CZML entities with 3D Tiles
const multipleEntitiesWithTilesConfig = {
  accessToken: 'your-cesium-ion-access-token',
  initialView: {
    longitude: -75.59777,
    latitude: 40.03883,
    height: 20000000,
  },
  options: {
    tilesets: [
      {
        id: 'buildings',
        url: 'https://tile.googleapis.com/v1/3dtiles/root.json?key=YOUR_GOOGLE_MAPS_API_KEY',
        options: {
          maximumScreenSpaceError: 16,
          show: true,
        },
      } as Tileset3DConfig,
      {
        id: 'terrain',
        url: 'https://assets.cesium.com/1/',
        options: {
          maximumScreenSpaceError: 16,
          show: true,
        },
      } as Tileset3DConfig,
    ],
    dataSources: [
      {
        id: 'satellite-1',
        type: 'czml' as const,
        url: 'https://example.com/path/to/satellite1.czml',
        name: 'Satellite 1',
        show: true,
        options: {
          configureClock: true,
          startClock: true,
          clockMultiplier: 1.0,
          loop: true,
        } as CZMLOptions,
      } as DataSourceConfig,
      {
        id: 'satellite-2',
        type: 'czml' as const,
        url: 'https://example.com/path/to/satellite2.czml',
        name: 'Satellite 2',
        show: true,
        options: {
          configureClock: true,
          startClock: true,
          clockMultiplier: 1.0,
          loop: true,
        } as CZMLOptions,
      } as DataSourceConfig,
      {
        id: 'aircraft-fleet',
        type: 'czml' as const,
        url: 'https://example.com/path/to/aircraft-fleet.czml',
        name: 'Aircraft Fleet',
        show: true,
        options: {
          configureClock: true,
          startClock: true,
          clockMultiplier: 2.0, // 2x speed
          loop: false,
        } as CZMLOptions,
      } as DataSourceConfig,
    ],
  },
};

// Usage example
async function exampleUsage() {
  const plugin = new GisPlugin();
  const container = document.getElementById('map-container')!;

  // Initialize plugin
  await plugin.initialize();

  // Render with CZML and 3D Tiles
  await plugin.render(container, null, satelliteWithBuildingsConfig);

  // The plugin will automatically:
  // 1. Load 3D Tiles first (buildings/terrain)
  // 2. Load CZML data sources
  // 3. Configure the clock based on CZML settings
  // 4. Display time-dynamic entities over the 3D scene
}

// Example: Programmatic access to CZML and 3D Tiles
async function programmaticExample() {
  const plugin = new GisPlugin();
  const container = document.getElementById('map-container')!;

  await plugin.initialize();

  // Render with basic config
  await plugin.render(container, null, {
    accessToken: 'your-cesium-ion-access-token',
  });

  // Add 3D Tiles
  await plugin.update(null, {
    options: {
      tilesets: [
        {
          id: 'buildings',
          url: 'https://tile.googleapis.com/v1/3dtiles/root.json?key=YOUR_GOOGLE_MAPS_API_KEY',
          options: {
            maximumScreenSpaceError: 16,
            show: true,
          },
        } as Tileset3DConfig,
      ],
    },
  });

  // Add CZML data source
  await plugin.update(null, {
    options: {
      dataSources: [
        {
          id: 'satellite',
          type: 'czml' as const,
          url: 'https://example.com/path/to/satellite.czml',
          name: 'Satellite',
          show: true,
          options: {
            configureClock: true,
            startClock: true,
            loop: true,
          } as CZMLOptions,
        } as DataSourceConfig,
      ],
    },
  });
}

export {
  satelliteWithBuildingsConfig,
  aircraftWithTilesConfig,
  multipleEntitiesWithTilesConfig,
  exampleUsage,
  programmaticExample,
};

