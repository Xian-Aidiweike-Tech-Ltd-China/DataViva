/**
 * TypeScript declarations for coordtransform package
 */
declare module 'coordtransform' {
  /**
   * Convert WGS84 coordinates to GCJ-02 (Mars coordinate system)
   * @param lng Longitude in WGS84
   * @param lat Latitude in WGS84
   * @returns [longitude, latitude] in GCJ-02
   */
  export function wgs84togcj02(lng: number, lat: number): [number, number];

  /**
   * Convert GCJ-02 coordinates to WGS84
   * @param lng Longitude in GCJ-02
   * @param lat Latitude in GCJ-02
   * @returns [longitude, latitude] in WGS84
   */
  export function gcj02towgs84(lng: number, lat: number): [number, number];

  /**
   * Convert GCJ-02 coordinates to BD-09 (Baidu coordinate system)
   * @param lng Longitude in GCJ-02
   * @param lat Latitude in GCJ-02
   * @returns [longitude, latitude] in BD-09
   */
  export function gcj02tobd09(lng: number, lat: number): [number, number];

  /**
   * Convert BD-09 coordinates to GCJ-02
   * @param lng Longitude in BD-09
   * @param lat Latitude in BD-09
   * @returns [longitude, latitude] in GCJ-02
   */
  export function bd09togcj02(lng: number, lat: number): [number, number];
}
