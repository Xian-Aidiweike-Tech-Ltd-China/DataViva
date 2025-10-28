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
    layout: { type: 'string', enum: ['vertical', 'horizontal', 'centered', 'custom'] },
    alignment: { type: 'object' },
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
    dataBinding: { type: 'object' }
  }
};

export default CardPluginSchema;

