# Data Cleaning Plugin

Data cleaning plugin for the DataViva platform that handles missing values, outliers, duplicates, and data normalization.

## Features

- **Missing Value Handling**: Drop, fill, or interpolate missing values
- **Outlier Detection**: Detect outliers using IQR or Z-score methods
- **Duplicate Removal**: Remove duplicate records based on specified keys
- **Data Normalization**: Normalize numeric data using min-max, z-score, or decimal-scaling

## Usage

```json
{
  "dataPreparation": {
    "plugins": [
      {
        "id": "data-cleaning",
        "config": {
          "missingValueStrategy": "fill",
          "fillValue": 0,
          "detectOutliers": true,
          "outlierMethod": "iqr",
          "removeDuplicates": true,
          "normalize": true,
          "normalizationMethod": "min-max"
        }
      }
    ]
  }
}
```

## Configuration

See the plugin's TypeScript types for full configuration options.
