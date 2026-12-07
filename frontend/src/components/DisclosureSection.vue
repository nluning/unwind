<template>
  <div class="border-0 border-b border-solid border-uw-border-soft pb-2">
    <button
      type="button"
      class="flex items-center justify-between gap-3 w-full min-h-11 p-0 bg-transparent border-0 cursor-pointer text-sm text-uw-ink-soft text-left transition-colors hover:text-uw-ink"
      :aria-expanded="open"
      @click="open = !open"
    >
      <span>{{ label }}</span>
      <ChevronUpIcon v-if="open" :size="22" :stroke-width="1.8" aria-hidden="true" />
      <ChevronDownIcon v-else :size="22" :stroke-width="1.8" aria-hidden="true" />
    </button>

    <!-- v-show, not v-if: the content stays mounted (inputs keep their state)
         but display:none keeps it out of the tab order and away from screen readers. -->
    <div v-show="open" class="pt-2 pb-1">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import ChevronUpIcon from './icons/ChevronUpIcon.vue'
import ChevronDownIcon from './icons/ChevronDownIcon.vue'

// A tappable row that shows or hides its content. `defaultOpen` is only read
// once, so the caller can start it open when there is already something in it.
const props = withDefaults(
  defineProps<{ label: string; defaultOpen?: boolean }>(),
  { defaultOpen: false },
)

const open = ref(props.defaultOpen)
</script>
