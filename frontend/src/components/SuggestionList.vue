<template>
  <ul class="flex flex-col gap-3">
    <li
      v-for="(suggestion, index) in suggestions"
      :key="index"
      class="rounded-xl border border-uw-border-soft bg-uw-chip p-4 flex flex-col gap-2"
    >
      <h3 class="font-serif text-lg text-uw-ink leading-snug">
        {{ suggestion.title }}
      </h3>

      <p
        v-if="suggestion.description"
        class="text-sm text-uw-ink-soft"
      >
        {{ suggestion.description }}
      </p>

      <ActivityChips
        :duration="suggestion.duration_minutes"
        :categories="suggestion.category ? [suggestion.category] : []"
        flush
      />

      <!-- Two ways to take a suggestion: do it now (saves it AND accepts it) or
           only save it. Both save first, so the activity always ends up in the list. -->
      <div class="flex justify-between items-center mt-1 min-h-[44px]">
        <IconButton
          v-if="!done.has(index)"
          variant="primary"
          :label="$t('suggestFromList.doNow')"
          :disabled="saving === index"
          data-test="do-now"
          @click="handleDoNow(index, suggestion)"
        >
          <DoNowIcon />
        </IconButton>
        <span v-else />

        <IconButton
          v-if="!saved.has(index)"
          :label="$t('suggestFromList.add')"
          :disabled="saving === index"
          data-test="save"
          @click="handleSave(index, suggestion)"
        >
          <PlusIcon />
        </IconButton>
        <span
          v-else
          class="inline-flex items-center justify-center w-11 h-11 text-uw-primary"
        >
          <CheckIcon aria-hidden="true" />
          <span class="sr-only">{{ $t('suggestFromList.added') }}</span>
        </span>
      </div>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { Activity } from '../types/activity.js'
import type { AiActivity } from '../utils/parseActivity.js'
import ActivityChips from './ActivityChips.vue'
import CheckIcon from './icons/CheckIcon.vue'
import DoNowIcon from './icons/DoNowIcon.vue'
import PlusIcon from './icons/PlusIcon.vue'
import IconButton from './IconButton.vue'

const props = defineProps<{
  suggestions: AiActivity[]
  // Persists the chosen suggestion and returns the created activity. Owned by
  // the caller (the suggest-from-list composable) so this stays presentational.
  save: (activity: AiActivity) => Promise<Activity>
}>()

// The user chose "nu doen": the suggestion is saved and the page moves on to the
// "tot zo" confirmation. The page logs the accept; this only reports it.
const emit = defineEmits<{ accept: [activity: Activity] }>()

// index → the activity row created when it was added (we need its id for "Doen").
const saved = ref<Map<number, Activity>>(new Map())
const saving = ref<number | null>(null)
const done = ref<Set<number>>(new Set())

// Saves once; asking again for an index that is already saved returns its row.
// Null when saving failed — the buttons stay so the user can retry.
async function ensureSaved(index: number, activity: AiActivity): Promise<Activity | null> {
  const existing = saved.value.get(index)
  if (existing) return existing

  saving.value = index
  try {
    const created = await props.save(activity)
    saved.value = new Map([...saved.value, [index, created]])
    return created
  } catch {
    return null
  } finally {
    saving.value = null
  }
}

async function handleSave(index: number, activity: AiActivity) {
  await ensureSaved(index, activity)
}

async function handleDoNow(index: number, activity: AiActivity) {
  const created = await ensureSaved(index, activity)
  if (!created) return
  done.value = new Set([...done.value, index])
  emit('accept', created)
}
</script>
