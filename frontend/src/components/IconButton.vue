<template>
  <button
    type="button"
    class="uw-icon-button"
    :class="`uw-icon-button--${variant}`"
    :aria-label="label"
    :disabled="disabled"
    @click="emit('click')"
  >
    <slot />
  </button>
</template>

<script setup lang="ts">
// Icon-only action. `label` is required (it becomes the aria-label) so a
// pictogram never ships without a name for screen readers. Pass the icon in
// the default slot; icons are aria-hidden themselves.
withDefaults(
  defineProps<{
    label: string
    variant?: 'soft' | 'primary' | 'ghost'
    disabled?: boolean
  }>(),
  { variant: 'soft', disabled: false },
)

const emit = defineEmits<{ click: [] }>()
</script>
