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
    <path d="M12 5.5C10.7 4.2 7.5 4.5 7 7c-2 .3-3 2.5-2 4.2-1.2 1.6-.4 3.8 1.5 4.3.3 2 2.5 3.3 5.5 2.5"/>
    <path d="M12 5.5c1.3-1.3 4.5-1 5 1.5 2 .3 3 2.5 2 4.2 1.2 1.6.4 3.8-1.5 4.3-.3 2-2.5 3.3-5.5 2.5"/>
    <path d="M12 5.5v13"/>
  </svg>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{ size?: number | string; strokeWidth?: number | string }>(),
  { size: 18, strokeWidth: 1.8 },
)
</script>
