# HTTP API Plugin

A data source plugin for fetching data from HTTP/HTTPS REST APIs with support for polling, caching, and event-based updates.

## Overview

The HTTP API plugin provides a robust solution for connecting dashboards to REST APIs. It supports multiple endpoints, automatic polling, response caching, authentication, and real-time data updates through events.

## Features

- ✅ **Multiple Endpoints**: Configure multiple API endpoints in a single plugin instance
- ✅ **Automatic Polling**: Configurable polling intervals for real-time data updates
- ✅ **Response Caching**: TTL-based caching to reduce API calls
- ✅ **Event-Based Updates**: Emits `data:updated` events for reactive dashboards
- ✅ **Authentication**: Support for headers, bearer tokens, and custom authentication
- ✅ **Request Timeout**: Configurable timeout handling
- ✅ **Error Handling**: Comprehensive error handling with retry logic
- ✅ **Data Transformation**: Built-in support for data transformation

## Installation

The plugin is included in the platform by default. No additional installation required.

## Configuration

### Basic Configuration

```json
{
  "id": "api-data-source",
  "type": "http-api",
  "config": {
    "endpoints": {
      "default": "https://api.example.com/data"
    }
  }
}
```

### Advanced Configuration

```json
{
  "id": "api-data-source",
  "type": "http-api",
  "config": {
    "endpoints": {
      "default": "https://api.example.com/data",
      "users": "https://api.example.com/users",
      "metrics": "https://api.example.com/metrics"
    },
    "method": "GET",
    "headers": {
      "Authorization": "Bearer your-token",
      "Content-Type": "application/json"
    },
    "polling": {
      "enabled": true,
      "interval": 10000,
      "endpoints": ["default", "metrics"]
    },
    "cacheTTL": 300000,
    "timeout": 5000,
    "retry": {
      "enabled": true,
      "maxAttempts": 3,
      "delay": 1000
    }
  }
}
```

### Configuration Schema

| Property | Type | Required | Default | Description |
|----------|------|----------|---------|-------------|
| `endpoints` | `object` | Yes | - | API endpoints configuration (key-value pairs) |
| `method` | `string` | No | `"GET"` | HTTP method (`GET`, `POST`, `PUT`, `DELETE`) |
| `headers` | `object` | No | `{}` | HTTP headers to include in requests |
| `body` | `any` | No | - | Request body (for POST/PUT requests) |
| `polling.enabled` | `boolean` | No | `false` | Enable automatic polling |
| `polling.interval` | `number` | No | `5000` | Polling interval in milliseconds |
| `polling.endpoints` | `string[]` | No | `["default"]` | Endpoints to poll |
| `cacheTTL` | `number` | No | `0` | Cache TTL in milliseconds (0 = no cache) |
| `timeout` | `number` | No | `30000` | Request timeout in milliseconds |
| `retry.enabled` | `boolean` | No | `false` | Enable retry on failure |
| `retry.maxAttempts` | `number` | No | `3` | Maximum retry attempts |
| `retry.delay` | `number` | No | `1000` | Delay between retries in milliseconds |

## Usage

### In Dashboard Configuration

```json
{
  "dataSources": {
    "api-data": {
      "type": "http-api",
      "config": {
        "endpoints": {
          "default": "https://api.example.com/data"
        },
        "polling": {
          "enabled": true,
          "interval": 10000
        }
      }
    }
  },
  "pages": [
    {
      "id": "dashboard",
      "components": [
        {
          "type": "echarts",
          "dataSource": "api-data",
          "config": {
            "options": {
              "xAxis": { "type": "category" },
              "yAxis": { "type": "value" },
              "series": [{ "type": "line" }]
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
import { HttpApiPlugin } from '@/plugins/data-source/http-api-plugin';

const plugin = new HttpApiPlugin();
await plugin.initialize(null, {
  endpoints: {
    default: 'https://api.example.com/data'
  },
  polling: {
    enabled: true,
    interval: 10000
  }
});

// Fetch data
const response = await plugin.fetchData();
console.log(response.data);
```

## Events

The plugin emits the following events:

- **`data:updated`**: Emitted when data is fetched (during polling)
  ```typescript
  {
    type: 'data:updated',
    source: 'http-api',
    pluginId: 'api-data-source',
    data: { ... }
  }
  ```

## Error Handling

The plugin includes comprehensive error handling:

- **Network Errors**: Automatically retried (if retry is enabled)
- **Timeout Errors**: Configurable timeout with error events
- **HTTP Errors**: Status codes 4xx/5xx are handled gracefully
- **Parse Errors**: JSON parsing errors are caught and reported

## Best Practices

1. **Use Polling Wisely**: Enable polling only for endpoints that need real-time updates
2. **Set Appropriate Cache TTL**: Use caching to reduce API load while maintaining data freshness
3. **Handle Authentication Securely**: Store tokens securely, avoid hardcoding credentials
4. **Set Reasonable Timeouts**: Balance between responsiveness and reliability
5. **Monitor Error Events**: Subscribe to error events for monitoring and alerting

## Examples

### Basic API Call

```json
{
  "endpoints": {
    "default": "https://jsonplaceholder.typicode.com/posts"
  }
}
```

### Polling Multiple Endpoints

```json
{
  "endpoints": {
    "posts": "https://api.example.com/posts",
    "users": "https://api.example.com/users"
  },
  "polling": {
    "enabled": true,
    "interval": 5000,
    "endpoints": ["posts", "users"]
  }
}
```

### POST Request with Authentication

```json
{
  "endpoints": {
    "default": "https://api.example.com/data"
  },
  "method": "POST",
  "headers": {
    "Authorization": "Bearer your-token",
    "Content-Type": "application/json"
  },
  "body": {
    "query": "SELECT * FROM table"
  }
}
```

## API Reference

### Methods

- `initialize(context?, config?)`: Initialize the plugin with configuration
- `fetchData(query?, endpoint?)`: Fetch data from the specified endpoint
- `startPolling()`: Start automatic polling
- `stopPolling()`: Stop automatic polling
- `clearCache()`: Clear the response cache
- `destroy()`: Clean up resources and stop polling

## Troubleshooting

### Data Not Updating

- Check if polling is enabled and configured correctly
- Verify endpoint URLs are accessible
- Check browser console for error messages

### Authentication Errors

- Verify authentication headers are correct
- Check token expiration
- Ensure CORS is configured on the API server

### Timeout Errors

- Increase timeout value if requests take longer
- Check network connectivity
- Verify API server is responding

## License

MIT

## Author

DataViva Team

