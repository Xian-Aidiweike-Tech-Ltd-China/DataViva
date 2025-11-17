/**
 * Value Formatting Utilities for Card Plugin
 * 
 * Provides comprehensive value formatting functions for card values including
 * numbers, currency, percentages, dates, and custom formats.
 */

export interface ValueFormatConfig {
  type?: 'number' | 'currency' | 'percent' | 'date' | 'custom';
  numberFormat?: {
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
    useGrouping?: boolean;
    locale?: string;
  };
  currencyFormat?: {
    currency?: string;
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
    locale?: string;
  };
  percentFormat?: {
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
    locale?: string;
  };
  dateFormat?: {
    format?: string;
    locale?: string;
    timezone?: string;
  };
  customFormat?: string;
  unit?: string;
  unitPosition?: 'prefix' | 'suffix';
  decimalSeparator?: string;
  thousandsSeparator?: string;
}

/**
 * Format a value according to the provided format configuration
 * 
 * @param value - The value to format (number, string, or Date)
 * @param config - Formatting configuration
 * @returns Formatted value as string
 * 
 * @example
 * ```typescript
 * formatValue(1234.56, { type: 'number', numberFormat: { useGrouping: true } })
 * // Returns: "1,234.56"
 * 
 * formatValue(1234.56, { type: 'currency', currencyFormat: { currency: 'USD' } })
 * // Returns: "$1,234.56"
 * 
 * formatValue(0.1234, { type: 'percent', percentFormat: { maximumFractionDigits: 2 } })
 * // Returns: "12.34%"
 * ```
 */
export function formatValue(value: any, config?: ValueFormatConfig): string {
  if (value === null || value === undefined || value === '') {
    return 'N/A';
  }

  if (!config || !config.type) {
    // No formatting specified, return as-is (with basic number formatting)
    if (typeof value === 'number') {
      return value.toLocaleString();
    }
    return String(value);
  }

  const { type, unit, unitPosition = 'suffix' } = config;

  let formattedValue: string;

  switch (type) {
    case 'number':
      formattedValue = formatNumber(value, config.numberFormat);
      break;

    case 'currency':
      formattedValue = formatCurrency(value, config.currencyFormat);
      break;

    case 'percent':
      formattedValue = formatPercent(value, config.percentFormat);
      break;

    case 'date':
      formattedValue = formatDate(value, config.dateFormat);
      break;

    case 'custom':
      formattedValue = formatCustom(value, config.customFormat);
      break;

    default:
      formattedValue = String(value);
  }

  // Apply unit if specified
  if (unit) {
    if (unitPosition === 'prefix') {
      formattedValue = `${unit}${formattedValue}`;
    } else {
      formattedValue = `${formattedValue}${unit}`;
    }
  }

  // Apply custom separators if specified
  if (config.decimalSeparator || config.thousandsSeparator) {
    formattedValue = applyCustomSeparators(
      formattedValue,
      config.decimalSeparator,
      config.thousandsSeparator
    );
  }

  return formattedValue;
}

/**
 * Format a number according to number format options
 */
function formatNumber(
  value: any,
  options?: ValueFormatConfig['numberFormat']
): string {
  const numValue = typeof value === 'number' ? value : parseFloat(String(value));

  if (isNaN(numValue)) {
    return String(value);
  }

  const {
    minimumFractionDigits = 0,
    maximumFractionDigits = 2,
    useGrouping = true,
    locale = 'en-US'
  } = options || {};

  return numValue.toLocaleString(locale, {
    minimumFractionDigits,
    maximumFractionDigits,
    useGrouping
  });
}

/**
 * Format a number as currency
 */
function formatCurrency(
  value: any,
  options?: ValueFormatConfig['currencyFormat']
): string {
  const numValue = typeof value === 'number' ? value : parseFloat(String(value));

  if (isNaN(numValue)) {
    return String(value);
  }

  const {
    currency = 'USD',
    minimumFractionDigits = 2,
    maximumFractionDigits = 2,
    locale = 'en-US'
  } = options || {};

  return numValue.toLocaleString(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits,
    maximumFractionDigits
  });
}

/**
 * Format a number as percentage
 */
function formatPercent(
  value: any,
  options?: ValueFormatConfig['percentFormat']
): string {
  let numValue: number;

  // If value is already a percentage (0-1 range), use as-is
  // If value is > 1, assume it's already a percentage (e.g., 50 for 50%)
  if (typeof value === 'number') {
    numValue = value > 1 ? value / 100 : value;
  } else {
    const parsed = parseFloat(String(value));
    numValue = isNaN(parsed) ? 0 : parsed > 1 ? parsed / 100 : parsed;
  }

  const {
    minimumFractionDigits = 0,
    maximumFractionDigits = 2,
    locale = 'en-US'
  } = options || {};

  return numValue.toLocaleString(locale, {
    style: 'percent',
    minimumFractionDigits,
    maximumFractionDigits
  });
}

/**
 * Format a date according to date format options
 */
function formatDate(
  value: any,
  options?: ValueFormatConfig['dateFormat']
): string {
  let date: Date;

  if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'number') {
    // Assume timestamp (milliseconds)
    date = new Date(value);
  } else if (typeof value === 'string') {
    date = new Date(value);
  } else {
    return String(value);
  }

  if (isNaN(date.getTime())) {
    return String(value);
  }

  const { format, locale = 'en-US' } = options || {};

  if (format) {
    // Simple format string support (YYYY-MM-DD, etc.)
    return formatDateString(date, format);
  }

  // Default to locale string
  return date.toLocaleString(locale);
}

/**
 * Format date using format string
 */
function formatDateString(date: Date, format: string): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  return format
    .replace('YYYY', String(year))
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds);
}

/**
 * Apply custom formatting (placeholder for future implementation)
 */
function formatCustom(value: any, customFormat?: string): string {
  if (!customFormat) {
    return String(value);
  }

  // For now, return as-is
  // Future: implement custom format string parsing
  // Could support things like: "{value} units", "{value:0.00}", etc.
  return String(value);
}

/**
 * Apply custom decimal and thousands separators
 */
function applyCustomSeparators(
  value: string,
  decimalSeparator?: string,
  thousandsSeparator?: string
): string {
  if (!decimalSeparator && !thousandsSeparator) {
    return value;
  }

  // Detect current separators from locale formatting
  const testNumber = 1234.56;
  const localeFormatted = testNumber.toLocaleString('en-US');
  const currentDecimal = localeFormatted.includes('.') ? '.' : ',';
  const currentThousands = localeFormatted.includes(',') ? ',' : '.';

  let result = value;

  // Replace thousands separator
  if (thousandsSeparator && currentThousands) {
    const regex = new RegExp(`\\${currentThousands}`, 'g');
    result = result.replace(regex, thousandsSeparator);
  }

  // Replace decimal separator
  if (decimalSeparator && currentDecimal) {
    const regex = new RegExp(`\\${currentDecimal}`, 'g');
    result = result.replace(regex, decimalSeparator);
  }

  return result;
}

/**
 * Format value with default number formatting (backward compatibility)
 */
export function formatNumberDefault(value: number): string {
  return value.toLocaleString();
}

