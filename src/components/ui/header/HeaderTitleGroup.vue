<template>
  <div :style="style">
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  style?: Record<string, any>;
}>();
</script>
