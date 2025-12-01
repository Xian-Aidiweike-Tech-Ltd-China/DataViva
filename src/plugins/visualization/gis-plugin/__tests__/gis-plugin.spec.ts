import VisualizationGisPlugin from '../src';
import { PLUGIN_METADATA } from '../src/metadata';

describe('VisualizationGisPlugin', () => {
  it('exposes the correct metadata', () => {
    const plugin = new VisualizationGisPlugin();
    expect(plugin.metadata).toEqual(PLUGIN_METADATA);
  });

  it('merges config overrides during initialize', async () => {
    const plugin = new VisualizationGisPlugin();
    await plugin.initialize({
      options: {
        camera: {
          position: { lng: 12.5, lat: 45.3, height: 2500 }
        }
      }
    });

    const config = plugin.getConfig();
    expect(config.options.camera.position).toMatchObject({
      lng: 12.5,
      lat: 45.3,
      height: 2500
    });
  });
});

