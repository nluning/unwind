<template>
  <div class="flex justify-between items-center">
    <button
      v-for="level in LEVELS"
      :key="level"
      type="button"
      class="w-12 h-12 rounded-full border border-uw-border bg-transparent text-uw-ink inline-flex items-center justify-center p-0 cursor-pointer transition-colors hover:bg-uw-chip"
      :class="{
        'bg-uw-primary text-uw-primary-fg border-transparent': isSelected(level),
      }"
      :aria-pressed="isSelected(level)"
      :aria-label="$t('stress.level', { n: level })"
      @click="toggle(level)"
    >
      <!-- Selected = primary fill AND a heavier stroke, so the state never
           rests on colour alone (same as StressLevelPicker). -->
      <StressWaveIcon
        :level="level"
        :size="30"
        :stroke-width="isSelected(level) ? 2.6 : 2"
      />
    </button>
  </div>
</template>

<script setup lang="ts">
import StressWaveIcon from './icons/StressWaveIcon.vue'

const LEVELS = [1, 2, 3, 4, 5] as const

// A range of stress levels (min..max), all selected by default. The range stays
// one unbroken stretch, matching how an activity stores it, and never empty.
const props = defineProps<{ min: number; max: number }>()

const emit = defineEmits<{
  'update:min': [value: number]
  'update:max': [value: number]
}>()

function isSelected(level: number) {
  return level >= props.min && level <= props.max
}

function toggle(level: number) {
  const { min, max } = props
  let nextMin = min
  let nextMax = max

  if (level < min) nextMin = level // outside: stretch the range to it
  else if (level > max) nextMax = level
  else if (min === max) return // the only level left stays selected
  else if (level === min) nextMin = min + 1 // an end: drop it
  else if (level === max) nextMax = max - 1
  else nextMin = nextMax = level // inside: narrow down to just this level

  emit('update:min', nextMin)
  emit('update:max', nextMax)
}
</script>
