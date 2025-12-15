# Data Aggregation Plugin

Data aggregation plugin for the DataViva platform. Handles data aggregation operations including time series aggregation, group by aggregation, and window functions.

## Features

- **Time Series Aggregation**: Aggregate data by time intervals (second, minute, hour, day, week, month, year)
- **Group By Aggregation**: Group data by fields and apply aggregations (sum, avg, count, min, max, median, std, first, last)
- **Window Functions**: Apply rolling window functions (rolling-mean, rolling-sum, rolling-min, rolling-max, rolling-std)

## Usage

```typescript
import { dataPreparationManager } from '@/core/data-preparation';
import type { DataAggregationConfig } from '@/plugins/data-preparation/aggregation-plugin/src/index';

const config: DataAggregationConfig = {
  enabled: true,
  priority: 30,
  timeSeries: {
    timeField: 'timestamp',
    interval: 'hour',
    method: 'avg',
    valueField: 'value'
  }
};

const result = await dataPreparationManager.prepareData(data, config);
```

## Configuration

See `DataAggregationConfig` interface for available options.

## License

MIT

