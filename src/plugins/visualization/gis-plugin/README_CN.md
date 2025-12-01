# 可视化 GIS 插件

基于 Cesium（可选混合 Three.js）的可视化插件，在遵循 DataViva 三层架构的同时，为仪表盘提供交互式 GIS 场景。

## 功能特性
- 通过配置启动 Cesium 地图并支持混合渲染器
- JSON Schema 驱动的相机、实体、地形参数校验
- 提供 `map-ready`、`map-click`、`entity-selected` 事件桥接
- 支持数据绑定，将上游数据源推送到地图

## 目录结构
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

## 使用步骤
1. 在仪表盘 JSON 中添加 `id: "visualization-gis"` 的插件实例。
2. 配置 `options.camera`、`options.entities` 以及可选的 `dataBinding`。
3. 通过 `options.accessToken` 提供 Cesium Ion Token。

## 开发命令
- **构建：** `yarn workspace visualization-gis-plugin build`
- **测试：** `yarn workspace visualization-gis-plugin test`
- **Lint：** 复用根目录 TypeScript 规则。

## 架构合规
- 继承 `BasePresentationPlugin` 并通过 `plugin-list.ts` 自动注册。
- 自带 manifest/package/README，方便第三方开发者复用。
- 无需修改核心层即可扩展或自定义该插件。

