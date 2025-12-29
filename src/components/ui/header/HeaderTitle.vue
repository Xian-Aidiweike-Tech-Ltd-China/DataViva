<template>
  <h2 :style="style">
    <slot>{{ text }}</slot>
  </h2>
</template>

<script setup lang="ts">
defineProps<{
  text?: string;
  style?: Record<string, any>;
}>();
</script>
