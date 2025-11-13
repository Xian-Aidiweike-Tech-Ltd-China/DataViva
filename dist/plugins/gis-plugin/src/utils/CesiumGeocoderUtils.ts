import * as Cesium from 'cesium';

/**
 * Custom Geocoder utility functions for Cesium
 * Supports custom geocoding services
 */

export interface GeocoderResult {
  displayName: string;
  destination: Cesium.Cartesian3 | Cesium.Rectangle;
  attributes?: Record<string, any>;
}

export interface GeocoderService {
  geocode: (query: string) => Promise<GeocoderResult[]>;
}

/**
 * Custom Geocoder utility class
 */
export class CesiumGeocoderUtils {
  /**
   * Create a custom geocoder from a service
   */
  static createCustomGeocoder(
    service: GeocoderService,
    options?: {
      placeholder?: string;
      scene?: Cesium.Scene;
    }
  ): any {
    // CustomGeocoder type doesn't exist in current Cesium version
    // Using any type and creating a geocoder service object
    return {
      scene: options?.scene,
      geocode: async (input: string): Promise<Cesium.GeocoderResult[]> => {
        try {
          const results = await service.geocode(input);
          return results.map((result) => ({
            displayName: result.displayName,
            destination: result.destination,
            attributes: result.attributes,
          }));
        } catch (error) {
          console.error('[CesiumGeocoderUtils] Geocoding error:', error);
          return [];
        }
      },
      placeholder: options?.placeholder || 'Search for a place',
    };
  }

  /**
   * Create a geocoder from URL endpoint
   */
  static createUrlGeocoder(
    url: string,
    options?: {
      placeholder?: string;
      scene?: Cesium.Scene;
      transformResponse?: (response: any) => GeocoderResult[];
    }
  ): any {
    const transformResponse = options?.transformResponse || this.defaultTransformResponse;

    // CustomGeocoder type doesn't exist in current Cesium version
    // Using any type and creating a geocoder service object
    return {
      scene: options?.scene,
      geocode: async (input: string): Promise<Cesium.GeocoderResult[]> => {
        try {
          const response = await fetch(`${url}?q=${encodeURIComponent(input)}`);
          const data = await response.json();
          const results = transformResponse(data);
          
          return results.map((result) => ({
            displayName: result.displayName,
            destination: result.destination,
            attributes: result.attributes,
          }));
        } catch (error) {
          console.error('[CesiumGeocoderUtils] Geocoding error:', error);
          return [];
        }
      },
      placeholder: options?.placeholder || 'Search for a place',
    };
  }

  /**
   * Default response transformer (assumes standard GeoJSON format)
   */
  private static defaultTransformResponse(data: any): GeocoderResult[] {
    const results: GeocoderResult[] = [];

    if (data.features && Array.isArray(data.features)) {
      data.features.forEach((feature: any) => {
        if (feature.geometry && feature.geometry.type === 'Point') {
          const coordinates = feature.geometry.coordinates;
          const destination = Cesium.Cartesian3.fromDegrees(
            coordinates[0],
            coordinates[1],
            coordinates[2] || 0
          );

          results.push({
            displayName: feature.properties?.name || feature.properties?.label || 'Unknown',
            destination,
            attributes: feature.properties,
          });
        }
      });
    }

    return results;
  }

  /**
   * Create a Nominatim (OpenStreetMap) geocoder
   */
  static createNominatimGeocoder(
    options?: {
      placeholder?: string;
      scene?: Cesium.Scene;
      url?: string;
    }
  ): Cesium.CustomGeocoder {
    const url = options?.url || 'https://nominatim.openstreetmap.org/search';

    return this.createUrlGeocoder(url, {
      placeholder: options?.placeholder || 'Search for a place',
      scene: options?.scene,
      transformResponse: (data: any) => {
        const results: GeocoderResult[] = [];

        if (Array.isArray(data)) {
          data.forEach((item: any) => {
            const destination = Cesium.Cartesian3.fromDegrees(
              parseFloat(item.lon),
              parseFloat(item.lat),
              0
            );

            results.push({
              displayName: item.display_name || item.name || 'Unknown',
              destination,
              attributes: item,
            });
          });
        }

        return results;
      },
    });
  }

  /**
   * Create a Mapbox geocoder
   */
  static createMapboxGeocoder(
    accessToken: string,
    options?: {
      placeholder?: string;
      scene?: Cesium.Scene;
    }
  ): any {
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places`;

    return this.createUrlGeocoder(url, {
      placeholder: options?.placeholder || 'Search for a place',
      scene: options?.scene,
      transformResponse: (data: any) => {
        const results: GeocoderResult[] = [];

        if (data.features && Array.isArray(data.features)) {
          data.features.forEach((feature: any) => {
            const coordinates = feature.geometry.coordinates;
            const destination = Cesium.Cartesian3.fromDegrees(
              coordinates[0],
              coordinates[1],
              coordinates[2] || 0
            );

            results.push({
              displayName: feature.place_name || feature.text || 'Unknown',
              destination,
              attributes: feature.properties,
            });
          });
        }

        return results;
      },
    });
  }

  /**
   * Create a Google Geocoding API geocoder
   */
  static createGoogleGeocoder(
    apiKey: string,
    options?: {
      placeholder?: string;
      scene?: Cesium.Scene;
    }
  ): any {
    const url = `https://maps.googleapis.com/maps/api/geocode/json`;

    return this.createUrlGeocoder(url, {
      placeholder: options?.placeholder || 'Search for a place',
      scene: options?.scene,
      transformResponse: (data: any) => {
        const results: GeocoderResult[] = [];

        if (data.results && Array.isArray(data.results)) {
          data.results.forEach((result: any) => {
            const location = result.geometry.location;
            const destination = Cesium.Cartesian3.fromDegrees(
              location.lng,
              location.lat,
              location.alt || 0
            );

            results.push({
              displayName: result.formatted_address || result.address_components[0]?.long_name || 'Unknown',
              destination,
              attributes: result,
            });
          });
        }

        return results;
      },
    });
  }

  /**
   * Create a Pelias geocoder (Mapzen)
   */
  static createPeliasGeocoder(
    url: string,
    apiKey?: string,
    options?: {
      placeholder?: string;
      scene?: Cesium.Scene;
    }
  ): any {
    const geocodeUrl = apiKey ? `${url}?api_key=${apiKey}` : url;

    return this.createUrlGeocoder(geocodeUrl, {
      placeholder: options?.placeholder || 'Search for a place',
      scene: options?.scene,
      transformResponse: (data: any) => {
        const results: GeocoderResult[] = [];

        if (data.features && Array.isArray(data.features)) {
          data.features.forEach((feature: any) => {
            const coordinates = feature.geometry.coordinates;
            const destination = Cesium.Cartesian3.fromDegrees(
              coordinates[0],
              coordinates[1],
              coordinates[2] || 0
            );

            results.push({
              displayName: feature.properties?.label || feature.properties?.name || 'Unknown',
              destination,
              attributes: feature.properties,
            });
          });
        }

        return results;
      },
    });
  }
}

