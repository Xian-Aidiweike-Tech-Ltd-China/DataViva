<template>
  <p :style="style">
    <slot>{{ text }}</slot>
  </p>
</template>

<script setup lang="ts">
defineProps<{
  text?: string;
  style?: Record<string, any>;
}>();
</script>
