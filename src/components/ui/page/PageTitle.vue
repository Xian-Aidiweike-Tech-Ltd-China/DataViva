<template>
  <h1 :style="style">
    <slot>{{ text }}</slot>
  </h1>
</template>

<script setup lang="ts">
defineProps<{
  text?: string;
  style?: Record<string, any>;
}>();
</script>
