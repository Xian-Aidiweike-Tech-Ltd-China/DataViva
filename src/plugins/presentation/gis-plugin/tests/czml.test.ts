/**
 * Unit tests for CZML data source functionality
 */

import * as Cesium from 'cesium';
import { CesiumDataSourcesUtils, type DataSourceConfig, type CZMLOptions } from '../src/utils/CesiumDataSourcesUtils';

// Mock Cesium
jest.mock('cesium', () => ({
  CzmlDataSource: {
    load: jest.fn(),
  },
  JulianDate: {
    fromIso8601: jest.fn(),
    now: jest.fn(),
    addSeconds: jest.fn(),
    lessThan: jest.fn(),
    greaterThan: jest.fn(),
  },
  Clock: jest.fn(),
  ClockRange: {
    LOOP_STOP: 'LOOP_STOP',
    CLAMPED: 'CLAMPED',
  },
  ClockStep: {
    SYSTEM_CLOCK_MULTIPLIER: 'SYSTEM_CLOCK_MULTIPLIER',
  },
}));

describe('CesiumDataSourcesUtils - CZML', () => {
  let mockViewer: any;
  let mockDataSource: any;
  let mockClock: any;

  beforeEach(() => {
    jest.clearAllMocks();

    mockClock = {
      startTime: {} as Cesium.JulianDate,
      stopTime: {} as Cesium.JulianDate,
      currentTime: {} as Cesium.JulianDate,
      multiplier: 1.0,
      clockRange: Cesium.ClockRange.UNBOUNDED,
      clockStep: Cesium.ClockStep.SYSTEM_CLOCK_MULTIPLIER,
      shouldAnimate: false,
      clone: jest.fn().mockReturnValue(mockClock),
    };

    mockDataSource = {
      name: 'test-czml',
      show: true,
      clock: mockClock,
      entities: {
        values: [],
        removeAll: jest.fn(),
      },
      load: jest.fn(),
      process: jest.fn(),
    };

    mockViewer = {
      clock: mockClock,
    };

    (Cesium.CzmlDataSource.load as any).mockResolvedValue(mockDataSource);
  });

  describe('loadCZML', () => {
    it('should load CZML from URL', async () => {
      const config: DataSourceConfig = {
        type: 'czml',
        url: 'https://example.com/test.czml',
        name: 'Test CZML',
        show: true,
      };

      const result = await CesiumDataSourcesUtils.loadCZML(config);

      expect(Cesium.CzmlDataSource.load).toHaveBeenCalledWith(
        'https://example.com/test.czml',
        {}
      );
      expect(result).toBe(mockDataSource);
      expect(mockDataSource.name).toBe('Test CZML');
      expect(mockDataSource.show).toBe(true);
    });

    it('should load CZML from inline data (array)', async () => {
      const czmlData = [
        { id: 'document', version: '1.0' },
        { id: 'entity1', position: {} },
      ];

      const config: DataSourceConfig = {
        type: 'czml',
        data: czmlData,
        name: 'Inline CZML',
      };

      await CesiumDataSourcesUtils.loadCZML(config);

      expect(Cesium.CzmlDataSource.load).toHaveBeenCalledWith(czmlData, {});
    });

    it('should load CZML from inline data (single object)', async () => {
      const czmlData = { id: 'document', version: '1.0' };

      const config: DataSourceConfig = {
        type: 'czml',
        data: czmlData,
      };

      await CesiumDataSourcesUtils.loadCZML(config);

      expect(Cesium.CzmlDataSource.load).toHaveBeenCalledWith([czmlData], {});
    });

    it('should throw error if neither url nor data provided', async () => {
      const config: DataSourceConfig = {
        type: 'czml',
      };

      await expect(CesiumDataSourcesUtils.loadCZML(config)).rejects.toThrow(
        'CZML data source requires either url or data'
      );
    });

    it('should configure viewer clock when viewer is provided', async () => {
      const clonedClock = { 
        multiplier: 1, 
        clockRange: Cesium.ClockRange.UNBOUNDED,
        startTime: {} as Cesium.JulianDate,
        stopTime: {} as Cesium.JulianDate,
        currentTime: {} as Cesium.JulianDate,
        clockStep: Cesium.ClockStep.SYSTEM_CLOCK_MULTIPLIER,
        shouldAnimate: false,
        clone: jest.fn()
      };
      mockClock.clone.mockReturnValue(clonedClock);

      const config: DataSourceConfig = {
        type: 'czml',
        url: 'https://example.com/test.czml',
        options: {
          configureClock: true,
          startClock: true,
          clockMultiplier: 2.0,
          loop: true,
        } as CZMLOptions,
      };

      await CesiumDataSourcesUtils.loadCZML(config, mockViewer);

      expect(mockClock.clone).toHaveBeenCalled();
      expect(mockViewer.clock).toBeDefined();
      if (mockViewer.clock) {
        expect(mockViewer.clock.multiplier).toBe(2);
        expect(mockViewer.clock.clockRange).toBe(Cesium.ClockRange.LOOP_STOP);
      }
    });

    it('should not configure clock when configureClock is false', async () => {
      const config: DataSourceConfig = {
        type: 'czml',
        url: 'https://example.com/test.czml',
        options: {
          configureClock: false,
        } as CZMLOptions,
      };

      await CesiumDataSourcesUtils.loadCZML(config, mockViewer);

      expect(mockClock.clone).not.toHaveBeenCalled();
    });

    it('should handle custom clock range', async () => {
      const startDate = new Date('2024-01-01T00:00:00Z');
      const stopDate = new Date('2024-01-01T12:00:00Z');
      const currentDate = new Date('2024-01-01T06:00:00Z');

      const mockStart = {} as Cesium.JulianDate;
      const mockStop = {} as Cesium.JulianDate;
      const mockCurrent = {} as Cesium.JulianDate;

      (Cesium.JulianDate.fromIso8601 as any)
        .mockReturnValueOnce(mockStart)
        .mockReturnValueOnce(mockStop)
        .mockReturnValueOnce(mockCurrent);

      (Cesium.Clock as any).mockImplementation((options: any) => {
        expect(options.startTime).toBe(mockStart);
        expect(options.stopTime).toBe(mockStop);
        expect(options.currentTime).toBe(mockCurrent);
        expect(options.multiplier).toBe(1.5);
        expect(options.shouldAnimate).toBe(true);
        return mockClock;
      });

      const config: DataSourceConfig = {
        type: 'czml',
        url: 'https://example.com/test.czml',
        options: {
          configureClock: true,
          startClock: true,
          clockMultiplier: 1.5,
          clockRange: {
            start: startDate.toISOString(),
            stop: stopDate.toISOString(),
            current: currentDate.toISOString(),
          },
        } as CZMLOptions,
      };

      // Remove clock from mockDataSource to test clockRange path
      delete mockDataSource.clock;

      await CesiumDataSourcesUtils.loadCZML(config, mockViewer);

      // The implementation updates viewer.clock properties, not creating a new Clock
      // Verify that clock properties were set correctly
      expect(mockViewer.clock.startTime).toBe(mockStart);
      expect(mockViewer.clock.stopTime).toBe(mockStop);
      expect(mockViewer.clock.currentTime).toBe(mockCurrent);
      expect(mockViewer.clock.multiplier).toBe(1.5);
      expect(mockViewer.clock.shouldAnimate).toBe(true);
    });

    it('should infer clock from entity availability', async () => {
      const mockStart = {} as Cesium.JulianDate;
      const mockStop = {} as Cesium.JulianDate;

      const mockEntity1 = {
        availability: {
          start: mockStart,
          stop: mockStop,
        },
      };

      const mockEntity2 = {
        availability: {
          start: mockStart,
          stop: mockStop,
        },
      };

      (mockDataSource.entities as any).values = [mockEntity1, mockEntity2];

      (Cesium.JulianDate.lessThan as any).mockReturnValue(false);
      (Cesium.JulianDate.greaterThan as any).mockReturnValue(false);

      (Cesium.Clock as any).mockImplementation((options: any) => {
        expect(options.startTime).toBe(mockStart);
        expect(options.stopTime).toBe(mockStop);
        expect(options.clockRange).toBe(Cesium.ClockRange.CLAMPED);
        expect(options.clockStep).toBe(Cesium.ClockStep.SYSTEM_CLOCK_MULTIPLIER);
        return mockClock;
      });

      const config: DataSourceConfig = {
        type: 'czml',
        url: 'https://example.com/test.czml',
        options: {
          configureClock: true,
          loop: false,
        } as CZMLOptions,
      };

      delete mockDataSource.clock;

      await CesiumDataSourcesUtils.loadCZML(config, mockViewer);

      // The implementation updates viewer.clock properties, not creating a new Clock
      // Verify that clock properties were set correctly from entity availability
      expect(mockViewer.clock.startTime).toBe(mockStart);
      expect(mockViewer.clock.stopTime).toBe(mockStop);
      expect(mockViewer.clock.currentTime).toBe(mockStart);
    });
  });

  describe('updateCZML', () => {
    it('should update CZML data source with array data', async () => {
      const newData = [
        { id: 'entity1', position: {} },
        { id: 'entity2', position: {} },
      ];

      (mockDataSource.process as any).mockResolvedValue(undefined);

      await CesiumDataSourcesUtils.updateCZML(
        mockDataSource as Cesium.CzmlDataSource,
        newData
      );

      expect(mockDataSource.process).toHaveBeenCalledWith(newData);
    });

    it('should update CZML data source with single object data', async () => {
      const newData = { id: 'entity1', position: {} };

      (mockDataSource.process as any).mockResolvedValue(undefined);

      await CesiumDataSourcesUtils.updateCZML(
        mockDataSource as Cesium.CzmlDataSource,
        newData
      );

      expect(mockDataSource.process).toHaveBeenCalledWith([newData]);
    });

    it('should throw error on update failure', async () => {
      const error = new Error('Update failed');
      (mockDataSource.process as any).mockRejectedValue(error);

      await expect(
        CesiumDataSourcesUtils.updateCZML(
          mockDataSource as Cesium.CzmlDataSource,
          []
        )
      ).rejects.toThrow('Failed to update CZML data source: Update failed');
    });
  });

  describe('reloadCZML', () => {
    it('should reload CZML from URL', async () => {
      const url = 'https://example.com/test.czml';

      (mockDataSource.load as any).mockResolvedValue(mockDataSource);

      const result = await CesiumDataSourcesUtils.reloadCZML(
        mockDataSource as Cesium.CzmlDataSource,
        url
      );

      expect(mockDataSource.entities?.removeAll).toHaveBeenCalled();
      expect(mockDataSource.load).toHaveBeenCalledWith(url);
      expect(result).toBe(mockDataSource);
    });

    it('should throw error on reload failure', async () => {
      const error = new Error('Reload failed');
      (mockDataSource.load as any).mockRejectedValue(error);

      await expect(
        CesiumDataSourcesUtils.reloadCZML(
          mockDataSource as Cesium.CzmlDataSource,
          'https://example.com/test.czml'
        )
      ).rejects.toThrow('Failed to reload CZML data source: Reload failed');
    });
  });

  describe('getCZMLClockInfo', () => {
    it('should return clock information when clock exists', () => {
      const clockInfo = CesiumDataSourcesUtils.getCZMLClockInfo(
        mockDataSource as Cesium.CzmlDataSource
      );

      expect(clockInfo).toEqual({
        start: mockClock.startTime,
        stop: mockClock.stopTime,
        current: mockClock.currentTime,
        multiplier: mockClock.multiplier,
      });
    });

    it('should return null when clock does not exist', () => {
      delete mockDataSource.clock;

      const clockInfo = CesiumDataSourcesUtils.getCZMLClockInfo(
        mockDataSource as Cesium.CzmlDataSource
      );

      expect(clockInfo).toBeNull();
    });
  });

  describe('getCZMLTimeRange', () => {
    it('should return time range from entities', () => {
      const mockStart1 = {} as Cesium.JulianDate;
      const mockStop1 = {} as Cesium.JulianDate;
      const mockStart2 = {} as Cesium.JulianDate;
      const mockStop2 = {} as Cesium.JulianDate;

      const mockEntity1 = {
        availability: {
          start: mockStart1,
          stop: mockStop1,
        },
      };

      const mockEntity2 = {
        availability: {
          start: mockStart2,
          stop: mockStop2,
        },
      };

      (mockDataSource.entities as any).values = [mockEntity1, mockEntity2];

      (Cesium.JulianDate.lessThan as any).mockReturnValue(false);
      (Cesium.JulianDate.greaterThan as any).mockReturnValue(false);

      const timeRange = CesiumDataSourcesUtils.getCZMLTimeRange(
        mockDataSource as Cesium.CzmlDataSource
      );

      expect(timeRange).not.toBeNull();
      expect(timeRange?.start).toBe(mockStart1);
      expect(timeRange?.stop).toBe(mockStop1);
    });

    it('should return null when no entities have availability', () => {
      const mockEntity = {
        availability: null,
      };

      (mockDataSource.entities as any).values = [mockEntity];

      const timeRange = CesiumDataSourcesUtils.getCZMLTimeRange(
        mockDataSource as Cesium.CzmlDataSource
      );

      expect(timeRange).toBeNull();
    });

    it('should return null when entities array is empty', () => {
      (mockDataSource.entities as any).values = [];

      const timeRange = CesiumDataSourcesUtils.getCZMLTimeRange(
        mockDataSource as Cesium.CzmlDataSource
      );

      expect(timeRange).toBeNull();
    });
  });

  describe('loadDataSource with CZML', () => {
    it('should load CZML through loadDataSource method', async () => {
      const config: DataSourceConfig = {
        type: 'czml',
        url: 'https://example.com/test.czml',
      };

      const result = await CesiumDataSourcesUtils.loadDataSource(
        config,
        mockViewer
      );

      expect(Cesium.CzmlDataSource.load).toHaveBeenCalled();
      expect(result).toBe(mockDataSource);
    });
  });
});

