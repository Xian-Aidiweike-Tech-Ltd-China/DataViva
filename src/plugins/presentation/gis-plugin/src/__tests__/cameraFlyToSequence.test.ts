import GisPlugin from '../index';

// NOTE: We unit-test the flyTo sequencing logic by mocking cameraManager.flyTo
// and spying on broadcastToPlugins.

describe('GisPlugin camera flyTo sequencing', () => {
  const destination = { longitude: 108.77, latitude: 34.46, height: 1000 };

  const createPlugin = () => {
    const plugin = new (GisPlugin as any)();

    // Minimal config needed for coordinate transformation branch
    (plugin as any).config = { coordinateSystem: 'WGS84' };

    return plugin as any;
  };

  it('should broadcast onComplete event only after flyTo complete when payload.data.onComplete is provided', () => {
    const plugin = createPlugin();

    const flyToMock = jest.fn();
    plugin.cameraManager = { flyTo: flyToMock };

    const broadcastSpy = jest
      .spyOn(plugin, 'broadcastToPlugins')
      .mockImplementation(() => undefined);

    plugin.handleCameraFlyTo({
      entity: { id: 'antenna-model-1' },
      data: {
        requestId: 'flyto-antenna-model-1-open-modal',
        destination,
        duration: 2.0,
        onComplete: {
          eventName: 'open-modal-ils-info',
          eventData: { from: 'jest' }
        }
      }
    });

    expect(flyToMock).toHaveBeenCalledTimes(1);

    const flyToOptions = flyToMock.mock.calls[0][0];
    expect(typeof flyToOptions.complete).toBe('function');

    // Before complete, no broadcasts should happen
    expect(broadcastSpy).not.toHaveBeenCalled();

    // Trigger completion
    flyToOptions.complete();

    // 1) Always emits flyTo complete
    expect(broadcastSpy).toHaveBeenCalledWith(
      'gis:camera:flyTo:complete',
      expect.objectContaining({
        requestId: 'flyto-antenna-model-1-open-modal',
        entity: { id: 'antenna-model-1' }
      }),
      { scope: 'dashboard' }
    );

    // 2) Emits onComplete event after completion
    expect(broadcastSpy).toHaveBeenCalledWith(
      'open-modal-ils-info',
      expect.objectContaining({
        from: 'jest',
        requestId: 'flyto-antenna-model-1-open-modal',
        entity: { id: 'antenna-model-1' }
      }),
      { scope: 'dashboard' }
    );

    expect(broadcastSpy).toHaveBeenCalledTimes(2);
  });

  it('should NOT broadcast onComplete event when payload has no onComplete', () => {
    const plugin = createPlugin();

    const flyToMock = jest.fn();
    plugin.cameraManager = { flyTo: flyToMock };

    const broadcastSpy = jest
      .spyOn(plugin, 'broadcastToPlugins')
      .mockImplementation(() => undefined);

    plugin.handleCameraFlyTo({
      destination,
      duration: 2.0
    });

    expect(flyToMock).toHaveBeenCalledTimes(1);

    const flyToOptions = flyToMock.mock.calls[0][0];
    expect(typeof flyToOptions.complete).toBe('function');

    flyToOptions.complete();

    // Only the completion event is emitted
    expect(broadcastSpy).toHaveBeenCalledWith(
      'gis:camera:flyTo:complete',
      expect.objectContaining({
        requestId: expect.any(String),
        entity: undefined
      }),
      { scope: 'dashboard' }
    );

    expect(broadcastSpy).toHaveBeenCalledTimes(1);
  });

  it('auto mode should use viewer.flyTo when target is provided and apply offset (rad, clamped)', async () => {
    const plugin = createPlugin();

    const HeadingPitchRangeMock = jest.fn(function (this: any, heading: number, pitch: number, range: number) {
      this.heading = heading;
      this.pitch = pitch;
      this.range = range;
    });

    const cesiumMock = {
      HeadingPitchRange: HeadingPitchRangeMock,
      Math: {
        clamp: (value: number, min: number, max: number) => Math.min(max, Math.max(min, value)),
        toRadians: (deg: number) => (deg * Math.PI) / 180
      }
    };

    const targetEntity = { id: 'cesium-air-model', name: 'cesium-air-model' };
    const flyToPromise = Promise.resolve(true);
    const viewerFlyToMock = jest.fn(() => flyToPromise);
    plugin.viewer = {
      entities: {
        getById: jest.fn((id: string) => (id === 'cesium-air-model' ? targetEntity : null))
      },
      flyTo: viewerFlyToMock
    };
    plugin.cesium = cesiumMock;

    const broadcastSpy = jest
      .spyOn(plugin, 'broadcastToPlugins')
      .mockImplementation(() => undefined);

    plugin.handleCameraFlyTo({
      data: {
        mode: 'auto',
        requestId: 'flyto-cesium-air-model-open-modal-b',
        target: { type: 'entityId', id: 'cesium-air-model' },
        offset: { heading: 2, pitch: 3, range: 1200 },
        duration: 2.0,
        onComplete: { eventName: 'open-modal-b', eventData: { ok: true } }
      }
    });

    expect(viewerFlyToMock).toHaveBeenCalledTimes(1);
    const viewerOptions = (viewerFlyToMock as any).mock.calls[0][1] as any;
    expect(viewerFlyToMock).toHaveBeenCalledWith(targetEntity, expect.any(Object));
    expect(viewerOptions).toBeDefined();
    expect(viewerOptions.duration).toBe(2.0);

    expect(HeadingPitchRangeMock).toHaveBeenCalledTimes(1);
    const [heading, pitch, range] = HeadingPitchRangeMock.mock.calls[0];
    expect(heading).toBe(2);
    expect(range).toBe(1200);
    expect(pitch).toBeCloseTo(Math.PI / 2 - 0.001, 8);

    // Also ensure viewer.flyTo received an offset object
    expect(viewerOptions.offset).toBeDefined();

    await flyToPromise;
    await Promise.resolve();

    expect(broadcastSpy).toHaveBeenCalledWith(
      'gis:camera:flyTo:complete',
      expect.objectContaining({
        requestId: 'flyto-cesium-air-model-open-modal-b'
      }),
      { scope: 'dashboard' }
    );

    expect(broadcastSpy).toHaveBeenCalledWith(
      'open-modal-b',
      expect.objectContaining({
        ok: true,
        requestId: 'flyto-cesium-air-model-open-modal-b'
      }),
      { scope: 'dashboard' }
    );
  });

  it('viewer offset should support unit=deg to convert degrees to radians', async () => {
    const plugin = createPlugin();

    const HeadingPitchRangeMock = jest.fn(function (this: any, heading: number, pitch: number, range: number) {
      this.heading = heading;
      this.pitch = pitch;
      this.range = range;
    });

    const toRadiansSpy = jest.fn((deg: number) => (deg * Math.PI) / 180);
    const cesiumMock = {
      HeadingPitchRange: HeadingPitchRangeMock,
      Math: {
        clamp: (value: number, min: number, max: number) => Math.min(max, Math.max(min, value)),
        toRadians: toRadiansSpy
      }
    };

    const targetEntity = { id: 'cesium-air-model', name: 'cesium-air-model' };
    const flyToPromise = Promise.resolve(true);
    const viewerFlyToMock = jest.fn(() => flyToPromise);
    plugin.viewer = {
      entities: {
        getById: jest.fn((id: string) => (id === 'cesium-air-model' ? targetEntity : null))
      },
      flyTo: viewerFlyToMock
    };
    plugin.cesium = cesiumMock;

    plugin.handleCameraFlyTo({
      data: {
        mode: 'viewer',
        requestId: 'flyto-cesium-air-model-open-modal-b',
        target: { type: 'entityId', id: 'cesium-air-model' },
        offset: { unit: 'deg', heading: 0, pitch: -45, range: 1200 },
        duration: 2.0
      }
    });

    expect(viewerFlyToMock).toHaveBeenCalledTimes(1);
    expect(toRadiansSpy).toHaveBeenCalled();
    expect(HeadingPitchRangeMock).toHaveBeenCalledTimes(1);
    const [, pitch] = HeadingPitchRangeMock.mock.calls[0];
    expect(pitch).toBeCloseTo(-Math.PI / 4, 8);

    await flyToPromise;
  });
});
