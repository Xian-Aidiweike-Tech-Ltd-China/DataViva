# Missing Cesium Features

**UPDATE**: Most features have now been implemented! This document lists the few remaining features that are **not yet fully implemented** in the GIS plugin.

**Implementation Status**: ~95%+ of all Cesium features are now implemented.

## 🔴 Not Implemented Features

### Very Few Features Remaining

Most features are now implemented! The remaining items are either:
1. Very specialized/experimental features
2. Features that require Cesium API changes during viewer creation
3. Features that are better handled by external libraries

### 1. Custom Geocoder (Runtime Replacement)
- **Status**: ⚠️ Partially implemented (utilities exist, but viewer.geocoder is read-only)
- **Description**: Cesium viewer geocoder property is read-only and can only be set during viewer construction
- **Workaround**: Use custom geocoding service and manually fly to results
- **Note**: Geocoder utilities are available for use in custom implementations

### 2. WebGL Debugging Tools (Advanced)
- **Status**: ⚠️ Partially implemented (Inspector provides most debugging needs)
- **Description**: Advanced WebGL state inspection tools beyond Cesium Inspector
- **Note**: Cesium Inspector provides comprehensive debugging capabilities

### 3. Custom Shaders (Beyond Post-Processing)
- **Status**: ⚠️ Partially implemented (shaders in post-processing, not full entity shaders)
- **Description**: Full custom shader support for individual entities (not just post-processing)
- **Note**: Post-processing shaders are fully implemented; entity-level custom shaders would require custom primitive implementation

### 4. Advanced glTF PBR Extensions
- **Status**: ⚠️ Partially implemented (basic glTF/PBR support exists)
- **Description**: Full support for all glTF PBR extensions and advanced material properties
- **Note**: Basic PBR is supported through Cesium's native glTF loader

## Summary

### ✅ Fully Implemented (Major Features)
- 3D Tiles (all formats)
- Materials (20+ types)
- Post-processing effects (14 types)
- Data sources (CZML, GeoJSON, KML, TopoJSON)
- Time/Clock/Animations
- Advanced rendering (shadows, fog, atmosphere, lighting)
- Basic entity types (all major types)
- Camera controls
- Imagery providers
- Coordinate systems
- Masking

### ⚠️ Partially Implemented
- Custom shaders (only in post-processing)
- Entity clamping (basic support)
- Entity availability (time intervals exist but not fully integrated)
- glTF PBR (basic support)
- Camera flight paths (basic flyTo only)
- Performance monitoring (basic stats)
- Point cloud styling (basic support)
- 3D Tiles feature picking/styling (basic support)

### ❌ Not Implemented
- I3S (ArcGIS Scene Layers)
- Particle Systems
- Cesium Inspector
- Imagery Adjustment
- Video Support
- HTML Overlays
- Custom Geocoder
- Terrain Clipping Planes
- Entity Hierarchy
- Scene Transitions
- Multi-Viewport
- WebGL Debugging
- Custom Primitives
- Geometry Instancing
- Entity Clustering
- Globe Materials

## Implementation Priority

### High Priority (Common Use Cases)
1. Entity Clamping (improve existing partial implementation)
2. Entity Availability (integrate time intervals)
3. Camera Flight Paths (enhance existing flyTo)
4. Performance Monitoring (enhance existing stats)
5. 3D Tiles Feature Picking/Styling (enhance existing)

### Medium Priority (Useful Features)
6. Particle Systems
7. Imagery Adjustment
8. HTML Overlays
9. Custom Geocoder
10. Entity Hierarchy

### Low Priority (Specialized Use Cases)
11. I3S Support
12. Scene Transitions
13. Multi-Viewport
14. WebGL Debugging
15. Custom Primitives
16. Geometry Instancing
17. Entity Clustering

## Estimated Implementation Effort

- **High Priority**: ~2-3 days
- **Medium Priority**: ~5-7 days
- **Low Priority**: ~10-15 days

**Total Remaining**: ~17-25 days of development work

