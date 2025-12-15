<template>
  <div
    v-if="nav && nav.type !== 'none'"
    class="dashboard-navigation-layout"
    :style="getNavigationStyle(nav)"
  >
    <!-- Tabs navigation -->
    <div v-if="nav.type === 'tabs' || nav.type === 'tab'" style="width: 100%;">
      <n-tabs
        v-model:value="internalPageId"
        :type="nav.tabStyle?.type || 'line'"
        :size="nav.tabStyle?.size || 'medium'"
        class="nav-tabs"
        :style="getTabStyle()"
      >
        <n-tab-pane
          v-for="page in pages"
          :key="page.id"
          :name="page.id"
          :tab="page.title"
        />
      </n-tabs>
    </div>

    <!-- Custom navigation content -->
    <div
      v-else-if="nav.type === 'custom'"
      class="nav-custom"
      :key="`custom-nav-${internalPageId}`"
      v-html="getCustomNavigationContent(nav)"
      @click="handleCustomNavClick"
    ></div>

    <!-- Buttons navigation -->
    <template v-else>
      <n-button
        v-for="page in pages"
        :key="page.id"
        @click="switchPage(page.id)"
        :type="getButtonType(page.id)"
        :size="nav.buttonStyle?.size || 'small'"
        :round="nav.buttonStyle?.shape === 'round'"
        :circle="nav.buttonStyle?.shape === 'circle'"
        :dashed="nav.buttonStyle?.variant === 'dashed'"
        :text="nav.buttonStyle?.variant === 'text'"
        :style="getButtonStyle(page.id, nav)"
        class="nav-button"
      >
        <template v-if="page.icon">
          <span class="nav-button-icon">{{ page.icon }}</span>
        </template>
        {{ page.title }}
      </n-button>

      <n-button
        v-for="btn in nav.customButtons || []"
        :key="btn.id"
        @click="handleCustomButton(btn)"
        :disabled="btn.disabled"
        :size="nav.buttonStyle?.size || 'small'"
        :round="nav.buttonStyle?.shape === 'round'"
        :circle="nav.buttonStyle?.shape === 'circle'"
        :dashed="nav.buttonStyle?.variant === 'dashed'"
        :text="nav.buttonStyle?.variant === 'text'"
        :style="getCustomButtonStyle(btn)"
        class="nav-button"
      >
        <template v-if="btn.icon">
          <span class="nav-button-icon">{{ btn.icon }}</span>
        </template>
        {{ btn.label }}
      </n-button>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { NButton, NTabs, NTabPane } from 'naive-ui';
import type { NavigationConfig, PageConfig } from '@/types/dashboard';

const props = defineProps<{
  navigation?: NavigationConfig;
  pages: PageConfig[];
  currentPageId: string;
  switchPage: (pageId: string) => void;
  getNavigationStyle: (navigationConfig: NavigationConfig) => any;
  getTabStyle: () => any;
  getButtonType: (pageId: string) => any;
  getButtonStyle: (pageId: string, navConfig?: any) => any;
  getCustomButtonStyle: (btn: any) => any;
  getCustomNavigationContent: (navConfig: any) => string;
  handleCustomNavClick: (event: any) => void;
  handleCustomButton: (btn: any) => void;
}>();

const internalPageId = computed({
  get: () => props.currentPageId,
  set: (val: string) => {
    if (val && val !== props.currentPageId) {
      props.switchPage(val);
    }
  }
});

const nav = computed(() => props.navigation);
</script>

<style scoped>
.dashboard-navigation-layout {
  display: flex;
}
</style>

