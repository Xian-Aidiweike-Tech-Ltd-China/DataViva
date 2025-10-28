<template>
  <div class="card-plugin" :style="getCardStyle()" @click="handleClick">
    <div class="card-icon">
      {{ cardData.icon || '📊' }}
    </div>
    <div class="card-title">{{ cardData.title || 'Card Title' }}</div>
    <div v-if="cardData.subtitle" class="card-subtitle">{{ cardData.subtitle }}</div>
    <div class="card-value">{{ cardData.value || 'N/A' }}</div>
    <div v-if="cardData.description" class="card-description">{{ cardData.description }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CardConfig } from '../types';

const props = defineProps<{ config: CardConfig; data?: any; }>();

const cardData = computed(() => {
  let d = props.data || {};
  
  // Handle unified data format
  if (d && typeof d === 'object' && 'data' in d && Array.isArray(d.data) && d.data.length > 0) {
    d = d.data[0].value || d;
  }
  
  // Use dataFormat (new) or dataBinding (legacy) for field mapping
  const nameField = props.config.dataFormat?.nameField || props.config.dataBinding?.titleField;
  const valueField = props.config.dataFormat?.valueField || props.config.dataBinding?.valueField;
  const subtitleField = props.config.dataFormat?.subtitleField || props.config.dataBinding?.subtitleField;
  const descriptionField = props.config.dataFormat?.descriptionField || props.config.dataBinding?.descriptionField;
  const iconField = props.config.dataFormat?.iconField || props.config.dataBinding?.iconField;
  
  const result = {
    title: nameField && d[nameField] !== undefined 
      ? d[nameField] 
      : (props.config.title || 'Card Title'),
    subtitle: subtitleField && d[subtitleField] !== undefined
      ? d[subtitleField]
      : props.config.subtitle,
    value: valueField && d[valueField] !== undefined
      ? d[valueField]
      : (props.config.value !== undefined ? props.config.value : 'N/A'),
    description: descriptionField && d[descriptionField] !== undefined
      ? d[descriptionField]
      : props.config.description,
    icon: iconField && d[iconField] !== undefined
      ? d[iconField]
      : props.config.icon,
  };
  
  return result;
});

const getCardStyle = () => ({ 
  backgroundColor: 'rgba(255, 255, 255, 0.95)', 
  padding: '20px', 
  width: '100%', 
  height: '100%', 
  display: 'flex', 
  flexDirection: 'column', 
  alignItems: 'center', 
  justifyContent: 'center',
  ...props.config.cardStyle 
});

const handleClick = () => {
  if (props.config.clickable) {
    emit('card-click', { action: props.config.onClick, data: cardData.value });
  }
};

const emit = defineEmits<{ (e: 'card-click', payload: any): void; }>();
</script>

<style scoped>
.card-plugin { 
  box-sizing: border-box; 
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 8px;
}

.card-subtitle {
  font-size: 14px;
  font-weight: 500;
  color: #666;
  margin-bottom: 4px;
}

.card-value {
  font-size: 42px;
  font-weight: 700;
  color: #1a73e8;
  margin: 12px 0;
}

.card-description {
  font-size: 12px;
  color: #888;
  margin-top: 8px;
}

.card-icon {
  font-size: 56px;
  margin-bottom: 16px;
  line-height: 1;
  overflow: visible;
  display: flex;
  align-items: center;
  justify-content: center;
  height: auto;
  min-height: 56px;
}
</style>
