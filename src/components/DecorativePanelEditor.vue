<template>
  <div class="decorative-panel-editor">
    <div class="editor-header">
      <h4>{{ title }}</h4>
      <button class="btn-add" @click="addPanel">+ Add Panel</button>
    </div>
    
    <div v-if="panels.length === 0" class="empty-state">
      <p>No decorative panels. Click "Add Panel" to create one.</p>
    </div>
    
    <div v-else class="panels-list">
      <div
        v-for="(panel, index) in panels"
        :key="panel.id"
        class="panel-item"
      >
        <div class="panel-header">
          <span class="panel-id">Panel {{ index + 1 }}: {{ panel.id }}</span>
          <button class="btn-remove" @click="removePanel(index)">×</button>
        </div>
        
        <div class="panel-form">
          <div class="form-group">
            <label>Panel ID:</label>
            <input
              v-model="panel.id"
              type="text"
              placeholder="panel-1"
            />
          </div>
          
          <div class="form-group">
            <label>Position Type:</label>
            <select v-model="panel.position.type" @change="onPositionTypeChange(panel)">
              <option value="grid">Grid</option>
              <option value="absolute">Absolute</option>
            </select>
          </div>
          
          <!-- Grid Positioning -->
          <template v-if="panel.position.type === 'grid'">
            <div class="form-group">
              <label>Grid Column:</label>
              <div class="grid-inputs">
                <input
                  v-model.number="panel.position.gridColumn!.start"
                  type="number"
                  placeholder="Start"
                  min="1"
                />
                <span>to</span>
                <input
                  v-model.number="panel.position.gridColumn!.end"
                  type="number"
                  placeholder="End"
                  min="1"
                />
                <span>or span</span>
                <input
                  v-model.number="panel.position.gridColumn!.span"
                  type="number"
                  placeholder="Span"
                  min="1"
                />
              </div>
            </div>
            
            <div class="form-group">
              <label>Grid Row:</label>
              <div class="grid-inputs">
                <input
                  v-model.number="panel.position.gridRow!.start"
                  type="number"
                  placeholder="Start"
                  min="1"
                />
                <span>to</span>
                <input
                  v-model.number="panel.position.gridRow!.end"
                  type="number"
                  placeholder="End"
                  min="1"
                />
                <span>or span</span>
                <input
                  v-model.number="panel.position.gridRow!.span"
                  type="number"
                  placeholder="Span"
                  min="1"
                />
              </div>
            </div>
          </template>
          
          <!-- Absolute Positioning -->
          <template v-else>
            <div class="form-group">
              <label>Top:</label>
              <input
                v-model="panel.position.top"
                type="text"
                placeholder="0px or 10%"
              />
            </div>
            <div class="form-group">
              <label>Left:</label>
              <input
                v-model="panel.position.left"
                type="text"
                placeholder="0px or 10%"
              />
            </div>
            <div class="form-group">
              <label>Right:</label>
              <input
                v-model="panel.position.right"
                type="text"
                placeholder="0px or 10%"
              />
            </div>
            <div class="form-group">
              <label>Bottom:</label>
              <input
                v-model="panel.position.bottom"
                type="text"
                placeholder="0px or 10%"
              />
            </div>
            <div class="form-group">
              <label>Width:</label>
              <input
                v-model="panel.position.width"
                type="text"
                placeholder="100px or 50%"
              />
            </div>
            <div class="form-group">
              <label>Height:</label>
              <input
                v-model="panel.position.height"
                type="text"
                placeholder="100px or 50%"
              />
            </div>
          </template>
          
          <!-- Styles -->
          <div class="form-section">
            <h5>Styles</h5>
            <div class="form-group">
              <label>Background Color:</label>
              <input
                v-model="panel.styles!.backgroundColor"
                type="color"
              />
            </div>
            <div class="form-group">
              <label>Border:</label>
              <input
                v-model="panel.styles!.border"
                type="text"
                placeholder="1px solid rgba(255,255,255,0.1)"
              />
            </div>
            <div class="form-group">
              <label>Border Radius:</label>
              <input
                v-model="panel.styles!.borderRadius"
                type="text"
                placeholder="8px"
              />
            </div>
            <div class="form-group">
              <label>Opacity:</label>
              <input
                v-model.number="panel.styles!.opacity"
                type="number"
                min="0"
                max="1"
                step="0.1"
                placeholder="1"
              />
            </div>
            <div class="form-group">
              <label>Z-Index:</label>
              <input
                v-model.number="panel.styles!.zIndex"
                type="number"
                placeholder="1"
              />
            </div>
          </div>
          
          <!-- Content -->
          <div class="form-section">
            <h5>Content</h5>
            <div class="form-group">
              <label>Content Type:</label>
              <select v-model="panel.content!.type">
                <option value="text">Text</option>
                <option value="icon">Icon</option>
                <option value="image">Image</option>
                <option value="html">HTML</option>
              </select>
            </div>
            <div v-if="panel.content!.type === 'text' || panel.content!.type === 'icon' || panel.content!.type === 'image'" class="form-group">
              <label>Value:</label>
              <input
                v-model="panel.content!.value"
                type="text"
                :placeholder="panel.content!.type === 'image' ? 'Image URL' : 'Content'"
              />
            </div>
            <div v-if="panel.content!.type === 'html'" class="form-group">
              <label>HTML:</label>
              <textarea
                v-model="panel.content!.html"
                rows="4"
                placeholder="<div>HTML content</div>"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import type { DecorativePanel } from '@/types/dashboard';

