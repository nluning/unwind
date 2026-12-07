<template>
  <div
    ref="menuRef"
    class="uw-corner-menu"
  >
    <button
      ref="menuBtnRef"
      class="uw-menu-btn"
      :aria-label="$t('menu.label')"
      :aria-expanded="open"
      @click="toggleMenu"
    >
      <MenuLinesIcon />
    </button>

    <div
      v-if="open"
      class="uw-popover absolute right-0 top-[calc(100%+8px)] w-64 rounded-xl py-2 overflow-hidden backdrop-blur-[8px]"
      :style="{ background: 'var(--uw-card, rgba(255,255,255,0.95))' }"
    >
      <div class="py-2 px-4">
        <div role="group" :aria-label="$t('menu.theme')" class="flex items-center gap-2">
          <button
            v-for="preset in themes"
            :key="preset.id"
            class="w-7 h-7 rounded-full border-2 p-0 cursor-pointer inline-flex items-center justify-center"
            :class="[colorScheme === preset.id ? 'border-uw-ink' : 'border-transparent', preset.id === 'calm' && 'ml-auto']"
            :style="{ background: preset.swatch, color: preset.iconColor }"
            :aria-label="$t(`theme.${preset.id}`)"
            :aria-pressed="colorScheme === preset.id"
            @click="setColorScheme(preset.id)"
          >
            <component :is="preset.icon" v-if="preset.icon" :size="14" />
          </button>
        </div>
      </div>

      <div class="h-px bg-uw-border-soft my-1" />

      <nav :aria-label="$t('menu.label')">
        <template v-for="(group, groupIndex) in menuGroups" :key="groupIndex">
          <div
            v-if="groupIndex > 0"
            class="h-px bg-uw-border-soft my-2 mx-3"
          />
          <section class="px-3 py-1 flex flex-col gap-1">
            <!-- A heading is a disclosure button: it shows or hides its links. -->
            <button
              v-if="group.heading"
              type="button"
              class="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-uw-ink-soft bg-transparent border-0 cursor-pointer text-left transition-colors hover:text-uw-ink"
              :aria-expanded="aiOpen"
              @click="aiOpen = !aiOpen"
            >
              <component
                :is="group.headingIcon"
                v-if="group.headingIcon"
                :size="18"
                aria-hidden="true"
              />
              <span class="flex-1">{{ $t(group.heading) }}</span>
              <component
                :is="aiOpen ? ChevronUpIcon : ChevronDownIcon"
                :size="16"
                aria-hidden="true"
              />
            </button>
            <template v-if="!group.heading || aiOpen">
              <router-link
                v-for="link in group.links"
                :key="link.label"
                :to="link.to"
                class="flex items-center gap-3 w-full py-2 rounded-lg text-sm text-uw-ink-soft no-underline transition-colors hover:text-uw-ink"
                :class="group.heading ? 'pl-6 pr-3' : 'px-3'"
                active-class="!text-uw-ink !font-medium"
                @click="open = false"
              >
                <component :is="link.icon" :size="18" aria-hidden="true" />
                {{ $t(link.label) }}
              </router-link>
            </template>
          </section>
        </template>
      </nav>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, type Component } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { useTheme, type ColorScheme } from '../composables/useTheme.js'
import { useWelcome } from '../composables/useWelcome.js'
import MenuLinesIcon from './icons/MenuLinesIcon.vue'
import PlusIcon from './icons/PlusIcon.vue'
import MyListIcon from './icons/menu/MyListIcon.vue'
import HereAndNowIcon from './icons/menu/HereAndNowIcon.vue'
import AiSuggestionsIcon from './icons/menu/AiSuggestionsIcon.vue'
import GenerateIcon from './icons/GenerateIcon.vue'
import ChevronUpIcon from './icons/ChevronUpIcon.vue'
import ChevronDownIcon from './icons/ChevronDownIcon.vue'
import InsightsIcon from './icons/menu/InsightsIcon.vue'
import AccountIcon from './icons/menu/AccountIcon.vue'
import SunIcon from './icons/SunIcon.vue'
import MoonIcon from './icons/MoonIcon.vue'

const { colorScheme, setColorScheme } = useTheme()
const { dismissMenuHint } = useWelcome()

const open = ref(false)
// The "Suggesties door AI" group starts collapsed.
const aiOpen = ref(false)
const menuRef = ref<HTMLElement | null>(null)
const menuBtnRef = ref<HTMLElement | null>(null)

function toggleMenu() {
  open.value = !open.value
  if (open.value) dismissMenuHint()
}

function closeMenu() {
  open.value = false
  menuBtnRef.value?.focus()
}

function handleClickOutside(event: MouseEvent) {
  if (menuRef.value && !menuRef.value.contains(event.target as Node)) {
    open.value = false
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) closeMenu()
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
  document.removeEventListener('keydown', handleKeydown)
})

const themes: { id: ColorScheme; swatch: string; icon?: Component; iconColor?: string }[] = [
  { id: 'light',   swatch: '#f6f6f5', icon: SunIcon,  iconColor: '#1c1c1c' },
  { id: 'dark',    swatch: '#151515', icon: MoonIcon, iconColor: '#ececec' },
  { id: 'calm',    swatch: '#6d8c94' },
  { id: 'warm',    swatch: '#db8460' },
  { id: 'playful', swatch: '#3d7a4a' },
]

// The icon is decoration next to a visible label, so it is aria-hidden.
const menuGroups: {
  heading?: string
  headingIcon?: Component
  links: { to: RouteLocationRaw; label: string; icon: Component }[]
}[] = [
  {
    links: [
      { to: '/activities',     label: 'jouwActiviteiten.viewList', icon: MyListIcon },
      { to: '/activities/new', label: 'jouwActiviteiten.selfAdd',  icon: PlusIcon },
    ],
  },
  {
    heading: 'menu.aiSuggestions',
    headingIcon: AiSuggestionsIcon,
    links: [
      { to: '/quick-suggest',     label: 'jouwActiviteiten.quickSuggest', icon: HereAndNowIcon },
      { to: '/suggest-from-list', label: 'jouwActiviteiten.fromList',     icon: GenerateIcon },
    ],
  },
  {
    links: [
      { to: '/stats',   label: 'menu.stats',   icon: InsightsIcon },
      { to: '/account', label: 'menu.account', icon: AccountIcon },
    ],
  },
]
</script>
