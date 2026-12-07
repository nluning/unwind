<template>
  <div>
    <div class="flex justify-between items-center">
      <button
        v-for="level in LEVELS"
        :key="level"
        class="w-12 h-12 rounded-full border border-uw-border bg-transparent text-uw-ink inline-flex items-center justify-center p-0 cursor-pointer transition-colors hover:bg-uw-chip"
        :class="{
          'bg-uw-primary text-uw-primary-fg border-transparent':
            modelValue === level,
        }"
        :aria-pressed="modelValue === level"
        :aria-label="$t('stress.level', { n: level })"
        @click="select(level)"
      >
        <!-- Selected = primary fill AND a heavier stroke, so the state never
             rests on colour alone. The number lives in the aria-label. -->
        <StressWaveIcon
          :level="level"
          :size="30"
          :stroke-width="modelValue === level ? 2.6 : 2"
        />
      </button>
    </div>
    <div
      v-if="showEndLabels"
      class="flex justify-between mt-3 text-xs text-uw-ink-mute"
    >
      <span>{{ $t('stress.low') }}</span>
      <span>{{ $t('stress.high') }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import StressWaveIcon from './icons/StressWaveIcon.vue'

const LEVELS = [1, 2, 3, 4, 5] as const

const props = withDefaults(
  defineProps<{
    modelValue: number | null
    // When set, tapping the selected level clears it back to null.
    clearable?: boolean
    // The "heel gestrest" / "heel gespannen" captions under the waves.
    showEndLabels?: boolean
  }>(),
  { clearable: false, showEndLabels: true },
)

const emit = defineEmits<{ 'update:modelValue': [value: number | null] }>()

function select(level: number) {
  if (props.clearable && props.modelValue === level) {
    emit('update:modelValue', null)
  } else {
    emit('update:modelValue', level)
  }
}
</script>
