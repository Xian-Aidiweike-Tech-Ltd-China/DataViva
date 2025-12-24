/**
 * GIS Plugin Theme Contribution
 * 
 * This file defines theme contributions for the GIS plugin.
 * This function is called with the current theme ID and returns appropriate styles.
 * Dashboard authors can override these in their dashboard JSON if needed.
 * 
 * Advantages:
 * - Type-safe (TypeScript)
 * - Can provide different styles for different themes
 * - Works in both dev and production builds
 * - Simple and straightforward
 */

import type { ThemeConfig } from '@/types/dashboard';

export default function getGisThemeContribution(themeId: string): Partial<ThemeConfig> {
  if (themeId === 'factory-dark') {
    return {
      commonStyles: {
        gis: {
          // Default initial view configuration
          initialView: {
            longitude: 108.94234, // Xi'an Bell Tower
            latitude: 34.26101,
            height: 1500,
            coordinateSystem: 'WGS84',
            heading: 45,
            pitch: -30,
            range: 1000
          },
          
          // Default coordinate system
          coordinateSystem: 'WGS84',
          
          // Default terrain configuration
          terrain: {
            provider: 'ellipsoid'
          },
          
          // Default imagery configuration
          imagery: {
            provider: 'openstreetmap'
          },
          
          // Default controls/widgets configuration
          controls: {
            geocoder: false,
            homeButton: true,
            sceneModePicker: true,
            baseLayerPicker: true,
            navigationHelpButton: false,
            animation: false,
            timeline: false,
            fullscreenButton: false,
            vrButton: false,
            infoBox: true,
            selectionIndicator: true
          },
          
          widgets: {
            geocoder: false,
            homeButton: true,
            sceneModePicker: true,
            baseLayerPicker: true,
            navigationHelpButton: false,
            animation: false,
            timeline: false,
            fullscreenButton: false,
            vrButton: false,
            infoBox: true,
            selectionIndicator: true
          },
          
          // Default lighting configuration
          lighting: {
            enabled: true,
            directionalLight: {
              enabled: true,
              direction: { x: 1, y: 1, z: 1 },
              color: { r: 1, g: 1, b: 1 },
              intensity: 1.0
            },
            ambientLight: {
              enabled: true,
              color: { r: 0.5, g: 0.5, b: 0.5 },
              intensity: 0.5
            },
            imageBasedLighting: {
              enabled: false,
              intensity: 1.0
            }
          },
          
          // Default fog configuration
          fog: {
            enabled: false,
            density: 0.0002,
            screenSpaceErrorFactor: 2.0
          },
          
          // Default atmosphere configuration
          atmosphere: {
            enabled: true,
            showGroundAtmosphere: true,
            brightnessShift: 0.0,
            hueShift: 0.0,
            saturationShift: 0.0
          },
          
          // Default shadows configuration
          shadows: {
            enabled: false,
            softShadows: false,
            normalOffset: true,
            size: 2048,
            darkness: 0.3
          },
          
          // Default model loader configuration
          modelLoader: {
            useHybrid: true,
            preferCesium: true,
            threejsOptions: {
              castShadow: false,
              receiveShadow: false
            }
          },
          
          // Default geometry renderer configuration
          geometryRenderer: {
            useHybrid: true,
            preferCesium: true,
            useThreeJSFor: ['circle', 'ellipse', 'bezier', 'spline', 'arc'],
            threejsOptions: {
              lineWidth: 2,
              antialias: true,
              depthTest: true
            }
          }
        }
      }
    };
  }

  return {
    commonStyles: {
      gis: {
        // Default initial view configuration
        initialView: {
          longitude: 108.94234, // Xi'an Bell Tower
          latitude: 34.26101,
          height: 1500,
          coordinateSystem: 'WGS84',
          heading: 45,
          pitch: -30,
          range: 1000
        },
        
        // Default coordinate system
        coordinateSystem: 'WGS84',
        
        // Default terrain configuration
        terrain: {
          provider: 'ellipsoid'
        },
        
        // Default imagery configuration
        imagery: {
          provider: 'openstreetmap'
        },
        
        // Default controls/widgets configuration
        controls: {
          geocoder: false,
          homeButton: true,
          sceneModePicker: true,
          baseLayerPicker: true,
          navigationHelpButton: false,
          animation: false,
          timeline: false,
          fullscreenButton: false,
          vrButton: false,
          infoBox: true,
          selectionIndicator: true
        },
        
        widgets: {
          geocoder: false,
          homeButton: true,
          sceneModePicker: true,
          baseLayerPicker: true,
          navigationHelpButton: false,
          animation: false,
          timeline: false,
          fullscreenButton: false,
          vrButton: false,
          infoBox: true,
          selectionIndicator: true
        },
        
        // Default lighting configuration
        lighting: {
          enabled: true,
          directionalLight: {
            enabled: true,
            direction: { x: 1, y: 1, z: 1 },
            color: { r: 1, g: 1, b: 1 },
            intensity: 1.0
          },
          ambientLight: {
            enabled: true,
            color: { r: 0.5, g: 0.5, b: 0.5 },
            intensity: 0.5
          },
          imageBasedLighting: {
            enabled: false,
            intensity: 1.0
          }
        },
        
        // Default fog configuration
        fog: {
          enabled: false,
          density: 0.0002,
          screenSpaceErrorFactor: 2.0
        },
        
        // Default atmosphere configuration
        atmosphere: {
          enabled: true,
          showGroundAtmosphere: true,
          brightnessShift: 0.0,
          hueShift: 0.0,
          saturationShift: 0.0
        },
        
        // Default shadows configuration
        shadows: {
          enabled: false,
          softShadows: false,
          normalOffset: true,
          size: 2048,
          darkness: 0.3
        },
        
        // Default model loader configuration
        modelLoader: {
          useHybrid: true,
          preferCesium: true,
          threejsOptions: {
            castShadow: false,
            receiveShadow: false
          }
        },
        
        // Default geometry renderer configuration
        geometryRenderer: {
          useHybrid: true,
          preferCesium: true,
          useThreeJSFor: ['circle', 'ellipse', 'bezier', 'spline', 'arc'],
          threejsOptions: {
            lineWidth: 2,
            antialias: true,
            depthTest: true
          }
        }
      }
    }
  };
}
