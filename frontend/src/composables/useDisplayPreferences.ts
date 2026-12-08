import { ref } from 'vue'

const SHOW_DURATION_KEY = 'unwind-show-duration'
const SHOW_CATEGORIES_KEY = 'unwind-show-categories'

// Opt-in: anything other than an explicit 'true' (including no stored value)
// means hidden. See ADR-013.
function readFlag(key: string): boolean {
  return localStorage.getItem(key) === 'true'
}

const showDuration = ref(readFlag(SHOW_DURATION_KEY))
const showCategories = ref(readFlag(SHOW_CATEGORIES_KEY))

export function useDisplayPreferences() {
  function setShowDuration(value: boolean) {
    showDuration.value = value
    localStorage.setItem(SHOW_DURATION_KEY, String(value))
  }

  function setShowCategories(value: boolean) {
    showCategories.value = value
    localStorage.setItem(SHOW_CATEGORIES_KEY, String(value))
  }

  return { showDuration, showCategories, setShowDuration, setShowCategories }
}
