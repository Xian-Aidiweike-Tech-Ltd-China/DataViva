import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import './assets/styles/main.scss';
import { corePlatform } from '@/core/platform/CorePlatform';

// Register plugins before anything else
async function registerPlugins() {
  console.log('🔌 Pre-registering plugins...');
  const { pluginRegistry } = await import('@/core/plugin-system/registry');
  
  try {
    // Register ECharts plugin
    const EchartsPlugin = (await import('@/plugins/visualization/echarts-plugin/src/index')).default;
    const echartsInstance = new EchartsPlugin();
    await pluginRegistry.register(echartsInstance.manifest, async () => echartsInstance);
    console.log('✅ ECharts registered:', echartsInstance.id);
    
    // Register Table plugin
    const TablePlugin = (await import('@/plugins/visualization/table-plugin/src/index')).default;
    const tableInstance = new TablePlugin();
    await pluginRegistry.register(tableInstance.manifest, async () => tableInstance);
    console.log('✅ Table registered:', tableInstance.id);
    
    // Register Panel plugin
    const PanelPlugin = (await import('@/plugins/visualization/panel-plugin/src/index')).default;
    const panelInstance = new PanelPlugin();
    await pluginRegistry.register(panelInstance.manifest, async () => panelInstance);
    console.log('✅ Panel registered:', panelInstance.id);
    
    console.log('✅ All plugins pre-registered');
  } catch (error) {
    console.error('❌ Error pre-registering plugins:', error);
  }
}

// Initialize app
async function initApp() {
  // Register plugins first
  await registerPlugins();
  
  const app = createApp(App);

  // Initialize Pinia for state management
  const pinia = createPinia();
  app.use(pinia);

  // Initialize the core platform
  await corePlatform.initialize().then((success) => {
    if (success) {
      console.log('🚀 Application started successfully');
    } else {
      console.error('❌ Failed to start application');
    }
  });

  // Mount the app
  app.mount('#app');
}

// Start the app
initApp();
