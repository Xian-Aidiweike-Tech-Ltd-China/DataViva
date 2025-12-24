<template>
  <div v-bind="$attrs" class="dv-nav-button-group">
    <slot />
  </div>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false });
</script>

<style scoped>
.dv-nav-button-group {
  display: inline-flex;
}
</style>
