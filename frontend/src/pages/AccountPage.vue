<template>
  <PageShell>
    <PageHeader />

    <div class="flex flex-col px-[26px] py-6 gap-8">
      <!-- Not shown (the menu already names the page); kept for screen readers. -->
      <h1 class="sr-only">{{ $t('account.heading') }}</h1>

      <!-- Auth / email section -->
      <section class="flex flex-col gap-3">
        <!-- The person icon stands in for the old "E-mailadres" label. -->
        <p v-if="user?.email" class="flex items-center gap-3 text-base text-uw-ink m-0">
          <AccountIcon :size="22" aria-hidden="true" />
          {{ user.email }}
        </p>

        <template v-else>
          <p class="text-sm text-uw-ink-soft m-0">{{ $t('account.anonymousHint') }}</p>
          <button
            type="button"
            class="self-start inline-flex items-center gap-2 px-5 py-3 rounded-xl text-base cursor-pointer border-none bg-uw-primary text-uw-primary-fg font-medium"
            @click="router.push('/login?mode=upgrade')"
          >
            <AccountIcon :size="22" aria-hidden="true" />
            {{ $t('account.createAccount') }}
          </button>
        </template>
      </section>

      <div class="h-px bg-uw-border-soft" />

      <!-- Settings section: display options, stored on this device (ADR-013). -->
      <section class="flex flex-col gap-3">
        <h2 class="font-serif text-lg text-uw-ink m-0">
          {{ $t('account.settingsHeading') }}
        </h2>

        <div
          v-for="setting in displaySettings"
          :key="setting.label"
          class="flex items-center justify-between gap-3"
        >
          <span class="text-sm text-uw-ink">{{ $t(setting.label) }}</span>

          <button
            type="button"
            role="switch"
            :aria-checked="setting.enabled.value"
            :aria-label="$t(setting.label)"
            :data-test="setting.testId"
            class="uw-toggle"
            :class="{ 'uw-toggle--on': setting.enabled.value }"
            @click="setting.set(!setting.enabled.value)"
          >
            <span class="uw-toggle__thumb" />
          </button>
        </div>
      </section>

      <div class="h-px bg-uw-border-soft" />

      <!-- Memory section -->
      <section class="flex flex-col gap-3">
        <h2 class="font-serif text-lg text-uw-ink m-0">
          {{ $t('account.memorySectionHeading') }}
        </h2>

        <p class="text-sm text-uw-ink-soft m-0">{{ $t('account.memorySectionIntro') }}</p>

        <div class="flex items-center justify-between gap-3">
          <span class="text-sm text-uw-ink">{{ $t('account.memoryEnabledLabel') }}</span>

          <button
            type="button"
            role="switch"
            :aria-checked="memoryEnabled"
            data-test="memory-toggle"
            class="uw-toggle"
            :class="{ 'uw-toggle--on': memoryEnabled }"
            :disabled="toggleBusy"
            @click="handleToggleClick"
          >
            <span class="uw-toggle__thumb" />
          </button>
        </div>

        <!-- Inline destructive confirm -->
        <div
          v-if="confirmDisable"
          class="flex flex-col gap-2 rounded-xl border border-uw-border-soft bg-uw-chip px-4 py-3"
        >
          <p class="text-sm text-uw-ink m-0">{{ $t('account.memoryDisableWarning') }}</p>
          <div class="flex items-center gap-2 self-end">
            <IconButton
              :label="$t('account.memoryDisableCancel')"
              variant="ghost"
              :disabled="toggleBusy"
              data-test="memory-disable-cancel"
              @click="confirmDisable = false"
            >
              <CloseIcon :size="22" />
            </IconButton>
            <IconButton
              :label="$t('account.memoryDisableConfirm')"
              variant="ghost"
              :disabled="toggleBusy"
              data-test="memory-disable-confirm"
              :style="{ color: 'var(--uw-danger, #b4412a)' }"
              @click="confirmDisableMemory"
            >
              <TrashIcon :size="22" />
            </IconButton>
          </div>
        </div>

        <template v-if="memoryEnabled">
          <StateLoading v-if="!loaded && !error" />
          <StateError v-else-if="error" @retry="fetchMemories()" />

          <template v-else>
            <ul
              v-if="memories.length > 0"
              class="flex flex-col gap-2 m-0 p-0 list-none"
            >
              <li
                v-for="memory in memories"
                :key="memory.id"
                class="flex items-start justify-between gap-3 rounded-xl border border-uw-border-soft bg-uw-chip px-4 py-3"
              >
                <p class="text-sm text-uw-ink m-0 flex-1">{{ memory.fact }}</p>
                <ConfirmDeleteButton
                  icon
                  class="shrink-0"
                  :label="$t('account.memoryDeleteButton')"
                  :confirm-label="$t('account.memoryDeleteConfirm')"
                  @confirm="handleDelete(memory.id)"
                />
              </li>
            </ul>

            <p
              v-else
              class="text-sm text-uw-ink-mute m-0"
            >
              {{ $t('account.memoryEmpty') }}
            </p>

            <form
              class="flex flex-col gap-2"
              @submit.prevent="handleAdd"
            >
              <textarea
                v-model="newMemory"
                :placeholder="$t('account.memoryAddPlaceholder')"
                rows="4"
                maxlength="500"
                class="uw-input resize-none placeholder:text-[13px]"
              />
              <p
                v-if="addError"
                class="text-sm m-0"
                :style="{ color: 'var(--uw-danger, #b4412a)' }"
              >
                {{ $t(addError) }}
              </p>
              <IconButton
                class="self-end"
                variant="primary"
                :label="$t('account.memoryAddButton')"
                :disabled="adding || !newMemory.trim()"
                data-test="memory-add"
                @click="handleAdd"
              >
                <PlusIcon />
              </IconButton>
            </form>
          </template>
        </template>
      </section>

      <!-- Danger zone -->
      <div class="h-px bg-uw-border-soft" />

      <section class="flex flex-col gap-3">
        <button
          v-if="user?.email"
          type="button"
          data-test="logout"
          class="self-start uw-text-button"
          @click="handleLogout"
        >
          {{ $t('account.logout') }}
        </button>

        <ConfirmDeleteButton
          leading-icon
          class="self-start uw-text-button"
          :label="$t('account.deleteAccount')"
          :confirm-label="$t('account.deleteConfirm')"
          @confirm="handleDeleteAccount"
        />

        <p v-if="accountActionError" class="text-sm" role="alert">
          {{ $t(accountActionError) }}
        </p>
      </section>

      <!-- Privacy lives here now (out of the menu, report 009) — a quiet footer link. -->
      <router-link
        to="/privacy"
        class="self-start inline-flex items-center gap-2 text-sm text-uw-ink-mute no-underline transition-colors hover:text-uw-ink-soft"
      >
        <ShieldIcon :size="18" />
        {{ $t('privacy.link') }}
      </router-link>
    </div>
  </PageShell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { NetworkError } from '../api/client.js'
