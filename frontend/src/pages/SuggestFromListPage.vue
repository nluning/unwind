<template>
  <PageShell>
    <PageHeader />

    <!-- "Nu doen" was chosen on a suggestion: the same calm confirmation as the
         other flows. The list below stays mounted (just hidden), so going back
         returns to the other suggestions without another AI call. -->
    <SuggestionAccepted v-if="accepted" @back="accepted = false" />

    <div v-show="!accepted" class="flex-1 flex flex-col">
    <!-- No visible title, but the space it took stays; screen readers keep it. -->
    <h1 class="sr-only">{{ $t('suggestFromList.heading') }}</h1>
    <div class="h-20" aria-hidden="true" />

    <!-- Intro — explicit generate, so navigating here never auto-spends a call. -->
    <template v-if="!hasResult && !loading && !failed">
      <p class="uw-body">{{ $t('suggestFromList.intro') }}</p>
      <div class="mt-auto mb-12 px-[22px] flex justify-end">
        <IconButton
          data-test="generate"
          variant="primary"
          :label="$t('suggestFromList.generate')"
          @click="handleGenerate"
        >
          <ForwardIcon />
        </IconButton>
      </div>
    </template>

    <StateLoading v-else-if="loading" />

    <template v-else-if="failed">
      <StateMessage v-if="rateLimitMessage">{{ rateLimitMessage }}</StateMessage>
      <StateError v-else @retry="handleGenerate" />
    </template>

    <template v-else>
      <SuggestionList
        :key="generation"
        :suggestions="suggestions"
        :save="save"
        class="px-6 pb-4 mt-2"
        @accept="handleAccept"
      />

      <div class="px-6 pb-8 flex justify-center">
        <IconButton
          data-test="regenerate"
          variant="ghost"
          :label="$t('suggestFromList.regenerate')"
          @click="handleGenerate"
        >
          <RegenerateIcon :size="30" />
        </IconButton>
      </div>
    </template>
    </div>
  </PageShell>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { api } from '../api/client.js'
import { usePostActivityFeedback } from '../composables/usePostActivityFeedback.js'
import type { Activity } from '../types/activity.js'
import { useSuggestFromList } from '../composables/useSuggestFromList.js'
import PageShell from '../components/PageShell.vue'
import PageHeader from '../components/PageHeader.vue'
import StateLoading from '../components/StateLoading.vue'
import StateError from '../components/StateError.vue'
import StateMessage from '../components/StateMessage.vue'
import IconButton from '../components/IconButton.vue'
import SuggestionList from '../components/SuggestionList.vue'
import SuggestionAccepted from '../components/SuggestionAccepted.vue'
import ForwardIcon from '../components/icons/ForwardIcon.vue'
import RegenerateIcon from '../components/icons/RegenerateIcon.vue'

const { suggestions, loading, failed, rateLimitMessage, generate, save } = useSuggestFromList()

const hasResult = computed(() => suggestions.value.length > 0)

const { trackAccepted, answered } = usePostActivityFeedback()

// True while the "tot zo" confirmation is showing after "nu doen".
const accepted = ref(false)

// Log the accept the way the suggest page does, and remember the event so the
// "klaar" button on the confirmation can ask how it went. `mode` is a
// legacy-required field on usage_events; 'mode1' is the hub's value.
function handleAccept(activity: Activity) {
  trackAccepted(
    activity,
    api<{ id: string }>('/usage-events', {
      method: 'POST',
      body: JSON.stringify({ activity_id: activity.id, action: 'accepted', mode: 'mode1' }),
    }),
  )
  accepted.value = true
}

// Answering "hoe voel je je nu?" means the activity is done: leave the
// confirmation, like the suggest page moves on to its next suggestion.
watch(answered, () => {
  accepted.value = false
})

// Bumped on each generation so SuggestionList remounts with fresh save markers —
// a new batch reuses the same indices but they point at different activities.
const generation = ref(0)

async function handleGenerate() {
  generation.value++
  await generate()
}
</script>
