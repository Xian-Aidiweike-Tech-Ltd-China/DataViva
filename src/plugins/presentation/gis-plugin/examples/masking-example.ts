/**
 * Masking Example - Show Only a Specified Area
 * 
 * This example demonstrates how to use masking to show only a specified area on the map.
 * Masking hides everything outside a polygon boundary, making it useful for focusing on
 * specific regions or creating custom view boundaries.
 */

import GisPlugin from '../src/index';

/**
 * Example 1: Basic Masking Configuration
 */
export const basicMaskingExample = {
  initialView: {
    longitude: 108.94234,
    latitude: 34.26101,
    height: 1500
  },
  accessToken: 'your-cesium-ion-access-token',
  masking: {
    enabled: true,
    polygon: [
      { longitude: 108.9398, latitude: 34.3416 },
      { longitude: 108.9498, latitude: 34.3416 },
      { longitude: 108.9498, latitude: 34.3516 },
      { longitude: 108.9398, latitude: 34.3516 }
    ],
    inverse: true,        // Mask outside (show only inside)
    edgeColor: "#ffffff", // White edge
    edgeWidth: 1.0        // 1 pixel width
  },
  entities: [
    {
      id: 'point-1',
      type: 'point',
      position: {
        longitude: 108.94234,
        latitude: 34.26101,
        height: 0
      },
      point: {
        pixelSize: 20,
        color: 'RED'
      }
    }
  ]
};

/**
 * Example 2: Programmatic Masking
 */
export async function programmaticMaskingExample(container: HTMLElement) {
  const plugin = new GisPlugin();
  
  // Initialize plugin
  await plugin.render(container, null, {
    initialView: {
      longitude: 108.94234,
      latitude: 34.26101,
      height: 1500
    },
    accessToken: 'your-cesium-ion-access-token'
  });

  // Apply masking after initialization
  plugin.applyMasking({
    enabled: true,
    polygon: [
      { longitude: 108.9300, latitude: 34.3400 },
      { longitude: 108.9500, latitude: 34.3400 },
      { longitude: 108.9500, latitude: 34.3600 },
      { longitude: 108.9300, latitude: 34.3600 }
    ],
    inverse: true,
    edgeColor: "#00ff00", // Green edge
    edgeWidth: 2.0
  });

  // Later, update the masking
  setTimeout(() => {
    plugin.updateMasking({
      enabled: true,
      polygon: [
        { longitude: 108.9350, latitude: 34.3450 },
        { longitude: 108.9450, latitude: 34.3450 },
        { longitude: 108.9450, latitude: 34.3550 },
        { longitude: 108.9350, latitude: 34.3550 }
      ],
      edgeColor: "#ff0000", // Red edge
      edgeWidth: 3.0
    });
  }, 5000);

  // Remove masking after 10 seconds
  setTimeout(() => {
    plugin.removeMasking();
  }, 10000);
}

/**
 * Example 3: Masking with Coordinate System Support
 */
export const maskingWithCoordinateSystems = {
  initialView: {
    longitude: 108.94234,
    latitude: 34.26101,
    height: 1500
  },
  masking: {
    enabled: true,
    polygon: [
      { 
        longitude: 108.9398, 
        latitude: 34.3416, 
        coordinateSystem: 'WGS84' 
      },
      { 
        longitude: 108.9498, 
        latitude: 34.3416, 
        coordinateSystem: 'GCJ02'  // Will be transformed to WGS84
      },
      { 
        longitude: 108.9498, 
        latitude: 34.3516, 
        coordinateSystem: 'BD09'  // Will be transformed to WGS84
      },
      { 
        longitude: 108.9398, 
        latitude: 34.3516 
        // Defaults to WGS84
      }
    ],
    inverse: true,
    edgeColor: "#ffffff",
    edgeWidth: 1.5
  }
};

/**
 * Example 4: Inverse Masking (Show Outside, Hide Inside)
 */
export const inverseMaskingExample = {
  initialView: {
    longitude: 108.94234,
    latitude: 34.26101,
    height: 1500
  },
  masking: {
    enabled: true,
    polygon: [
      { longitude: 108.9398, latitude: 34.3416 },
      { longitude: 108.9498, latitude: 34.3416 },
      { longitude: 108.9498, latitude: 34.3516 },
      { longitude: 108.9398, latitude: 34.3516 }
    ],
    inverse: false, // Mask inside (show only outside)
    edgeColor: "#ffff00", // Yellow edge
    edgeWidth: 2.0
  }
};

/**
 * Example 5: Complex Polygon Masking
 */