import { useAuth } from '../composables/useAuth.js'
import { useMemories } from '../composables/useMemories.js'
import { useDisplayPreferences } from '../composables/useDisplayPreferences.js'
import PageShell from '../components/PageShell.vue'
import PageHeader from '../components/PageHeader.vue'
import ConfirmDeleteButton from '../components/ConfirmDeleteButton.vue'
import IconButton from '../components/IconButton.vue'
import AccountIcon from '../components/icons/menu/AccountIcon.vue'
import PlusIcon from '../components/icons/PlusIcon.vue'
import CloseIcon from '../components/icons/CloseIcon.vue'
import TrashIcon from '../components/icons/TrashIcon.vue'
import ShieldIcon from '../components/icons/ShieldIcon.vue'
import StateLoading from '../components/StateLoading.vue'
import StateError from '../components/StateError.vue'

const router = useRouter()
const { user, fetchMe, setMemoryEnabled, logout, deleteAccount } = useAuth()

const { showDuration, showCategories, setShowDuration, setShowCategories } = useDisplayPreferences()
const displaySettings = [
  { label: 'account.showDuration', testId: 'display-duration', enabled: showDuration, set: setShowDuration },
  { label: 'account.showCategories', testId: 'display-categories', enabled: showCategories, set: setShowCategories },
]
const {
  memories,
  loaded,
  error,
  fetchMemories,
  addMemory,
  deleteMemory,
} = useMemories()

const memoryEnabled = computed(() => user.value?.memory_enabled ?? false)

const confirmDisable = ref(false)
const toggleBusy = ref(false)
const newMemory = ref('')
const adding = ref(false)
const addError = ref('')

onMounted(async () => {
  // Refresh /me so the toggle and memory list reflect server truth
  // (e.g. memory_enabled changed from another tab or device).
  // The module-level `user` ref otherwise keeps whatever state was
  // loaded at app boot.
  await fetchMe()
  if (memoryEnabled.value) {
    await fetchMemories()
  }
})

async function handleToggleClick() {
  if (toggleBusy.value) return
  if (memoryEnabled.value) {
    // Disabling is destructive — open the inline confirm.
    confirmDisable.value = true
    return
  }
  toggleBusy.value = true
  try {
    await setMemoryEnabled(true)
    await fetchMemories()
  } finally {
    toggleBusy.value = false
  }
}

async function confirmDisableMemory() {
  toggleBusy.value = true
  try {
    await setMemoryEnabled(false)
    confirmDisable.value = false
  } finally {
    toggleBusy.value = false
  }
}

async function handleAdd() {
  const trimmed = newMemory.value.trim()
  if (!trimmed) return
  adding.value = true
  addError.value = ''
  try {
    await addMemory(trimmed)
    newMemory.value = ''
  } catch {
    addError.value = 'account.memoryAddError'
  } finally {
    adding.value = false
  }
}

async function handleDelete(memoryId: string) {
  try {
    await deleteMemory(memoryId)
  } catch {
    await fetchMemories()
  }
}

const accountActionError = ref('')

// Logout works offline (see useAuth), so only real server errors land here.
async function handleLogout() {
  accountActionError.value = ''
  try {
    await logout()
    router.push('/login')
  } catch {
    accountActionError.value = 'account.actionError'
  }
}

// Deleting must reach the server, so offline it is refused with a clear reason.
async function handleDeleteAccount() {
  accountActionError.value = ''
  try {
    await deleteAccount()
    router.push('/login')
  } catch (deleteFailure) {
    accountActionError.value = deleteFailure instanceof NetworkError
      ? 'account.deleteOffline'
      : 'account.actionError'
  }
}
</script>

<style scoped>
.uw-toggle {
  position: relative;
  display: inline-flex;
  width: 44px;
  height: 26px;
  padding: 0;
  border-radius: 999px;
  border: 1px solid var(--uw-border);
  background: var(--uw-chip);
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}
.uw-toggle:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.uw-toggle--on {
  background: var(--uw-primary);
  border-color: transparent;
}
.uw-toggle__thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--uw-card, #fff);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  transition: transform 0.15s ease;
}
.uw-toggle--on .uw-toggle__thumb {
  transform: translateX(18px);
}
</style>
