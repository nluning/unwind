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
    <circle cx="5.5" cy="7" r="1.1" fill="currentColor" stroke="none"/>
    <circle cx="5.5" cy="12" r="1.1" fill="currentColor" stroke="none"/>
    <circle cx="5.5" cy="17" r="1.1" fill="currentColor" stroke="none"/>
    <path d="M9.5 7h10M9.5 12h10M9.5 17h7"/>
  </svg>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{ size?: number | string; strokeWidth?: number | string }>(),
  { size: 24, strokeWidth: 1.8 },
)
</script>
