# ECharts Plugin Theme Definitions

This directory contains the ECharts plugin's contribution to each built-in theme.

## Structure

Each theme file defines the ECharts-specific styles for that theme:

```
themes/
├── factory-dark.json    # ECharts styles for factory-dark theme
├── factory-light.json   # ECharts styles for factory-light theme (if exists)
└── ...
```

## How It Works

1. **Plugin defines its theme part**: Each plugin defines its own part of the built-in theme in its `themes/` directory
2. **Global theme system collects**: The global theme system collects all plugin theme parts and merges them into `src/config/themes/{theme-name}/theme-common-styles.json`
3. **Runtime usage**: At runtime, the plugin reads from `theme.commonStyles.chart` or `theme.commonStyles.echarts`

## Theme File Format

Each theme file should contain the plugin's styles under the plugin type key (`chart` for ECharts):

```json
{
  "chart": {
    "grid": { ... },
    "axisLabel": { ... },
    "legend": { ... }
  }
}
```

## Adding a New Theme

1. Create a new file: `themes/{theme-name}.json`
2. Define the ECharts styles for that theme
3. The build process will automatically collect and merge it into the global theme








