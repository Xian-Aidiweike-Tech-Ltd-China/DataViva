<template>
  <div :style="style">
    <slot :now="now" :is-day="isDay" :text="text">
      {{ text }}
    </slot>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';

const props = defineProps<{
  format?: 'datetime' | 'date' | 'time';
  locale?: string;
  intervalMs?: number;
  dayStartHour?: number;
  nightStartHour?: number;
  style?: Record<string, any>;
}>();

const now = ref(new Date());
let timer: number | null = null;

onMounted(() => {
  const ms = props.intervalMs ?? 1000;
  timer = window.setInterval(() => {
    now.value = new Date();
  }, ms);
});

onUnmounted(() => {
  if (timer !== null) window.clearInterval(timer);
});

const isDay = computed(() => {
  const hour = now.value.getHours();
  const dayStart = props.dayStartHour ?? 6;
  const nightStart = props.nightStartHour ?? 18;
  return hour >= dayStart && hour < nightStart;
});

const text = computed(() => {
  const locale = props.locale;
  const fmt = props.format ?? 'datetime';
  if (fmt === 'date') {
    return now.value.toLocaleDateString(locale);
  }
  if (fmt === 'time') {
    return now.value.toLocaleTimeString(locale);
  }
  return `${now.value.toLocaleDateString(locale)} ${now.value.toLocaleTimeString(locale)}`;
});

const style = computed(() => props.style);
</script>
