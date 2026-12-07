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
    <path d="M9.25 17.5h5.5M10 20.5h4"/>
    <path d="M9.25 15.5c0-1.6-.9-2.4-1.8-3.4A5.75 5.75 0 1 1 18.5 8.5c0 1.4-.5 2.6-1.4 3.6-.9 1-1.85 1.8-1.85 3.4"/>
  </svg>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{ size?: number | string; strokeWidth?: number | string }>(),
  { size: 24, strokeWidth: 1.8 },
)
</script>
