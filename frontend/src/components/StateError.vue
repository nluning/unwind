<template>
  <div
    class="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center"
  >
    <p class="text-sm text-uw-ink-mute">
      <slot>{{ $t('suggest.error') }}</slot>
    </p>
    <IconButton :label="$t('suggest.retry')" @click="emit('retry')">
      <RetryIcon />
    </IconButton>
  </div>
</template>

<script setup lang="ts">
import IconButton from './IconButton.vue'
import RetryIcon from './icons/RetryIcon.vue'

const emit = defineEmits<{ retry: [] }>()
</script>
