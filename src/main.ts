import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import './assets/styles/main.scss';

const app = createApp(App);

// Initialize Pinia for state management
const pinia = createPinia();
app.use(pinia);

// Mount the app
app.mount('#app');
