/**
 * CZML Billboard and Label Example
 * 
 * This example demonstrates how to create basic CZML with billboards and labels.
 * Billboards are 2D images that always face the camera, and labels provide text
 * annotations for entities.
 * 
 * Based on Cesium Sandcastle example for basic CZML billboard and label.
 */

import GisPlugin from '../src/index';
import type { DataSourceConfig, CZMLOptions } from '../src/utils';

// Example 1: Basic CZML with billboard and label (matching Cesium Sandcastle example)
const basicBillboardLabelCZML: DataSourceConfig = {
  type: 'czml',
  id: 'czml-billboard-label',
  name: 'Basic CZML Billboard and Label',
  data: [
    {
      id: 'document',
      name: 'Basic CZML billboard and label',
      version: '1.0',
    },
    {
      id: 'some-unique-id',
      name: 'AGI',
      description:
        "<p><a href='http://www.agi.com' target='_blank'>Analytical Graphics, Inc.</a> (AGI) founded Cesium.</p>",
      billboard: {
        image:
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAACvSURBVDhPrZDRDcMgDAU9GqN0lIzijw6SUbJJygUeNQgSqepJTyHG91LVVpwDdfxM3T9TSl1EXZvDwii471fivK73cBFFQNTT/d2KoGpfGOpSIkhUpgUMxq9DFEsWv4IXhlyCnhBFnZcFEEuYqbiUlNwWgMTdrZ3JbQFoEVG53rd8ztG9aPJMnBUQf/VFraBJeWnLS0RfjbKyLJA8FkT5seDYS1Qwyv8t0B/5C2ZmH2/eTGNNBgMmAAAAAElFTkSuQmCC',
        scale: 1.5,
      },
      label: {
        fillColor: {
          rgba: [255, 255, 255, 255],
        },
        font: '12pt Lucida Console',
        horizontalOrigin: 'LEFT',
        pixelOffset: {
          cartesian2: [8, 0],
        },
        style: 'FILL',
        text: 'AGI',
        showBackground: true,
        backgroundColor: {
          rgba: [112, 89, 57, 200],
        },
      },
      position: {
        cartesian: [1216361.4096947117, -4736253.175342511, 4081267.4865667094],
      },
    },
  ],
  show: true,
  options: {
    configureClock: false, // No time-based animation for static entities
  } as CZMLOptions,
};

