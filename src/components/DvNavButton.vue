<template>
  <button
    v-bind="$attrs"
    class="dv-nav-button"
    :class="[
      type ? `dv-nav-button--${type}` : null,
      size ? `dv-nav-button--${size}` : null,
      {
        'dv-nav-button--round': round,
        'dv-nav-button--circle': circle,
        'dv-nav-button--dashed': dashed,
        'dv-nav-button--text': text,
      },
    ]"
    :disabled="disabled"
    type="button"
    @click="onClick"
  >
    <slot />
  </button>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false });

withDefaults(
  defineProps<{
    type?: any;
    size?: any;
    round?: boolean;
    circle?: boolean;
    dashed?: boolean;
    text?: boolean;
    disabled?: boolean;
  }>(),
  {
    round: false,
    circle: false,
    dashed: false,
    text: false,
    disabled: false,
  }
);

const emit = defineEmits<{
  (e: 'click', evt: MouseEvent): void;
}>();

const onClick = (evt: MouseEvent) => {
  emit('click', evt);
};
</script>

<style scoped>
.dv-nav-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  background: transparent;
  border: 1px solid transparent;
  padding: 0;
  color: inherit;
  font: inherit;
  line-height: 1;
}

.dv-nav-button:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.dv-nav-button--round {
  border-radius: 9999px;
}

.dv-nav-button--circle {
  border-radius: 9999px;
  padding: 0;
}

.dv-nav-button--dashed {
  border-style: dashed;
}

.dv-nav-button--text {
  border-color: transparent;
}
</style>
