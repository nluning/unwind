import { ref, watchEffect } from 'vue'

export type ColorScheme = 'calm' | 'warm' | 'playful' | 'light' | 'dark'

const COLOR_SCHEMES: ColorScheme[] = ['calm', 'warm', 'playful', 'light', 'dark']

const SCHEME_KEY = 'unwind-color-scheme'

function getInitialScheme(): ColorScheme {
  const stored = localStorage.getItem(SCHEME_KEY)
  if (COLOR_SCHEMES.includes(stored as ColorScheme)) return stored as ColorScheme
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const colorScheme = ref<ColorScheme>(getInitialScheme())

watchEffect(() => {
  document.documentElement.setAttribute('data-theme', colorScheme.value)
})

export function useTheme() {
  function setColorScheme(scheme: ColorScheme) {
    colorScheme.value = scheme
    localStorage.setItem(SCHEME_KEY, scheme)
  }

  return { colorScheme, setColorScheme }
}