// Example 2: Multiple billboards with labels
const multipleBillboardsCZML: DataSourceConfig = {
  type: 'czml',
  id: 'multiple-billboards',
  name: 'Multiple Billboards',
  data: [
    {
      id: 'document',
      name: 'Multiple Billboards',
      version: '1.0',
    },
    {
      id: 'location-1',
      name: 'Location 1',
      billboard: {
        image: 'https://example.com/images/marker.png',
        scale: 1.0,
        verticalOrigin: 'BOTTOM',
      },
      label: {
        text: 'Location 1',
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
      position: {
        cartographicDegrees: [-75.59777, 40.03883, 0],
      },
    },
    {
      id: 'location-2',
      name: 'Location 2',
      billboard: {
        image: 'https://example.com/images/marker.png',
        scale: 1.0,
        verticalOrigin: 'BOTTOM',
      },
      label: {
        text: 'Location 2',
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
      position: {
        cartographicDegrees: [-75.5, 40.1, 0],
      },
    },
  ],
  show: true,
  options: {
    configureClock: false,
  } as CZMLOptions,
};

// Example 3: Billboard with custom styling
const customStyledBillboardCZML: DataSourceConfig = {
  type: 'czml',
  id: 'custom-billboard',
  name: 'Custom Styled Billboard',
  data: [
    {
      id: 'document',
      name: 'Custom Styled Billboard',
      version: '1.0',
    },
    {
      id: 'custom-marker',
      name: 'Custom Marker',
      billboard: {
        image: 'https://example.com/images/custom-icon.png',
        scale: 2.0,
        rotation: 0.0,
        alignedAxis: {
          cartesian: [0, 0, 1],
        },
        verticalOrigin: 'BOTTOM',
        horizontalOrigin: 'CENTER',
        color: {
          rgba: [255, 255, 255, 255],
        },
        eyeOffset: {
          cartesian: [0, 0, 0],
        },
        pixelOffset: {
          cartesian2: [0, 0],
        },
        scaleByDistance: {
          nearFarScalar: [1.5e2, 1.0, 1.5e7, 0.5],
        },
        translucencyByDistance: {
          nearFarScalar: [1.5e2, 1.0, 1.5e7, 0.0],
        },
        pixelOffsetScaleByDistance: {
          nearFarScalar: [1.5e2, 0.0, 1.5e7, 0.0],
        },
        sizeInMeters: false,
        heightReference: 'NONE',
        disableDepthTestDistance: 0.0,
      },
      label: {
        text: 'Custom Marker',
        font: '16pt bold sans-serif',
        fillColor: {
          rgba: [255, 255, 0, 255],
        },
        outlineColor: {
          rgba: [0, 0, 0, 255],
        },
        outlineWidth: 3,
        style: 'FILL_AND_OUTLINE',
        verticalOrigin: 'BOTTOM',
        horizontalOrigin: 'LEFT',
        pixelOffset: {
          cartesian2: [10, -40],
        },
        showBackground: true,
        backgroundColor: {
          rgba: [0, 0, 0, 128],
        },
        backgroundPadding: {
          cartesian2: [8, 4],
        },
        scale: 1.0,
        scaleByDistance: {
          nearFarScalar: [1.5e2, 1.0, 1.5e7, 0.5],
        },
        translucencyByDistance: {
          nearFarScalar: [1.5e2, 1.0, 1.5e7, 0.0],
        },
        pixelOffsetScaleByDistance: {
          nearFarScalar: [1.5e2, 0.0, 1.5e7, 0.0],
        },
        eyeOffset: {
          cartesian: [0, 0, 0],
        },
        heightReference: 'NONE',
        disableDepthTestDistance: 0.0,
      },
      position: {
        cartographicDegrees: [-75.59777, 40.03883, 0],
      },
    },
  ],
  show: true,
  options: {
    configureClock: false,
  } as CZMLOptions,
};

// Example 4: Time-varying billboard (appears/disappears based on time)
const timeVaryingBillboardCZML: DataSourceConfig = {
  type: 'czml',
  id: 'time-varying-billboard',
  name: 'Time-Varying Billboard',
  data: [
    {
      id: 'document',
      name: 'Time-Varying Billboard',
      version: '1.0',
      clock: {
        interval: '2024-01-01T00:00:00Z/2024-01-01T12:00:00Z',
        currentTime: '2024-01-01T00:00:00Z',
        multiplier: 1.0,
      },
    },
    {
      id: 'temporal-marker',
      name: 'Temporal Marker',
      availability: '2024-01-01T00:00:00Z/2024-01-01T12:00:00Z',
      billboard: {
        image: 'https://example.com/images/marker.png',
        scale: 1.0,
      },
      label: {
        text: 'Temporal Marker',
        font: '12pt sans-serif',
        fillColor: {
          rgba: [255, 255, 255, 255],
        },
      },
      position: {
        cartographicDegrees: [-75.59777, 40.03883, 0],
      },
    },
  ],
  show: true,
  options: {
    configureClock: true,
    startClock: true,
    loop: true,
  } as CZMLOptions,
};

// Usage example
async function exampleUsage() {
  const plugin = new GisPlugin();
  const container = document.getElementById('map-container')!;

  // Initialize plugin
  await plugin.initialize();

  // Render with CZML containing billboard and label
  await plugin.render(container, null, {
    accessToken: 'your-cesium-ion-access-token',
    options: {
      dataSources: [basicBillboardLabelCZML],
    },
  });
}

// Example: Load multiple billboards
async function multipleBillboardsExample() {
  const plugin = new GisPlugin();
  const container = document.getElementById('map-container')!;

  await plugin.initialize();

  await plugin.render(container, null, {
    accessToken: 'your-cesium-ion-access-token',
    options: {
      dataSources: [multipleBillboardsCZML],
    },
  });
}

// Example: Custom styled billboard
async function customStyledExample() {
  const plugin = new GisPlugin();
  const container = document.getElementById('map-container')!;

  await plugin.initialize();

  await plugin.render(container, null, {
    accessToken: 'your-cesium-ion-access-token',
    options: {
      dataSources: [customStyledBillboardCZML],
    },
  });
}

export {
  basicBillboardLabelCZML,
  multipleBillboardsCZML,
  customStyledBillboardCZML,
  timeVaryingBillboardCZML,
  exampleUsage,
  multipleBillboardsExample,
  customStyledExample,
};

