<template>
  <div
    v-if="nav && nav.type !== 'none'"
    class="dashboard-navigation-layout"
    :style="getNavigationStyle(nav)"
  >
    <!-- Tabs navigation -->
    <div v-if="nav.type === 'tabs' || nav.type === 'tab'" class="nav-tabs-container" :style="getTabStyle()">
      <n-tabs
        v-model:value="internalPageId"
        :type="nav.tabStyle?.type || 'line'"
        :size="nav.tabStyle?.size || 'medium'"
        class="nav-tabs"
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
  /* Grid positioning properties (grid-column-start, grid-column-end, etc.) 
     are applied via inline styles from getNavigationStyle() 
     and work even when display is flex */
}

.nav-tabs-container {
  width: 100%;
}

/* Apply tabStyle CSS variables to Naive UI tabs */
.nav-tabs-container :deep(.n-tabs-tab) {
  color: var(--tab-text-color, inherit) !important;
  font-size: var(--tab-font-size, inherit) !important;
  font-weight: var(--tab-font-weight, inherit) !important;
  border-color: var(--tab-border-color, inherit) !important;
}

.nav-tabs-container :deep(.n-tabs-tab.n-tabs-tab--active) {
  color: var(--tab-active-text-color, inherit) !important;
  background-color: var(--tab-active-color, inherit) !important;
  border-color: var(--tab-active-border-color, inherit) !important;
}

/* For line type tabs, apply active border color to the indicator bar */
/* The indicator bar color is controlled by --n-tab-text-color-active in Naive UI */
/* But we override it with our custom variable if activeBorderColor is set */
.nav-tabs-container :deep(.n-tabs-tab.n-tabs-tab--active .n-tabs-tab__bar) {
  background-color: var(--tab-active-border-color) !important;
}

/* Also target the tabs-nav wrapper for line type indicator */
.nav-tabs-container :deep(.n-tabs-nav .n-tabs-tab.n-tabs-tab--active .n-tabs-tab__bar) {
  background-color: var(--tab-active-border-color) !important;
}

/* For card and segment type tabs, ensure active background and border are applied */
.nav-tabs-container :deep(.n-tabs-tab.n-tabs-tab--active) {
  background-color: var(--tab-active-color, inherit) !important;
  border-color: var(--tab-active-border-color, inherit) !important;
  border-bottom-color: var(--tab-active-border-color, inherit) !important;
}
</style>

