# Static Data Plugin

A data source plugin for providing static data to visualization components. Useful for mock data, configuration data, or data that doesn't change frequently.

## Overview

The Static Data plugin allows you to embed data directly in the dashboard configuration. This is useful for:
- Mock data during development
- Configuration data
- Reference data that rarely changes
- Testing and demos

## Features

- ✅ **Simple Configuration**: Define data directly in JSON
- ✅ **Multiple Data Sets**: Support for multiple named data sets
- ✅ **Data Transformation**: Built-in support for data transformation
- ✅ **Unified Data Format**: Returns data in UnifiedDataSet format
- ✅ **Query Support**: Filter and query static data

## Installation

The plugin is included in the platform by default. No additional installation required.

## Configuration

### Basic Configuration

```json
{
  "id": "static-data-source",
  "type": "static-data",
  "config": {
    "data": [
      { "id": 1, "name": "Item 1", "value": 100 },
      { "id": 2, "name": "Item 2", "value": 200 },
      { "id": 3, "name": "Item 3", "value": 300 }
    ]
  }
}
```

### Multiple Data Sets

```json
{
  "id": "static-data-source",
  "type": "static-data",
  "config": {
    "data": {
      "users": [
        { "id": 1, "name": "Alice", "role": "admin" },
        { "id": 2, "name": "Bob", "role": "user" }
      ],
      "products": [
        { "id": 1, "name": "Product A", "price": 99.99 },
        { "id": 2, "name": "Product B", "price": 149.99 }
      ]
    }
  }
}
```

### Configuration Schema

| Property | Type | Required | Default | Description |
|----------|------|----------|---------|-------------|
| `data` | `any` | Yes | - | Static data (array or object) |

## Usage

### In Dashboard Configuration

```json
{
  "dataSources": {
    "static-data": {
      "type": "static-data",
      "config": {
        "data": [
          { "category": "A", "value": 10 },
          { "category": "B", "value": 20 },
          { "category": "C", "value": 30 }
        ]
      }
    }
  },
  "pages": [
    {
      "id": "dashboard",
      "components": [
        {
          "type": "echarts",
          "dataSource": "static-data",
          "config": {
            "options": {
              "xAxis": { "type": "category", "data": ["A", "B", "C"] },
              "yAxis": { "type": "value" },
              "series": [{ "type": "bar", "data": [10, 20, 30] }]
            }
          }
        }
      ]
    }
  ]
}
```

### Programmatic Usage

```typescript
import { StaticDataPlugin } from '@/plugins/data-source/static-data-plugin';

const plugin = new StaticDataPlugin();
await plugin.initialize(null, {
  data: [
    { id: 1, name: "Item 1", value: 100 },
    { id: 2, name: "Item 2", value: 200 }
  ]
});

// Fetch data
const response = await plugin.fetchData();
console.log(response.data);
```

### Querying Data

```typescript
// Query specific data set
const users = await plugin.fetchData({ dataset: 'users' });

// Filter data
const filtered = await plugin.fetchData({ 
  filter: { role: 'admin' } 
});
```

## Data Format

The plugin accepts data in various formats:

### Array Format

```json
{
  "data": [
    { "id": 1, "name": "Item 1" },
    { "id": 2, "name": "Item 2" }
  ]
}
```

### Object Format (Multiple Data Sets)

```json
{
  "data": {
    "dataset1": [ ... ],
    "dataset2": [ ... ]
  }
}
```

### Nested Data

```json
{
  "data": {
    "users": {
      "active": [ ... ],
      "inactive": [ ... ]
    }
  }
}
```

## Use Cases

### 1. Mock Data for Development

```json
{
  "data": [
    { "timestamp": "2024-01-01", "value": 100 },
    { "timestamp": "2024-01-02", "value": 150 },
    { "timestamp": "2024-01-03", "value": 120 }
  ]
}
```

### 2. Configuration Data

```json
{
  "data": {
    "settings": {
      "theme": "dark",
      "language": "en"
    },
    "menu": [
      { "id": 1, "label": "Home", "path": "/" },
      { "id": 2, "label": "About", "path": "/about" }
    ]
  }
}
```

### 3. Reference Data

```json
{
  "data": {
    "countries": [
      { "code": "US", "name": "United States" },
      { "code": "CN", "name": "China" }
    ],
    "currencies": [
      { "code": "USD", "symbol": "$" },
      { "code": "EUR", "symbol": "€" }
    ]
  }
}
```

## API Reference

### Methods

- `initialize(context?, config?)`: Initialize the plugin with static data
- `fetchData(query?)`: Fetch data (optionally filtered/queried)
- `setData(data)`: Update the static data
- `getData()`: Get the current static data
- `destroy()`: Clean up resources

## Best Practices

1. **Use for Small Data Sets**: Static data is loaded with the dashboard, so keep it small
2. **Organize with Multiple Data Sets**: Use object format for better organization
3. **Consider Data Size**: Large static data sets can slow down dashboard loading
4. **Use for Reference Data**: Ideal for data that doesn't change frequently
5. **Combine with Transformations**: Use data transformations to reshape data as needed

## Limitations

- **Data Size**: Large data sets can impact dashboard load time
- **No Real-Time Updates**: Data is static and doesn't update automatically
- **Memory Usage**: All data is kept in memory

## Examples

### Time Series Data

```json
{
  "data": [
    { "time": "00:00", "value": 10 },
    { "time": "01:00", "value": 15 },
    { "time": "02:00", "value": 12 }
  ]
}
```

### Hierarchical Data

```json
{
  "data": {
    "regions": {
      "north": [
        { "city": "City A", "population": 100000 },
        { "city": "City B", "population": 200000 }
      ],
      "south": [
        { "city": "City C", "population": 150000 }
      ]
    }
  }
}
```

## Troubleshooting

### Data Not Displaying

- Verify data format matches expected structure
- Check that data is properly nested in config
- Ensure data source is correctly referenced in components

### Large Data Sets

- Consider splitting into multiple data sources
- Use data transformations to filter/aggregate
- Consider using HTTP API plugin for large datasets

## License

MIT

## Author

DataViva Team

