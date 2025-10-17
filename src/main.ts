import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import './assets/styles/main.scss';
import { corePlatform } from '@/core/platform/CorePlatform';

const app = createApp(App);

// Initialize Pinia for state management
const pinia = createPinia();
app.use(pinia);

// Initialize the core platform
corePlatform.initialize().then((success) => {
  if (success) {
    console.log('🚀 Application started successfully');
  } else {
    console.error('❌ Failed to start application');
  }
});

// Mount the app
app.mount('#app');
