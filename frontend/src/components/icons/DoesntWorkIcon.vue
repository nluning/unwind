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
    <g transform="translate(0 24) scale(1 -1)">
    <rect x="3.5" y="10.5" width="3.5" height="9" rx="1"/>
    <path d="M7 10.5l3.6-6.2a1.6 1.6 0 0 1 2.9 1.2L12.8 9.5h5.2a2 2 0 0 1 2 2.3l-1.1 6.2a2 2 0 0 1-2 1.5H7"/>
    </g>
  </svg>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{ size?: number | string; strokeWidth?: number | string }>(),
  { size: 24, strokeWidth: 1.8 },
)
</script>
