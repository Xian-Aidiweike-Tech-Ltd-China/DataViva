<template>
  <img :src="src" :alt="alt" :style="style" />
</template>

<script setup lang="ts">
defineProps<{
  src?: string;
  alt?: string;
  style?: Record<string, any>;
}>();
</script>
