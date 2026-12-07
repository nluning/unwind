<template>
  <div
    ref="filterRef"
    class="uw-corner-filter"
  >
    <button
      ref="filterBtnRef"
      class="uw-menu-btn"
      :style="
        isFiltering
          ? { background: 'var(--uw-primary)', color: 'var(--uw-primary-fg)' }
          : undefined
      "
      :aria-label="$t('filter.label')"
      :aria-expanded="open"
      @click="open = !open"
    >
      <FilterIcon />
    </button>

    <div
      v-if="open"
      class="absolute right-0 top-[calc(100%+8px)] w-72 rounded-xl pt-5 pb-3 px-4 overflow-hidden backdrop-blur-[8px]"
      :style="{
        background: 'var(--uw-card, rgba(255,255,255,0.95))',
        boxShadow: '0 10px 30px rgba(0,0,0,0.14), 0 2px 6px rgba(0,0,0,0.06)',
      }"
    >
      <div v-if="isFiltering" class="flex justify-end -mt-2 mb-1">
        <IconButton
          :label="$t('filter.clear')"
          variant="ghost"
          @click="clearFilters"
        >
          <ClearFiltersIcon />
        </IconButton>
      </div>

      <section>
        <p class="text-xs text-uw-ink-mute mb-2">{{ $t('filter.stress') }}</p>
        <StressLevelPicker v-model="stressLevel" clearable :show-end-labels="false" />
      </section>

      <div class="h-px bg-uw-border-soft my-4" />

      <section>
        <p class="text-xs text-uw-ink-mute mb-2">{{ $t('filter.categories') }}</p>
        <div class="flex flex-wrap gap-2">
          <!-- Icon only: the name lives in the aria-label. -->
          <ToggleButton
            v-for="category in categories"
            :key="category"
            size="icon"
            :aria-label="$t(`categories.${category}`)"
            :selected="selectedCategories.includes(category)"
            @click="toggleCategory(category)"
          >
            <component :is="categoryIcons[category]" :size="20" aria-hidden="true" />
          </ToggleButton>
        </div>
      </section>

      <div class="mt-3 flex justify-end">
        <IconButton :label="$t('filter.done')" variant="primary" @click="closeFilters">
          <CheckIcon />
        </IconButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { CATEGORY_ID_MAP } from '../composables/useActivities.js'
import {
  suggestFilterStressState,
  suggestFilterCategoriesState,
} from '../composables/useSuggestionFlow.js'
import StressLevelPicker from './StressLevelPicker.vue'
import ToggleButton from './ToggleButton.vue'
import IconButton from './IconButton.vue'
import CheckIcon from './icons/CheckIcon.vue'
import ClearFiltersIcon from './icons/ClearFiltersIcon.vue'
import { categoryIcons } from './categoryIcons.js'
import FilterIcon from './icons/FilterIcon.vue'

const categories = Object.keys(CATEGORY_ID_MAP)

const stressLevel = suggestFilterStressState
const selectedCategories = suggestFilterCategoriesState

const isFiltering = computed(
  () => stressLevel.value !== null || selectedCategories.value.length > 0
)

const open = ref(false)
const filterRef = ref<HTMLElement | null>(null)
const filterBtnRef = ref<HTMLElement | null>(null)

function toggleCategory(category: string) {
  if (selectedCategories.value.includes(category)) {
    selectedCategories.value = selectedCategories.value.filter(
      (entry) => entry !== category
    )
  } else {
    selectedCategories.value = [...selectedCategories.value, category]
  }
}

function clearFilters() {
  stressLevel.value = null
  selectedCategories.value = []
}

function closeFilters() {
  open.value = false
  filterBtnRef.value?.focus()
}

function handleClickOutside(event: MouseEvent) {
  if (filterRef.value && !filterRef.value.contains(event.target as Node)) {
    open.value = false
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) closeFilters()
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
  document.removeEventListener('keydown', handleKeydown)
})
</script>
