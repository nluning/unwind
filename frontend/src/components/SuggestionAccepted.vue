<template>
  <div class="flex-1 flex flex-col">
    <div class="flex-1 flex flex-col items-center justify-center px-6 text-center">
      <p class="text-2xl font-serif text-uw-primary">
        {{ $t('suggest.accepted') }}
      </p>
    </div>

    <div class="uw-actions mb-12">
      <!-- Same back button as StepActions: ghost icon, name in the aria-label. -->
      <IconButton
        :label="$t('nav.back')"
        variant="ghost"
        data-test="back"
        @click="$emit('back')"
      >
        <BackIcon :size="22" />
      </IconButton>

      <!-- "Klaar": the user says they've done it, so ask how it went right away
           instead of waiting for the next app open. -->
      <IconButton
        v-if="canFinish"
        :label="$t('suggest.done')"
        variant="primary"
        data-test="done"
        @click="openForLastAccepted"
      >
        <DoneIcon />
      </IconButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import BackIcon from './icons/BackIcon.vue'
import DoneIcon from './icons/DoneIcon.vue'
import IconButton from './IconButton.vue'
import { usePostActivityFeedback } from '../composables/usePostActivityFeedback.js'

defineEmits<{
  back: []
}>()

const { canFinish, openForLastAccepted } = usePostActivityFeedback()
</script>
