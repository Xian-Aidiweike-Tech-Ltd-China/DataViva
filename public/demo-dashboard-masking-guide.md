# Masking Configuration Guide for demo-dashboard.json

## Understanding the Masking Configuration

The `masking` section in the GIS plugin configuration allows you to show only a specific area on the map by hiding everything outside (or inside) a polygon boundary.

## Configuration Structure

```json
{
  "masking": {
    "enabled": true,                    // Enable/disable masking
    "polygon": [                        // Array of coordinate points forming the boundary
      {
        "longitude": 108.932633,        // X coordinate (degrees, -180 to 180)
        "latitude": 34.251083,          // Y coordinate (degrees, -90 to 90)
        "height": 0,                    // Optional: height in meters
        "coordinateSystem": "WGS84"     // Coordinate system: WGS84, GCJ02, or BD09
      },
      // ... more points (minimum 3 required)
    ],
    "inverse": true,                    // true = show inside polygon, false = show outside
    "edgeColor": "#ffffff",             // Border color (CSS color format)
    "edgeWidth": 1.0                    // Border width in pixels
  }
}
```

## Current Configuration in demo-dashboard.json

The current masking configuration creates a rectangular area covering the factory region:

- **Polygon Points** (in order):
  1. **Bottom-left corner**: 108.932633°E, 34.251083°N
  2. **Bottom-right corner**: 108.952633°E, 34.251083°N
  3. **Top-right corner**: 108.952633°E, 34.271083°N
  4. **Top-left corner**: 108.932633°E, 34.271083°N

- **Settings**:
  - `enabled: true` - Masking is active
  - `inverse: true` - Shows only the area INSIDE the polygon (hides everything outside)
  - `edgeColor: "#ffffff"` - White border line
  - `edgeWidth: 1.0` - 1 pixel border width

## How It Works

1. **Polygon Definition**: The coordinates form a closed polygon boundary
2. **Masking Behavior**: 
   - When `inverse: true` → Map shows ONLY the area inside the polygon
   - When `inverse: false` → Map shows ONLY the area outside the polygon
3. **Visual Boundary**: The edge line helps visualize where the mask is applied

## Tips

- **Minimum 3 points** required to form a polygon
- **Coordinate order matters** - points are connected in the order provided
- **For rectangles**: Use 4 points in order (e.g., bottom-left → bottom-right → top-right → top-left)
- **Coordinate systems**: All points are automatically converted to WGS84 if needed
- **Edge visibility**: Set `edgeWidth: 0` to hide the boundary line completely

## Example Use Cases

1. **Focus on Factory Area** (current config):
   - Define polygon around factory
   - Set `inverse: true` to show only factory area
   
2. **Exclude Specific Region**:
   - Define polygon around area to hide
   - Set `inverse: false` to show everything except that area

3. **Custom View Boundary**:
   - Create any polygon shape
   - Use multiple points for complex boundaries

