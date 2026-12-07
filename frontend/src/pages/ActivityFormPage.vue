<template>
  <PageShell>
    <PageHeader />
    <h1 class="uw-prompt m-0">{{ $t(headingKey) }}</h1>

    <StateLoading v-if="!ready" />

    <form
      v-else
      class="flex-1 flex flex-col gap-4 px-6 pt-6 pb-6"
      @submit.prevent="handleSave"
    >
      <TextField
        v-model="form.title"
        :label="$t('activitiesList.form.title')"
        label-hidden
        :placeholder="$t('activitiesList.form.title')"
        required
      />

      <DisclosureSection
        :label="$t('activitiesList.form.description')"
        :default-open="form.description !== ''"
      >
        <TextField
          v-model="form.description"
          :label="$t('activitiesList.form.description')"
          label-hidden
          multiline
        />
      </DisclosureSection>

      <!-- Starts at 15, so it only opens by itself when editing a different value. -->
      <DisclosureSection
        :label="$t('activitiesList.form.duration')"
        :default-open="form.suggested_duration !== DEFAULT_DURATION"
      >
        <TextField
          v-model.number="form.suggested_duration"
          :label="$t('activitiesList.form.duration')"
          label-hidden
          type="number"
          min="1"
          max="240"
          inputmode="numeric"
          required
        />
      </DisclosureSection>

      <DisclosureSection
        :label="$t('activitiesList.form.stressTitle')"
        :default-open="form.min_stress_level !== 1 || form.max_stress_level !== 5"
      >
        <p class="text-xs text-uw-ink-mute mb-2">{{ $t('activitiesList.form.stressSuitable') }}</p>
        <StressRangePicker
          v-model:min="form.min_stress_level"
          v-model:max="form.max_stress_level"
        />
      </DisclosureSection>

      <DisclosureSection
        :label="$t('activitiesList.form.categories')"
        :default-open="form.category_ids.length > 0"
      >
        <div class="flex flex-wrap gap-2">
          <!-- Icon only: the name lives in the aria-label. -->
          <ToggleButton
            v-for="(categoryId, categoryName) in CATEGORY_ID_MAP"
            :key="categoryId"
            size="icon"
            :aria-label="$t(`categories.${categoryName}`)"
            :selected="form.category_ids.includes(categoryId)"
            @click="toggleCategory(categoryId)"
          >
            <component :is="categoryIcons[categoryName]" :size="20" aria-hidden="true" />
          </ToggleButton>
        </div>
      </DisclosureSection>

      <p
        v-if="formError"
        class="text-sm"
        :style="{ color: 'var(--uw-danger, #b4412a)' }"
      >
        {{ $t(formError) }}
      </p>

      <div class="mt-auto flex items-center justify-between gap-4">
        <IconButton
          :label="$t('activitiesList.cancelButton')"
          variant="ghost"
          :disabled="saving"
          data-test="cancel"
          @click="goToList"
        >
          <CloseIcon :size="22" />
        </IconButton>
        <!-- IconButton is type="button"; Enter in a field still submits the form. -->
        <IconButton
          :label="$t('activitiesList.saveButton')"
          variant="primary"
          :disabled="saving"
          data-test="save"
          @click="handleSave"
        >
          <CheckIcon />
        </IconButton>
      </div>
    </form>
  </PageShell>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NetworkError } from '../api/client.js'
import {
  useActivities,
  CATEGORY_ID_MAP,
  type CreateActivityPayload,
} from '../composables/useActivities.js'
import PageShell from '../components/PageShell.vue'
import PageHeader from '../components/PageHeader.vue'
import TextField from '../components/TextField.vue'
import ToggleButton from '../components/ToggleButton.vue'
import StateLoading from '../components/StateLoading.vue'
import IconButton from '../components/IconButton.vue'
import DisclosureSection from '../components/DisclosureSection.vue'
import StressRangePicker from '../components/StressRangePicker.vue'
import CloseIcon from '../components/icons/CloseIcon.vue'
import CheckIcon from '../components/icons/CheckIcon.vue'
import { categoryIcons } from '../components/categoryIcons.js'

const route = useRoute()
const router = useRouter()

const {
  activities,
  loaded,
  fetchActivities,
  createActivity,
  updateActivity,
} = useActivities()

// Edit mode when the route carries an :id param; create mode otherwise.
const activityId = computed(() =>
  typeof route.params.id === 'string' ? route.params.id : null
)
const headingKey = computed(() =>
  activityId.value ? 'activitiesList.editHeading' : 'activitiesList.newButton'
)

const ready = ref(false)
const saving = ref(false)
const formError = ref('')

const DEFAULT_DURATION = 15

const emptyForm = (): CreateActivityPayload => ({
  title: '',
  description: '',
  suggested_duration: DEFAULT_DURATION,
  min_stress_level: 1,
  max_stress_level: 5,
  category_ids: [],
})

const form = reactive<CreateActivityPayload>(emptyForm())

onMounted(async () => {
  if (!loaded.value) {
    await fetchActivities()
  }

  if (activityId.value) {
    const existing = activities.value.find((activity) => activity.id === activityId.value)
    if (!existing) {
      // Unknown id (stale link) — fall back to the list rather than show a blank form.
      router.replace('/activities')
      return
    }
    Object.assign(form, {
      title: existing.title,
      description: existing.description ?? '',
      suggested_duration: existing.suggested_duration,
      min_stress_level: existing.min_stress_level,
      max_stress_level: existing.max_stress_level,
      category_ids: existing.categories
        .map((categoryName) => CATEGORY_ID_MAP[categoryName])
        .filter((categoryId): categoryId is number => categoryId !== undefined),
    })
  }

  ready.value = true
})

function toggleCategory(categoryId: number) {
  const index = form.category_ids.indexOf(categoryId)
  if (index === -1) {
    form.category_ids.push(categoryId)
  } else {
    form.category_ids.splice(index, 1)
  }
}

function goToList() {
  router.push('/activities')
}

async function handleSave() {
  saving.value = true
  formError.value = ''
  try {
    if (activityId.value) {
      await updateActivity(activityId.value, { ...form })
    } else {
      await createActivity({ ...form })
    }
    goToList()
  } catch (saveFailure) {
    formError.value = saveFailure instanceof NetworkError
      ? 'activitiesList.form.offlineError'
      : 'activitiesList.form.saveError'
  } finally {
    saving.value = false
  }
}
</script>
