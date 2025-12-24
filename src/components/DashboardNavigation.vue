<template>
  <div
    v-if="nav && nav.type !== 'none' && pages.length > 1"
    class="dashboard-navigation-layout"
    :style="[getNavigationStyle(nav), navigationAnimationStyles]"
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
          :tab="page.title || page.id"
          :class="{ 'active-tab': currentPageId === page.id }"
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

    <template v-else>
      <!-- Buttons navigation -->
      <DvNavButton
        v-for="page in pages"
        :key="page.id"
        @click="switchPage(page.id)"
        :type="getButtonType(page.id)"
        :size="nav.buttonStyle?.size || 'small'"
        :round="nav.buttonStyle?.shape === 'round'"
        :circle="nav.buttonStyle?.shape === 'circle'"
        :dashed="nav.buttonStyle?.variant === 'dashed'"
        :text="nav.buttonStyle?.variant === 'text'"
        :style="[getButtonStyle(page.id, nav), buttonTransitionStyles]"
        class="nav-button"
        :class="{ 'active-button': currentPageId === page.id }"
      >
        <template v-if="page.icon">
          <span class="nav-button-icon">{{ page.icon }}</span>
        </template>
        {{ page.title || page.id }}
      </DvNavButton>

      <DvNavButton
        v-for="btn in nav.customButtons || []"
        :key="btn.id"
        @click="handleCustomButton(btn)"
        :disabled="btn.disabled"
        :size="nav.buttonStyle?.size || 'small'"
        :round="nav.buttonStyle?.shape === 'round'"
        :circle="nav.buttonStyle?.shape === 'circle'"
        :dashed="nav.buttonStyle?.variant === 'dashed'"
        :text="nav.buttonStyle?.variant === 'text'"
        :style="[getCustomButtonStyle(btn), buttonTransitionStyles]"
        class="nav-button"
      >
        <template v-if="btn.icon">
          <span class="nav-button-icon">{{ btn.icon }}</span>
        </template>
        {{ btn.label }}
      </DvNavButton>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { NTabs, NTabPane } from 'naive-ui';
import DvNavButton from './DvNavButton.vue';
import type { NavigationConfig, PageConfig } from '@/types/dashboard';
import { getTransitionStyles, getTabAnimationStyles } from '@/utils/animation';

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

// Navigation state and computed properties
const nav = computed(() => props.navigation);

// Animation styles
const navigationAnimationStyles = computed(() => {
  return getTabAnimationStyles(nav.value?.animation);
});

const buttonTransitionStyles = computed(() => {
  return getTransitionStyles(nav.value?.animation, 'stateChange');
});

const internalPageId = computed({
  get: () => props.currentPageId,
  set: (val: string) => {
    if (val && val !== props.currentPageId) {
      // Apply state change animation if configured
      if (props.navigation?.animation?.stateChange) {
        const anim = props.navigation.animation.stateChange;
        const duration = anim.duration || 300;
        const easing = anim.easing || 'ease-in-out';
        const delay = anim.delay || 0;
        
        // Apply transition to active/inactive elements
        const activeElements = document.querySelectorAll('.nav-button.active, .n-tabs-tab--active');
        activeElements.forEach(el => {
          (el as HTMLElement).style.transition = `all ${duration}ms ${easing} ${delay}ms`;
        });
        
        // Switch page after a small delay to allow transition to take effect
        setTimeout(() => {
          props.switchPage(val);
        }, 10);
      } else {
        props.switchPage(val);
      }
    }
  }
});
</script>

<style scoped>
.dashboard-navigation-layout {
  display: flex;
  /* Grid positioning properties (grid-column-start, grid-column-end, etc.) 
     are applied via inline styles from getNavigationStyle() 
     and work even when display is flex */
}

.nav-button {
  cursor: pointer;
  transition: var(--transition-props, all 0.3s ease-in-out);
  position: relative;
  overflow: hidden;
}

/* Button hover and active states with smooth transitions */
.nav-button:hover {
  transform: var(--btn-hover-transform, translateY(-1px));
  box-shadow: var(--btn-hover-shadow, 0 2px 8px rgba(0, 0, 0, 0.1));
  transition: var(--btn-hover-transition, var(--transition-props, all 0.3s ease));
}

.nav-button:active {
  transform: var(--btn-active-transform, translateY(0));
  transition: var(--btn-active-transition, all 0.1s ease);
}

.nav-tabs-container {
  width: 100%;
  --tab-transition: all 0.3s ease;
  --tab-hover-transition: all 0.2s ease;
  --tab-active-transition: all 0.2s ease;
}

/* Apply tabStyle CSS variables to Naive UI tabs with transitions */
.nav-tabs-container :deep(.n-tabs-tab) {
  cursor: pointer;
  background-image: var(--tab-bg-image, none) !important;
  background-color: var(--tab-bg-color, transparent) !important;
  background-size: var(--tab-bg-size, auto) !important;
  background-position: var(--tab-bg-position, center) !important;
  background-repeat: var(--tab-bg-repeat, no-repeat) !important;
  color: var(--tab-text-color, inherit) !important;
  font-size: var(--tab-font-size, inherit) !important;
  font-weight: var(--tab-font-weight, inherit) !important;
  border-color: var(--tab-border-color, inherit) !important;
  border-radius: var(--tab-border-radius, 0px) !important;
  padding: var(--tab-padding, inherit) !important;
  transition: var(--tab-transition) !important;
  position: relative;
  overflow: hidden;
}

