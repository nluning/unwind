<template>
  <div class="uw-chips" :class="{ '!px-0 !pt-1': flush }">
    <span class="uw-chip inline-flex items-center gap-1.5">
      <LaterIcon :size="16" aria-hidden="true" />
      {{ $t('activity.duration', { minutes: duration }) }}
    </span>

    <!-- Category: the icon alone; its name stays for screen readers. An unknown
         category (no icon) falls back to the written name. -->
    <span v-if="category" class="uw-chip inline-flex items-center">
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
import LaterIcon from './icons/LaterIcon.vue'
import { categoryIcons } from './categoryIcons.js'

// The pills under a suggestion: how long it takes, and (when known) its category.
// `flush` drops the page-edge padding for use inside a card.
withDefaults(
  defineProps<{ duration: number; category?: string; flush?: boolean }>(),
  { category: undefined, flush: false },
)
</script>
