<template>
  <div id="app">
    <header class="app-header">
      <h1>Visualization Platform</h1>
      <div class="header-actions">
        <button @click="showEditor = !showEditor">
          {{ showEditor ? 'View Dashboard' : 'Edit Dashboard' }}
        </button>
        <button @click="loadExampleDashboard">Load Example</button>
      </div>
    </header>
    
    <main class="app-main">
      <div v-if="showEditor" class="editor-view">
        <dashboard-editor />
      </div>
      <dashboard-viewer v-else />
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import DashboardViewer from './components/DashboardViewer.vue';
import DashboardEditor from './components/DashboardEditor.vue';

const showEditor = ref(false);

const loadExampleDashboard = () => {
  // TODO: Implement example dashboard loading
  console.log('Loading example dashboard...');
};

onMounted(() => {
  // Initialize any required setup
});
</script>

<style lang="scss">
#app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  font-family: Arial, sans-serif;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background-color: #1a202c;
  color: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  z-index: 100;

  h1 {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 600;
  }
}

.header-actions {
  display: flex;
  gap: 1rem;

  button {
    padding: 0.5rem 1rem;
    border: none;
    border-radius: 4px;
    background-color: #4a5568;
    color: white;
    cursor: pointer;
    transition: background-color 0.2s;

    &:hover {
      background-color: #2d3748;
    }
  }
}

.app-main {
  flex: 1;
  overflow: hidden;
  background-color: #f7fafc;
}

.editor-view {
  display: flex;
  height: 100%;
  overflow: hidden;
}
</style>
