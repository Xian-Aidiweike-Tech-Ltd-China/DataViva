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
    dataBinding: { type: 'object' },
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
    }
  }
};

export default CardPluginSchema;

