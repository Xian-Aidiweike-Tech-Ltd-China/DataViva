# Data Validation Plugin

Data validation plugin for the DataViva platform. Handles data validation including schema validation, business rules validation, and data quality assessment.

## Features

- **Schema Validation**: Validate data against field schemas with type and constraint checking
- **Business Rules**: Apply custom business rules for data validation
- **Data Quality Metrics**: Calculate completeness, accuracy, consistency, timeliness, and validity metrics
- **Invalid Record Handling**: Remove or mark invalid records

## Usage

```typescript
import { dataPreparationManager } from '@/core/data-preparation';
import type { DataValidationConfig } from '@/plugins/data-preparation/validation-plugin/src/index';

const config: DataValidationConfig = {
  enabled: true,
  priority: 40,
  schema: {
    fields: [
      { name: 'value', type: 'number', required: true, constraints: { min: 0, max: 100 } }
    ]
  },
  removeInvalid: false,
  markInvalid: true,
  calculateQuality: true
};

const result = await dataPreparationManager.prepareData(data, config);
```

## Configuration

See `DataValidationConfig` interface for available options.

## License

MIT

