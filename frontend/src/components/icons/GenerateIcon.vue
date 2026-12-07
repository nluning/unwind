<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M12 20v-7.5"/>
    <path d="M12 12.5C12 9 9.5 6.5 5.5 6.5 5.5 10.5 8 12.5 12 12.5z"/>
    <path d="M12 15c0-3.5 2.5-6 6.5-6 0 4-2.5 6-6.5 6z"/>
    <path d="M8 20h8"/>
  </svg>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{ size?: number | string; strokeWidth?: number | string }>(),
  { size: 24, strokeWidth: 1.8 },
)
</script>
