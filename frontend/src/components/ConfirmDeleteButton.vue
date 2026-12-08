<template>
  <IconButton
    v-if="icon && !confirming"
    :label="label"
    variant="ghost"
    @click="handleClick"
  >
    <TrashIcon :size="22" />
  </IconButton>
  <button
    v-else
    type="button"
    class="confirm-button"
    :class="{
      'is-confirming': confirming,
      'is-tall': icon,
      'inline-flex items-center gap-2': leadingIcon,
    }"
    @click="handleClick"
  >
    <TrashIcon v-if="leadingIcon && !confirming" :size="18" />
    {{ confirming ? confirmLabel : label }}
  </button>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import IconButton from './IconButton.vue'
import TrashIcon from './icons/TrashIcon.vue'

// "icon": rest as a trash icon (label becomes the aria-label); once armed it
// switches to the written confirm label so the destructive tap is never blind.
// "leadingIcon": keep the text button, with a small trash icon before the label.
withDefaults(
  defineProps<{
    label: string
    confirmLabel: string
    icon?: boolean
    leadingIcon?: boolean
  }>(),
  { icon: false, leadingIcon: false },
)

const emit = defineEmits<{ confirm: [] }>()

const confirming = ref(false)

function handleClick() {
  if (confirming.value) {
    emit('confirm')
    confirming.value = false
  } else {
    confirming.value = true
  }
}
</script>

<style scoped>
.confirm-button {
  color: var(--uw-ink-mute);
  transition: color 0.15s ease, opacity 0.15s ease;
}
.confirm-button:hover {
  color: var(--uw-danger, #b4412a);
}
/* Icon mode has no caller-supplied .uw-text-button, so reset the native
   button chrome here (border, background) and keep a 44px target. */
.confirm-button.is-tall {
  min-height: 44px;
  padding: 0 12px;
  border: 0;
  background: transparent;
  font-size: 14px;
  font-family: inherit;
  cursor: pointer;
}
.confirm-button.is-confirming {
  color: var(--uw-danger, #b4412a);
  font-weight: 600;
}
.confirm-button.is-confirming:hover {
  color: var(--uw-danger, #b4412a);
  opacity: 0.8;
}
</style>
