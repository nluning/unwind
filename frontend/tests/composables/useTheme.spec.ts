import { describe, it, expect } from 'vitest'
import { nextTick } from 'vue'
import { useTheme } from '../../src/composables/useTheme'

describe('useTheme', () => {
  it('should apply the selected colour scheme to the document and persist it', async () => {
    // Arrange
    const { colorScheme, setColorScheme } = useTheme()
    colorScheme.value = 'calm'
    await nextTick()

    // Act
    setColorScheme('warm')
    await nextTick()

    // Assert
    expect(document.documentElement.getAttribute('data-theme')).toBe('warm')
    expect(localStorage.getItem('unwind-color-scheme')).toBe('warm')
  })

  it.each(['light', 'dark'] as const)('should accept the %s scheme', async (scheme) => {
    // Arrange
    const { setColorScheme } = useTheme()

    // Act
    setColorScheme(scheme)
    await nextTick()

    // Assert
    expect(document.documentElement.getAttribute('data-theme')).toBe(scheme)
    expect(localStorage.getItem('unwind-color-scheme')).toBe(scheme)
  })
})
