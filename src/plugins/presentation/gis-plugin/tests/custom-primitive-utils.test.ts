import { CesiumPrimitiveUtils } from '../src/utils/CesiumPrimitiveUtils';

jest.mock('cesium', () => {
  const Primitive = jest.fn().mockImplementation((options) => ({ ...options }));
  const GeometryInstance = jest.fn().mockImplementation((options) => options);
  const GeometryAttribute = jest.fn().mockImplementation((options) => options);
  const PerInstanceColorAppearance = jest.fn().mockImplementation(() => ({ type: 'appearance' }));
  const Appearance = jest.fn().mockImplementation(() => ({}));
  const MaterialAppearance = jest.fn().mockImplementation(() => ({}));
  const Material = {
    fromType: jest.fn(() => ({})),
  };

  return {
    Primitive,
    GeometryInstance,
    GeometryAttribute,
    PerInstanceColorAppearance,
    Appearance,
    MaterialAppearance,
    Material,
    ComponentDatatype: { FLOAT: 'float' },
    PrimitiveType: { TRIANGLES: 0 },
    Matrix4: {},
  };
});

const CesiumMock = jest.requireMock('cesium');

describe('CesiumPrimitiveUtils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates custom primitives synchronously to avoid worker cloning', () => {
    const geometry: any = { id: 'geometry' };

    CesiumPrimitiveUtils.createCustomPrimitive({
      geometry,
      id: 'primitive-1',
    });

    expect(CesiumMock.Primitive).toHaveBeenCalledWith(
      expect.objectContaining({
        asynchronous: false,
        releaseGeometryInstances: false,
      })
    );
  });
});
