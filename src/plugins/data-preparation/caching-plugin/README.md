# Data Cache Plugin

Data cache plugin for the DataViva platform. Handles intelligent data caching to improve performance.

## Features

- **Memory Cache**: In-memory caching with configurable TTL and size limits
- **Cache Key Generation**: Flexible cache key generation (custom function or string)
- **Cache Invalidation**: Time-based cache invalidation
- **Performance Optimization**: Transparent caching that doesn't modify data

## Usage

```typescript
import { dataPreparationManager } from '@/core/data-preparation';
import type { DataCacheConfig } from '@/plugins/data-preparation/caching-plugin/src/index';

const config: DataCacheConfig = {
  enabled: true,
  priority: 0, // Highest priority
  strategy: 'memory',
  ttl: 5 * 60 * 1000, // 5 minutes
  maxSize: 100
};

const result = await dataPreparationManager.prepareData(data, config);
```

## Configuration

See `DataCacheConfig` interface for available options.

## License

MIT

