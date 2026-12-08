<template>
  <PageShell>
    <PageHeader />

    <!-- Question phase — three concrete tap-questions, tap-only (plan 21 §5). -->
    <template v-if="phase === 'questions'">
      <!-- Progress dots across the 3 questions -->
      <div class="flex justify-center gap-1.5 pt-[22px]" aria-hidden="true">
        <span
          v-for="n in QUESTION_COUNT"
          :key="n"
          class="h-1.5 rounded-[3px] transition-all duration-300"
          :class="n === step ? 'w-[22px] bg-uw-primary' : 'w-1.5 bg-uw-chip'"
        />
      </div>

      <QuestionStepHeader
        :question-number="step"
        :total="QUESTION_COUNT"
        :title="$t(currentQuestion.title)"
      />

      <OptionPills
        :options="currentQuestion.options"
        :model-value="answers[currentQuestion.key]"
        class="mt-8"
        @update:model-value="handlePick"
      />

      <StepActions
        :show-continue="isRevisit && answers[currentQuestion.key] !== ''"
        @back="handleBack"
        @continue="advance"
      />
    </template>

    <StateLoading v-else-if="phase === 'loading'" />

    <template v-else-if="phase === 'failed'">
      <StateMessage v-if="rateLimitMessage">{{ rateLimitMessage }}</StateMessage>
      <StateError v-else @retry="runGenerate" />
    </template>

    <!-- Done — the user chose "nu doen": the suggestion was saved and the accept logged. -->
    <SuggestionAccepted v-else-if="phase === 'doing'" @back="$router.push({ name: 'suggest' })" />

    <!-- Result — the single suggestion. -->
    <template v-else-if="phase === 'result' && suggestion">
      <!-- The same card as "Laat mijn lijst groeien" (one suggestion instead of
           three): play saves it AND does it now, plus only saves it. Keyed per
           generation so a fresh suggestion starts with fresh buttons. -->
      <div class="h-20" aria-hidden="true" />
      <h1 class="sr-only">{{ suggestion.title }}</h1>

      <SuggestionList
        :key="generation"
        :suggestions="[suggestion]"
        :save="save"
        class="px-6 pb-4 mt-2"
        @accept="handleAccept"
      />

      <div class="px-6 pb-8 flex justify-center">
        <IconButton
          data-test="regenerate"
          variant="ghost"
          :label="$t('quickSuggest.regenerate')"
          @click="runGenerate"
        >
          <RegenerateIcon :size="30" />
        </IconButton>
      </div>
    </template>
  </PageShell>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useSuggestFromAnswers, type QuickAnswers } from '../composables/useSuggestFromAnswers.js'
import { api } from '../api/client.js'
import { usePostActivityFeedback } from '../composables/usePostActivityFeedback.js'
import type { Activity } from '../types/activity.js'
import PageShell from '../components/PageShell.vue'
import PageHeader from '../components/PageHeader.vue'
import QuestionStepHeader from '../components/QuestionStepHeader.vue'
import OptionPills from '../components/OptionPills.vue'
import StepActions from '../components/StepActions.vue'
import StateLoading from '../components/StateLoading.vue'
import StateError from '../components/StateError.vue'
import StateMessage from '../components/StateMessage.vue'
import SuggestionAccepted from '../components/SuggestionAccepted.vue'
import SuggestionList from '../components/SuggestionList.vue'
import IconButton from '../components/IconButton.vue'
import RegenerateIcon from '../components/icons/RegenerateIcon.vue'

const { t } = useI18n()
const router = useRouter()
const { suggestion, failed, rateLimitMessage, generate, save } = useSuggestFromAnswers()

const QUESTION_COUNT = 3

// '' = unanswered, 'no_preference' = "maakt niet uit" (an explicit tap that
// skips the dimension). Both map to an omitted answer when calling the API.
type AnswerValue = '' | 'indoor' | 'outdoor' | 'alone' | 'with_others' | 'calm' | 'active' | 'no_preference'

