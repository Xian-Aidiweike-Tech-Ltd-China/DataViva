// Mock Three.js loaders before importing GisPlugin
jest.mock('three/examples/jsm/loaders/GLTFLoader.js', () => ({
  GLTFLoader: jest.fn().mockImplementation(() => ({
    load: jest.fn(),
    parse: jest.fn(),
    setDRACOLoader: jest.fn(),
    setKTX2Loader: jest.fn(),
    setMeshoptDecoder: jest.fn(),
  })),
}));
jest.mock('three/examples/jsm/loaders/OBJLoader.js', () => ({
  OBJLoader: jest.fn().mockImplementation(() => ({
    load: jest.fn(),
    parse: jest.fn(),
  })),
}));
jest.mock('three/examples/jsm/loaders/MTLLoader.js', () => ({
  MTLLoader: jest.fn().mockImplementation(() => ({
    load: jest.fn(),
    parse: jest.fn(),
  })),
}));
jest.mock('three/examples/jsm/loaders/STLLoader.js', () => ({
  STLLoader: jest.fn().mockImplementation(() => ({
    load: jest.fn(),
    parse: jest.fn(),
  })),
}));
jest.mock('three/examples/jsm/loaders/DRACOLoader.js', () => ({
  DRACOLoader: jest.fn().mockImplementation(() => ({
    load: jest.fn(),
    parse: jest.fn(),
    setDecoderPath: jest.fn(),
    setDecoderConfig: jest.fn(),
    dispose: jest.fn(),
  })),
}));

// Mock Cesium (minimal)
jest.mock('cesium', () => ({
  Ion: { defaultAccessToken: '' },
  Viewer: jest.fn(),
  EllipsoidTerrainProvider: jest.fn(),
  Cartesian3: { fromDegrees: jest.fn() },
  Entity: jest.fn(),
}));

import GisPlugin from '../src/index';

describe('dataSourceEntities mapping -> billboard entities', () => {
  test('should map HTTP unified data into billboard entity configs', () => {
    const plugin = new GisPlugin();

    const config = {
      defaultEntityType: 'point',
      dataSourceEntities: {
        entityType: 'billboard',
        idField: 'deviceId',
        nameField: 'deviceName',
        longitudeField: 'lng',
        latitudeField: 'lat',
        heightField: 'alt',
        descriptionField: 'desc',
        billboard: {
          imageField: 'icon',
          scale: 1.25,
          verticalOrigin: 'BOTTOM',
          horizontalOrigin: 'CENTER',
          pixelOffset: { x: 0, y: 0 },
        },
        label: {
          textField: 'labelText',
          font: '14px sans-serif',
          fillColor: '#FFFFFF',
          outlineColor: '#000000',
          outlineWidth: 2,
          pixelOffset: { x: 0, y: -20 },
          verticalOrigin: 'BOTTOM',
          horizontalOrigin: 'CENTER',
        },
      },
    };

    const unifiedData = {
      data: [
        {
          value: {
            deviceId: 'dev-1',
            deviceName: 'Device 1',
            lng: 108.771,
            lat: 34.261,
            alt: 12,
            icon: '/icons/ok.png',
            labelText: 'Label A',
            desc: 'hello',
          },
        },
      ],
    };

    const entities = (plugin as any).transformUnifiedDataToEntities(unifiedData, config);

    expect(Array.isArray(entities)).toBe(true);
    expect(entities).toHaveLength(1);

    const e = entities[0];
    expect(e.id).toBe('dev-1');
    expect(e.type).toBe('billboard');
    expect(e.position).toEqual({ longitude: 108.771, latitude: 34.261, height: 12 });

    expect(e.billboard).toBeDefined();
    expect(e.billboard.image).toBe('/icons/ok.png');
    expect(e.billboard.scale).toBe(1.25);

    expect(e.label).toBeDefined();
    expect(e.label.text).toBe('Label A');
    expect((e.label as any).textField).toBeUndefined();

    expect(e.description).toBe('hello');

    // name should be populated onto properties
    expect(e.properties.name).toBe('Device 1');
  });

  test('should not overwrite mapped label with default label generation', () => {
    const plugin = new GisPlugin();

    const config = {
      defaultLabelStyle: {
        text: 'DEFAULT',
      },
      dataSourceEntities: {
        entityType: 'billboard',
        idField: 'id',
        nameField: 'name',
        longitudeField: 'longitude',
        latitudeField: 'latitude',
        billboard: {
          image: '/fixed.png',
        },
        label: {
          textField: 'label',
        },
      },
    };

    const unifiedData = {
      data: [
        {
          value: {
            id: 'x',
            name: 'N',
            label: 'MAPPED',
            longitude: 1,
            latitude: 2,
          },
        },
      ],
    };

    const entities = (plugin as any).transformUnifiedDataToEntities(unifiedData, config);
    expect(entities).toHaveLength(1);
    expect(entities[0].label.text).toBe('MAPPED');
  });
});
