<template>
  <PageShell>
      <PageHeader />

      <p class="uw-prompt">{{ $t('activitiesList.heading') }}</p>

      <StateLoading v-if="!loaded && !error" />

      <StateError v-else-if="error" @retry="fetchActivities()" />

      <StateMessage v-else-if="activities.length === 0">
        {{ $t('activitiesList.empty') }}
        <template #action>
          <button class="uw-actions__primary" @click="goToCreate">
            <span class="uw-badge" aria-hidden="true"><PlusIcon :size="18" /></span>
            {{ $t('activitiesList.newButton') }}
          </button>
        </template>
      </StateMessage>

      <!-- List -->
      <template v-else>
        <p v-if="deleteOffline" class="text-sm px-6 mt-2" role="status">
          {{ $t('activitiesList.deleteOffline') }}
        </p>

        <div class="flex justify-end px-6 mt-2">
          <IconButton :label="$t('activitiesList.newButton')" @click="goToCreate">
            <PlusIcon :size="22" />
          </IconButton>
        </div>

        <ul class="flex flex-col gap-3 px-6 pb-6 mt-4">
          <li
            v-for="activity in activities"
            :key="activity.id"
            class="rounded-xl border border-uw-border-soft bg-uw-chip p-4 flex flex-col gap-2"
          >
            <div class="flex items-start justify-between gap-3">
              <h3 class="font-serif text-lg text-uw-ink leading-snug">
                {{ titleFor(activity) }}
              </h3>
            </div>

            <p
              v-if="activity.description"
              class="text-sm text-uw-ink-soft"
            >
              {{ descriptionFor(activity) }}
            </p>

            <div class="uw-chips">
              <span class="uw-chip">
                {{ $t('activity.duration', { minutes: activity.suggested_duration }) }}
              </span>
              <span
                v-for="categoryName in activity.categories"
                :key="categoryName"
                class="uw-chip"
              >
                {{ $t(`categories.${categoryName}`, categoryName) }}
              </span>
              <span class="uw-chip">
                {{ $t('activitiesList.stressRangeLabel', {
                  min: activity.min_stress_level,
                  max: activity.max_stress_level,
                }) }}
              </span>
            </div>

            <div class="flex items-center justify-end gap-2 mt-1">
              <IconButton
                v-if="activity.source !== 'base'"
                :label="$t('activitiesList.editButton')"
                variant="ghost"
                @click="goToEdit(activity.id)"
              >
                <EditIcon :size="22" />
              </IconButton>

              <ConfirmDeleteButton
                icon
                :label="$t('activitiesList.deleteButton')"
                :confirm-label="$t('activitiesList.deleteConfirm')"
                @confirm="handleDelete(activity.id)"
              />
            </div>
          </li>
        </ul>
      </template>
  </PageShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { NetworkError } from '../api/client.js'
import { useRouter } from 'vue-router'
import { useActivities } from '../composables/useActivities.js'
import { useActivityTranslation } from '../composables/useActivityTranslation.js'
import StateLoading from '../components/StateLoading.vue'
import StateError from '../components/StateError.vue'
import StateMessage from '../components/StateMessage.vue'
import PageShell from '../components/PageShell.vue'
import PageHeader from '../components/PageHeader.vue'
import ConfirmDeleteButton from '../components/ConfirmDeleteButton.vue'
import IconButton from '../components/IconButton.vue'
import PlusIcon from '../components/icons/PlusIcon.vue'
import EditIcon from '../components/icons/EditIcon.vue'

const router = useRouter()
const { titleFor, descriptionFor } = useActivityTranslation()

const {
  activities,
  loaded,
  error,
  fetchActivities,
  deleteActivity,
} = useActivities()

const deleteOffline = ref(false)

onMounted(async () => {
  if (!loaded.value) {
    await fetchActivities()
  }
})

// Create + edit live on their own routes (/activities/new, /activities/:id/edit)
// so navigating to/from them is a real route change — see plan 22 Chunk 4.
function goToCreate() {
  router.push('/activities/new')
}

function goToEdit(activityId: string) {
  router.push(`/activities/${activityId}/edit`)
}

async function handleDelete(activityId: string) {
  deleteOffline.value = false
  try {
    await deleteActivity(activityId)
  } catch (deleteFailure) {
    deleteOffline.value = deleteFailure instanceof NetworkError
    // Refetch to get the truth if the local patch was rolled back server-side.
    await fetchActivities()
  }
}
</script>
