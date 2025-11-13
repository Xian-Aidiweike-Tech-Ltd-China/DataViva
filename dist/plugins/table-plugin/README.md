# Table Plugin

A powerful data table visualization plugin with sorting, filtering, pagination, and full customization capabilities using Naive UI.

## Features

- ✅ **Data Sorting**: Single and multi-column sorting
- ✅ **Filtering**: Column-based filtering with multiple operators
- ✅ **Pagination**: Configurable pagination with size picker
- ✅ **Row Selection**: Single or multiple row selection
- ✅ **Export**: Export to CSV or JSON
- ✅ **Customizable Styling**: Full control over headers, rows, and cells
- ✅ **Data Binding**: Automatic column generation from data sources
- ✅ **Responsive**: Automatically adapts to container size

## Usage

### Basic Configuration

```json
{
  "id": "my-table",
  "pluginId": "table",
  "type": "table",
  "config": {
    "columns": [
      { "key": "name", "title": "Name", "sortable": true },
      { "key": "age", "title": "Age", "sortable": true },
      { "key": "address", "title": "Address" }
    ],
    "data": [
      { "name": "John", "age": 30, "address": "New York" },
      { "name": "Jane", "age": 25, "address": "London" }
    ]
  }
}
```

### Advanced Configuration with Pagination

```json
{
  "id": "advanced-table",
  "pluginId": "table",
  "config": {
    "columns": [
      { "key": "id", "title": "ID", "sortable": true, "width": 100 },
      { "key": "name", "title": "Name", "sortable": true },
      { "key": "status", "title": "Status", "sortable": true },
      { "key": "date", "title": "Date", "sortable": true }
    ],
    "pagination": {
      "enabled": true,
      "pageSize": 10,
      "pageSizes": [10, 25, 50, 100],
      "showSizePicker": true,
      "showTotal": true
    },
    "sorting": {
      "enabled": true,
      "multiple": false
    },
    "filtering": {
      "enabled": true,
      "multiple": true
    }
  }
}
```

## Data Binding

The table plugin supports automatic column generation from data sources:

### Data Source Configuration

```json
{
  "dataSources": {
    "equipment-data": {
      "type": "http",
      "endpoint": "https://api.example.com/equipment",
      "dataMapping": {
        "nameField": "equipment",
        "valueField": "status"
      }
    }
  }
}
```

### Table with Data Source

```json
{
  "id": "equipment-table",
  "pluginId": "table",
  "dataSource": "equipment-data",
  "config": {
    "pagination": {
      "enabled": true,
      "pageSize": 25
    }
  }
}
```

The table will automatically create columns based on the data source mapping.

## Sorting Configuration

### Single Column Sorting

```json
{
  "sorting": {
    "enabled": true,
    "multiple": false
  }
}
```

### Multiple Column Sorting

```json
{
  "sorting": {
    "enabled": true,
    "multiple": true
  }
}
```

## Filtering Configuration

```json
{
  "filtering": {
    "enabled": true,
    "multiple": true,
    "clearable": true
  }
}
```

## Selection Configuration

```json
{
  "selection": {
    "enabled": true,
    "multiple": true,
    "type": "checkbox"
  }
}
```

Options:
- `multiple: true`: Allow multiple row selection
- `type: "checkbox"`: Show checkboxes
- `type: "radio"`: Show radio buttons (single selection only)

## Styling

### Header Style

```json
{
  "headerStyle": {
    "backgroundColor": "#f5f5f5",
    "color": "#333",
    "fontSize": "14px",
    "fontWeight": "600",
    "padding": "12px"
  }
}
```

### Card Style

```json
{
  "cardStyle": {
    "backgroundColor": "#ffffff",
    "border": "1px solid #e0e0e0",
    "borderRadius": "8px",
    "padding": "16px",
    "boxShadow": "0 2px 4px rgba(0,0,0,0.1)"
  }
}
```

### Content Style

```json
{
  "contentStyle": {
    "backgroundColor": "transparent",
    "color": "#333",
    "fontSize": "14px",
    "padding": "8px"
  }
}
```

## Size Options

```json
{
  "styles": {
    "size": "small" | "medium" | "large"
  }
}
```

## Features

```json
{
  "styles": {
    "bordered": true,
    "striped": true,
    "hoverable": true
  }
}
```

## API

### Methods

- `initialize(config)`: Initialize the plugin with configuration
- `render(container, data, config)`: Render the table
- `update(data, config)`: Update table with new data/configuration
- `resize()`: Handle container resize
- `destroy()`: Clean up and destroy the plugin
- `setTheme(theme)`: Apply theme styling
- `sort(columnKey, order)`: Programmatically sort by column
- `filter(columnKey, value)`: Programmatically filter by column
- `setPage(page)`: Navigate to specific page
- `setPageSize(size)`: Change page size
- `exportToCSV()`: Export table data to CSV
- `exportToJSON()`: Export table data to JSON

## Examples

### Simple Data Table

```json
{
  "id": "simple-table",
  "pluginId": "table",
  "config": {
    "columns": [
      { "key": "id", "title": "ID" },
      { "key": "name", "title": "Name" },
      { "key": "value", "title": "Value" }
    ],
    "data": [
      { "id": 1, "name": "Item 1", "value": 100 },
      { "id": 2, "name": "Item 2", "value": 200 }
    ]
  }
}
```

### Equipment Status Table

```json
{
  "id": "equipment-table",
  "pluginId": "table",
  "config": {
    "columns": [
      { "key": "equipment", "title": "Equipment" },
      { "key": "status", "title": "Status" },
      { "key": "count", "title": "Count", "sortable": true }
    ],
    "pagination": {
      "enabled": true,
      "pageSize": 20
    },
    "filtering": {
      "enabled": true
    }
  }
}
```

## Plugin Registration

The plugin is automatically registered via `plugin-list.ts` and can be used immediately in any dashboard configuration.

