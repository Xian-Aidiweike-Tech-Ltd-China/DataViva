/**
 * JSON Schema for Card Plugin Configuration
 */

export const CardPluginSchema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    subtitle: { type: 'string' },
    value: { description: 'Card value (number or string)' },
    description: { type: 'string' },
    icon: { type: 'string' },
    background: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['image', 'svg'] },
        src: { type: 'string' },
        svg: { type: 'string' },
        size: { type: 'string' },
        position: { type: 'string' },
        repeat: { type: 'string', enum: ['no-repeat', 'repeat', 'repeat-x', 'repeat-y'] }
      }
    },
    layout: { type: 'string', enum: ['vertical', 'horizontal', 'centered', 'custom'] },
    alignment: { type: 'object' },
    styles: { type: 'object' },
    cardStyle: { type: 'object' },
    titleStyle: { type: 'object' },
    subtitleStyle: { type: 'object' },
    valueStyle: { type: 'object' },
    descriptionStyle: { type: 'object' },
    iconStyle: { type: 'object' },
    clickable: { type: 'boolean' },
    hoverEffect: { type: 'boolean' },
    onClick: { type: 'string' },
    onHover: { type: 'string' },
    dataBinding: { type: 'object' },
    dataFormat: { type: 'object' },
    dataMapping: { type: 'array' },
    fieldMapping: { type: 'object' },
    transforms: { type: 'array' },
    tooltip: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean' },
        target: { type: 'string', enum: ['value', 'title', 'subtitle', 'description', 'icon', 'all'] },
        content: { type: 'string' },
        contentField: { type: 'string' },
        position: { type: 'string', enum: ['top', 'bottom', 'left', 'right', 'auto'] },
        trigger: { type: 'string', enum: ['hover', 'click', 'focus', 'always'] },
        showDelay: { type: 'number' },
        hideDelay: { type: 'number' },
        style: { type: 'object' },
        animation: { type: 'object' },
        arrow: { type: 'object' }
      }
    },
    valueFormat: {
      type: 'object',
      description: 'Value formatting configuration for the card value',
      properties: {
        type: {
          type: 'string',
          enum: ['number', 'currency', 'percent', 'date', 'custom'],
          description: 'Format type: number, currency, percent, date, or custom'
        },
        numberFormat: {
          type: 'object',
          properties: {
            minimumFractionDigits: { type: 'number', description: 'Minimum number of fraction digits' },
            maximumFractionDigits: { type: 'number', description: 'Maximum number of fraction digits' },
            useGrouping: { type: 'boolean', description: 'Use thousands separator' },
            locale: { type: 'string', description: 'Locale for number formatting (e.g., "en-US", "zh-CN")' }
          }
        },
        currencyFormat: {
          type: 'object',
          properties: {
            currency: { type: 'string', description: 'Currency code (e.g., "USD", "EUR", "CNY")' },
            minimumFractionDigits: { type: 'number' },
            maximumFractionDigits: { type: 'number' },
            locale: { type: 'string' }
          }
        },
        percentFormat: {
          type: 'object',
          properties: {
            minimumFractionDigits: { type: 'number' },
            maximumFractionDigits: { type: 'number' },
            locale: { type: 'string' }
          }
        },
        dateFormat: {
          type: 'object',
          properties: {
            format: { type: 'string', description: 'Date format string (e.g., "YYYY-MM-DD", "MM/DD/YYYY")' },
            locale: { type: 'string' },
            timezone: { type: 'string' }
          }
        },
        customFormat: { type: 'string', description: 'Custom format string' },
        unit: { type: 'string', description: 'Unit to append to value (e.g., "°C", "km/h", "kg")' },
        unitPosition: { type: 'string', enum: ['prefix', 'suffix'], default: 'suffix', description: 'Position of unit relative to value' },
        decimalSeparator: { type: 'string', description: 'Custom decimal separator' },
        thousandsSeparator: { type: 'string', description: 'Custom thousands separator' }
      }
    }
  }
};

export default CardPluginSchema;