const QUESTIONS = [
  {
    key: 'location' as const,
    title: 'quickSuggest.locationQuestion',
    options: [
      { value: 'indoor', label: 'quickSuggest.indoor' },
      { value: 'outdoor', label: 'quickSuggest.outdoor' },
      { value: 'no_preference', label: 'quickSuggest.noPreference' },
    ],
  },
  {
    key: 'social' as const,
    title: 'quickSuggest.socialQuestion',
    options: [
      { value: 'alone', label: 'quickSuggest.alone' },
      { value: 'with_others', label: 'quickSuggest.withOthers' },
      { value: 'no_preference', label: 'quickSuggest.noPreference' },
    ],
  },
  {
    key: 'energy' as const,
    title: 'quickSuggest.energyQuestion',
    options: [
      { value: 'calm', label: 'quickSuggest.calm' },
      { value: 'active', label: 'quickSuggest.active' },
      { value: 'no_preference', label: 'quickSuggest.noPreference' },
    ],
  },
]

type QuestionKey = (typeof QUESTIONS)[number]['key']

const phase = ref<'questions' | 'loading' | 'failed' | 'result' | 'doing'>('questions')
const step = ref(1)
const answers = ref<Record<QuestionKey, AnswerValue>>({ location: '', social: '', energy: '' })

// First-pass auto-advance: on a question already visited
// (back-navigation) a pick just updates the value and the user taps Volgende.
const visited = ref(new Set<number>())
const isRevisit = computed(() => visited.value.has(step.value))

const currentQuestion = computed(() => {
  const question = QUESTIONS[step.value - 1]!
  return {
    key: question.key,
    title: question.title,
    options: question.options.map((option) => ({ value: option.value, label: t(option.label) })),
  }
})

// Bumped on each generation so SuggestionList remounts with fresh buttons.
const generation = ref(0)

const { trackAccepted } = usePostActivityFeedback()

// "Nu doen" on the card: it is already saved, so log the accept (like the suggest
// page does) and remember the event so "klaar" on the confirmation can ask how
// it went. `mode` is a legacy-required field on usage_events; 'mode1' is the hub's.
function handleAccept(activity: Activity) {
  trackAccepted(
    activity,
    api<{ id: string }>('/usage-events', {
      method: 'POST',
      body: JSON.stringify({ activity_id: activity.id, action: 'accepted', mode: 'mode1' }),
    }),
  )
  phase.value = 'doing'
}

function handlePick(value: string) {
  answers.value[currentQuestion.value.key] = value as AnswerValue
  if (!isRevisit.value) advance()
}

function advance() {
  visited.value.add(step.value)
  if (step.value < QUESTION_COUNT) {
    step.value += 1
  } else {
    runGenerate()
  }
}

function handleBack() {
  if (step.value > 1) {
    step.value -= 1
  } else {
    // Q1 back leaves the flow → return to the hub by name, never history-based
    // (a cold-launched standalone PWA can trap on history.back()).
    router.push({ name: 'suggest' })
  }
}

// Map internal answer values to the API payload, dropping unanswered and
// "maakt niet uit" dimensions so the prompt treats them as no-preference.
function toPayload(): QuickAnswers {
  const payload: QuickAnswers = {}
  const { location, social, energy } = answers.value
  if (location === 'indoor' || location === 'outdoor') payload.location = location
  if (social === 'alone' || social === 'with_others') payload.social = social
  if (energy === 'calm' || energy === 'active') payload.energy = energy
  return payload
}

// Titles shown so far this visit, so "Andere suggestie" asks for something new
// rather than getting the same activity back from the same answers + history.
const seen = ref<string[]>([])

async function runGenerate() {
  // Remember the suggestion currently on screen before we replace it.
  const shown = suggestion.value?.title
  if (shown && !seen.value.includes(shown)) seen.value.push(shown)

  phase.value = 'loading'
  generation.value++
  await generate(toPayload(), seen.value)
  if (failed.value) {
    phase.value = 'failed'
  } else {
    phase.value = 'result'
  }
}
</script>
