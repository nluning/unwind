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
    <path d="M19.50 12.00A7.5 7.5 0 1 1 16.30 5.86"/>
    <path d="M15.49 2.35L16.30 5.86L12.73 6.30"/>
    <circle cx="8.75" cy="12" r="1.05" fill="currentColor" stroke="none"/>
    <circle cx="12" cy="12" r="1.05" fill="currentColor" stroke="none"/>
    <circle cx="15.25" cy="12" r="1.05" fill="currentColor" stroke="none"/>
  </svg>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{ size?: number | string; strokeWidth?: number | string }>(),
  { size: 24, strokeWidth: 1.8 },
)
</script>
