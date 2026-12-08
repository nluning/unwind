<template>
  <div class="mt-auto mb-12 px-[22px] flex items-center justify-between">
    <IconButton
      :label="$t('steps.back')"
      variant="ghost"
      data-test="back"
      @click="$emit('back')"
    >
      <BackIcon :size="22" />
    </IconButton>
    <button
      v-if="showContinue"
      class="uw-actions__primary"
      data-test="continue"
      @click="$emit('continue')"
    >
      {{ $t('steps.continue') }}
      <span class="uw-badge">
        <ForwardIcon />
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
import ForwardIcon from './icons/ForwardIcon.vue'
import BackIcon from './icons/BackIcon.vue'
import IconButton from './IconButton.vue'

defineProps<{
  showContinue: boolean
}>()

defineEmits<{
  back: []
  continue: []
}>()
</script>
