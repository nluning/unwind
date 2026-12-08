<template>
  <div v-if="hasChips" class="uw-chips" :class="{ '!px-0 !pt-1': flush }">
    <span v-if="showDuration" class="uw-chip inline-flex items-center gap-1.5">
      <LaterIcon :size="16" aria-hidden="true" />
      {{ $t('activity.duration', { minutes: duration }) }}
    </span>

    <!-- Icon only, name for screen readers; no icon (unknown category) shows the name. -->
    <span
      v-for="category in visibleCategories"
      :key="category"
      class="uw-chip inline-flex items-center"
    >
      <component
        :is="categoryIcons[category]"
        v-if="categoryIcons[category]"
        :size="16"
        aria-hidden="true"
      />
      <span :class="{ 'sr-only': categoryIcons[category] }">
        {{ $t(`categories.${category}`, category) }}
      </span>
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import LaterIcon from './icons/LaterIcon.vue'
import { categoryIcons } from './categoryIcons.js'
import { useDisplayPreferences } from '../composables/useDisplayPreferences.js'

// `flush` drops the page-edge padding for use inside a card.
const props = withDefaults(
  defineProps<{ duration: number; categories?: string[]; flush?: boolean }>(),
  { categories: () => [], flush: false },
)

// Both pills are opt-in (ADR-013); with neither shown the wrapper disappears
// too, so no empty padded row is left behind.
const { showDuration, showCategories } = useDisplayPreferences()
const visibleCategories = computed(() => (showCategories.value ? props.categories : []))
const hasChips = computed(() => showDuration.value || visibleCategories.value.length > 0)
</script>
