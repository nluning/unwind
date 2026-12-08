<template>
  <button
    type="button"
    class="rounded-full border cursor-pointer transition-colors"
    :class="[
      sizeClasses,
      selected
        ? 'bg-uw-primary text-uw-primary-fg border-transparent'
        : 'bg-transparent text-uw-ink border-uw-border',
    ]"
    :aria-pressed="selected"
    @click="emit('click')"
  >
    <slot />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{ selected?: boolean; size?: 'sm' | 'md' | 'icon' }>(),
  { selected: false, size: 'md' },
)

const emit = defineEmits<{ click: [] }>()

// 'icon' is a 44px round target for an icon-only toggle (give it an aria-label).
const SIZE_CLASSES = {
  sm: 'px-3.5 py-2 text-sm',
  md: 'px-3.5 py-2.5 text-[13.5px] font-medium',
  icon: 'w-11 h-11 p-0 inline-flex items-center justify-center',
} as const

const sizeClasses = computed(() => SIZE_CLASSES[props.size])
</script>