const props = defineProps<{
  modelValue: DecorativePanel[];
  title?: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: DecorativePanel[]];
}>();

const panels = ref<DecorativePanel[]>([...props.modelValue]);

watch(() => props.modelValue, (newValue) => {
  panels.value = [...newValue];
}, { deep: true });

watch(panels, (newValue) => {
  emit('update:modelValue', newValue);
}, { deep: true });

const addPanel = () => {
  const newPanel: DecorativePanel = {
    id: `panel-${panels.value.length + 1}`,
    position: {
      type: 'grid',
      gridColumn: { start: 1, end: 2 },
      gridRow: { start: 1, end: 2 }
    },
    styles: {
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      borderRadius: '8px',
      opacity: 1
    },
    content: {
      type: 'text',
      value: ''
    }
  };
  panels.value.push(newPanel);
};

const removePanel = (index: number) => {
  panels.value.splice(index, 1);
};

const onPositionTypeChange = (panel: DecorativePanel) => {
  if (panel.position.type === 'grid') {
    panel.position.gridColumn = panel.position.gridColumn || { start: 1, end: 2 };
    panel.position.gridRow = panel.position.gridRow || { start: 1, end: 2 };
    // Clear absolute positioning
    delete panel.position.top;
    delete panel.position.left;
    delete panel.position.right;
    delete panel.position.bottom;
    delete panel.position.width;
    delete panel.position.height;
  } else {
    panel.position.top = panel.position.top || '0px';
    panel.position.left = panel.position.left || '0px';
    panel.position.width = panel.position.width || '100px';
    panel.position.height = panel.position.height || '100px';
    // Clear grid positioning
    delete panel.position.gridColumn;
    delete panel.position.gridRow;
  }
};
</script>

<style scoped>
.decorative-panel-editor {
  padding: 1rem;
}

.editor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.editor-header h4 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.btn-add {
  padding: 0.5rem 1rem;
  background-color: #3b82f6;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.875rem;
}

.btn-add:hover {
  background-color: #2563eb;
}

.empty-state {
  padding: 2rem;
  text-align: center;
  color: #6b7280;
}

.panels-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.panel-item {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 1rem;
  background-color: #f9fafb;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #e5e7eb;
}

.panel-id {
  font-weight: 600;
  color: #374151;
}

.btn-remove {
  background: none;
  border: none;
  color: #ef4444;
  font-size: 1.5rem;
  cursor: pointer;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-remove:hover {
  background-color: #fee2e2;
  border-radius: 4px;
}

.panel-form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.form-group label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;
}

.form-group input,
.form-group select,
.form-group textarea {
  padding: 0.5rem;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 0.875rem;
}

.grid-inputs {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.grid-inputs input {
  flex: 1;
}

.grid-inputs span {
  font-size: 0.875rem;
  color: #6b7280;
}

.form-section {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #e5e7eb;
}

.form-section h5 {
  margin: 0 0 0.75rem 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: #374151;
}
</style>

