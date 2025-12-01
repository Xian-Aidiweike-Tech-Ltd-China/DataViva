# Visualization GIS Plugin

Hybrid Cesium/Three.js visualization plugin that renders interactive GIS scenes inside DataViva dashboards while respecting the three-layer plugin architecture.

## Features
- Cesium map bootstrap with optional Three.js hybrid renderer
- Config-driven camera, entity, and terrain presets validated via JSON schema
- Event bridge for `map-ready`, `map-click`, and `entity-selected` notifications
- Data binding hook that forwards upstream data events to the map

## Directory Layout
```
src/plugins/visualization/gis-plugin/
├── manifest.json
├── package.json
├── plugin-list.ts
├── README.md / README_CN.md
├── src/
│   ├── components/CesiumMap.vue
│   ├── metadata.ts
│   ├── schemas/GISPluginSchema.ts
│   ├── utils/
│   └── index.ts
└── __tests__/gis-plugin.spec.ts
```

## Usage
1. Add the plugin to a dashboard JSON entry with `id: "visualization-gis"`.
2. Configure `options.camera`, `options.entities`, and optional `dataBinding`.
3. Provide a Cesium Ion access token through `options.accessToken`.

## Development
- **Build:** `yarn workspace visualization-gis-plugin build`
- **Tests:** `yarn workspace visualization-gis-plugin test`
- **Lint:** Rely on root lint config to keep TypeScript strict.

## Architecture Compliance
- Extends `BasePresentationPlugin` and registers through `plugin-list.ts`.
- Ships manifest/package/readme files for third-party readiness.
- No core layer changes are required to add or customize the plugin.