/* Tab hover state with transition */
.nav-tabs-container :deep(.n-tabs-tab:hover) {
  background-image: var(--tab-hover-bg-image, var(--tab-bg-image, none)) !important;
  background-size: var(--tab-hover-bg-size, var(--tab-bg-size, auto)) !important;
  background-position: var(--tab-hover-bg-position, var(--tab-bg-position, center)) !important;
  background-repeat: var(--tab-hover-bg-repeat, var(--tab-bg-repeat, no-repeat)) !important;
  transform: var(--tab-hover-transform, translateY(-1px));
  transition: var(--tab-hover-transition) !important;
}

/* Active tab styles with transition */
.nav-tabs-container :deep(.n-tabs-tab.n-tabs-tab--active) {
  background-image: var(--tab-active-bg-image, var(--tab-bg-image, none)) !important;
  background-size: var(--tab-active-bg-size, var(--tab-bg-size, auto)) !important;
  background-position: var(--tab-active-bg-position, var(--tab-bg-position, center)) !important;
  background-repeat: var(--tab-active-bg-repeat, var(--tab-bg-repeat, no-repeat)) !important;
  transition: var(--tab-active-transition) !important;
  transform: var(--tab-active-transform, none);
}

/* Buttons hover background images via CSS variables with transition */
.dashboard-navigation-layout :deep(.nav-button:hover) {
  background-image: var(--btn-hover-bg-image, none) !important;
  background-color: var(--btn-hover-bg-color, var(--btn-bg-color, transparent)) !important;
  border-color: var(--btn-hover-border-color, var(--btn-border-color, transparent)) !important;
  background-size: var(--btn-hover-bg-size, auto) !important;
  background-position: var(--btn-hover-bg-position, center) !important;
  background-repeat: var(--btn-hover-bg-repeat, no-repeat) !important;
  transition: var(--btn-hover-transition, var(--transition-props, all 0.3s ease));
}

/* Buttons normal/active background images via CSS variables */
.dashboard-navigation-layout :deep(.nav-button) {
  background-image: var(--btn-bg-image, none) !important;
  background-color: var(--btn-bg-color, transparent) !important;
  border-color: var(--btn-border-color, transparent) !important;
  background-size: var(--btn-bg-size, auto) !important;
  background-position: var(--btn-bg-position, center) !important;
  background-repeat: var(--btn-bg-repeat, no-repeat) !important;
}

/* Naive UI internal border layer (avoid default/white border overlay when using custom borders) */
.dashboard-navigation-layout :deep(.nav-button .n-button__border) {
  border-color: var(--btn-inner-border-color, initial) !important;
}

.dashboard-navigation-layout :deep(.nav-button:hover .n-button__border) {
  border-color: var(--btn-inner-border-hover-color, var(--btn-inner-border-color, initial)) !important;
}

.dashboard-navigation-layout :deep(.nav-button.active-button .n-button__border) {
  border-color: var(--btn-inner-border-active-color, var(--btn-inner-border-color, initial)) !important;
}

.dashboard-navigation-layout :deep(.nav-button.active-button) {
  background-image: var(--btn-active-bg-image, var(--btn-bg-image, none)) !important;
  background-color: var(--btn-active-bg-color, var(--btn-bg-color, transparent)) !important;
  border-color: var(--btn-active-border-color, var(--btn-border-color, transparent)) !important;
  background-size: var(--btn-active-bg-size, var(--btn-bg-size, auto)) !important;
  background-position: var(--btn-active-bg-position, var(--btn-bg-position, center)) !important;
  background-repeat: var(--btn-active-bg-repeat, var(--btn-bg-repeat, no-repeat)) !important;
}

/* Active tab text and background colors */
.nav-tabs-container :deep(.n-tabs-tab.n-tabs-tab--active) {
  color: var(--tab-active-text-color, inherit) !important;
  background-color: var(--tab-active-color, inherit) !important;
  border-color: var(--tab-active-border-color, inherit) !important;
}

/* For line type tabs, apply active border color to the indicator bar */
.nav-tabs-container :deep(.n-tabs-tab.n-tabs-tab--active .n-tabs-tab__bar) {
  background-color: var(--tab-active-border-color) !important;
  transition: var(--tab-active-transition) !important;
}

/* Naive UI also uses a separate bar element for line type in some versions */
.nav-tabs-container :deep(.n-tabs-bar) {
  background-color: var(--tab-active-border-color) !important;
  transition: var(--tab-active-transition) !important;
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

/* Ripple effect for buttons */
@keyframes ripple {
  to {
    transform: scale(4);
    opacity: 0;
  }
}

.ripple {
  position: absolute;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.7);
  transform: scale(0);
  animation: ripple 0.6s linear;
  pointer-events: none;
}

/* Custom animation classes */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-enter-active,
.slide-leave-active {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.slide-enter-from {
  transform: translateX(-10px);
  opacity: 0;
}

.slide-leave-to {
  transform: translateX(10px);
  opacity: 0;
}

.zoom-enter-active,
.zoom-leave-active {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.zoom-enter-from,
.zoom-leave-to {
  transform: scale(0.9);
  opacity: 0;
}
</style>