export const complexPolygonMasking = {
  initialView: {
    longitude: 108.94234,
    latitude: 34.26101,
    height: 2000
  },
  masking: {
    enabled: true,
    polygon: [
      // Create a complex polygon shape
      { longitude: 108.9300, latitude: 34.3400 },
      { longitude: 108.9400, latitude: 34.3300 },
      { longitude: 108.9500, latitude: 34.3400 },
      { longitude: 108.9550, latitude: 34.3500 },
      { longitude: 108.9500, latitude: 34.3600 },
      { longitude: 108.9400, latitude: 34.3650 },
      { longitude: 108.9300, latitude: 34.3600 },
      { longitude: 108.9250, latitude: 34.3500 }
    ],
    inverse: true,
    edgeColor: "#00ffff", // Cyan edge
    edgeWidth: 2.5
  }
};

/**
 * Example 6: Clip Masking (Default Type)
 * Uses clipping polygons to hide areas outside the polygon
 * This is the default masking type and works in all Cesium versions
 */
export const clipMaskingExample = {
  initialView: {
    longitude: 108.94234,
    latitude: 34.26101,
    height: 1500
  },
  masking: {
    enabled: true,
    type: 'clip', // Explicitly set to 'clip' (this is the default)
    polygon: [
      { longitude: 108.9398, latitude: 34.3416 },
      { longitude: 108.9498, latitude: 34.3416 },
      { longitude: 108.9498, latitude: 34.3516 },
      { longitude: 108.9398, latitude: 34.3516 }
    ],
    inverse: true,        // Mask outside (show only inside)
    edgeColor: "#ffffff", // White edge
    edgeWidth: 1.0        // 1 pixel width
  }
};

/**
 * Example 7: CZML-style Inverse Polygon Masking
 * Renders an inverse polygon (outer boundary minus inner polygon)
 * Tints everything outside the specified polygon with a semi-transparent overlay
 * Similar to CZML background mapping effect
 */
export const czmlMaskingExample = {
  initialView: {
    longitude: -108.0,
    latitude: 34.0,
    height: 2500
  },
  masking: {
    enabled: true,
    type: 'inverse', // Use inverse polygon masking
    polygon: [
      { longitude: -115.0, latitude: 37.0 },
      { longitude: -115.0, latitude: 32.0 },
      { longitude: -107.0, latitude: 33.0 },
      { longitude: -102.0, latitude: 31.0 },
      { longitude: -102.0, latitude: 35.0 }
    ],
    backgroundColor: '#000000', // Black overlay color
    backgroundAlpha: 0.45,      // 45% opacity
    edgeColor: '#ff00ff',       // Magenta outline
    edgeWidth: 2,               // 2 pixel outline width
    outerBoundary: [            // Optional: custom outer boundary (defaults to world-sized if not provided)
      { longitude: -180, latitude: 85 },
      { longitude: -180, latitude: -85 },
      { longitude: 180, latitude: -85 },
      { longitude: 180, latitude: 85 }
    ],
    cameraConstraints: {
      minZoomScale: 0.05, // Allow zooming in tighter than default
      maxZoomScale: 15,   // Prevent zooming out too far
      movementScale: 2    // Keep the hole firmly centered in view
    }
  }
};

/**
 * Example 8: Comparison - Switching Between Clip and CZML Masking
 * Demonstrates how to switch between the two masking types programmatically
 */
export async function maskingTypeComparisonExample(container: HTMLElement) {
  const plugin = new GisPlugin();
  
  // Initialize plugin
  await plugin.render(container, null, {
    initialView: {
      longitude: 108.94234,
      latitude: 34.26101,
      height: 1500
    },
    accessToken: 'your-cesium-ion-access-token'
  });

  const polygon = [
    { longitude: 108.9398, latitude: 34.3416 },
    { longitude: 108.9498, latitude: 34.3416 },
    { longitude: 108.9498, latitude: 34.3516 },
    { longitude: 108.9398, latitude: 34.3516 }
  ];

  // Start with clip masking (default)
  console.log('Applying clip masking...');
  plugin.applyMasking({
    enabled: true,
    type: 'clip',
    polygon,
    inverse: true,
    edgeColor: "#00ff00", // Green edge
    edgeWidth: 2.0
  });

  // Switch to CZML masking after 5 seconds
  setTimeout(() => {
    console.log('Switching to CZML masking...');
    plugin.updateMasking({
      enabled: true,
      type: 'inverse',
      polygon,
      backgroundColor: '#000000',
      backgroundAlpha: 0.5,
      edgeColor: '#ff00ff', // Magenta edge
      edgeWidth: 2
    });
  }, 5000);

  // Switch back to clip masking after 10 seconds
  setTimeout(() => {
    console.log('Switching back to clip masking...');
    plugin.updateMasking({
      enabled: true,
      type: 'clip',
      polygon,
      inverse: true,
      edgeColor: "#0000ff", // Blue edge
      edgeWidth: 2.0
    });
  }, 10000);

  // Remove masking after 15 seconds
  setTimeout(() => {
    console.log('Removing masking...');
    plugin.removeMasking();
  }, 15000);
}

