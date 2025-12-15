# Data Transformation Plugin

Data transformation plugin for the DataViva platform. Handles data transformation operations including type conversions, unit conversions, format conversions, and expression evaluation.

## Features

- **Type Conversions**: Convert data types (string to number, date parsing, etc.)
- **Unit Conversions**: Convert between different units (temperature, distance, etc.)
- **Format Conversions**: Format data (date formatting, number formatting, etc.)
- **Expression Evaluation**: Evaluate JSONata expressions for complex transformations

## Usage

```typescript
import { dataPreparationManager } from '@/core/data-preparation';
import type { DataTransformationConfig } from '@/plugins/data-preparation/transformation-plugin/src/index';

const config: DataTransformationConfig = {
  enabled: true,
  priority: 20,
  transformations: [
    {
      field: 'temperature',
      type: 'unit-conversion',
      config: { from: 'celsius', to: 'fahrenheit' }
    }
  ],
  expression: '$ * 1.8 + 32' // JSONata expression
};

const result = await dataPreparationManager.prepareData(data, config);
```

## Configuration

See `DataTransformationConfig` interface for available options.

## License

MIT

