import { describe, it, expect, beforeEach, vi } from 'vitest'

// The preferences are module-level state read from localStorage on import, so
// each test loads a fresh copy of the module.
async function loadFresh() {
  vi.resetModules()
  const module = await import('../../src/composables/useDisplayPreferences')
  return module.useDisplayPreferences()
}

describe('useDisplayPreferences', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('should default to hidden when nothing is stored', async () => {
    // Arrange & Act
    const { showDuration, showCategories } = await loadFresh()

    // Assert
    expect(showDuration.value).toBe(false)
    expect(showCategories.value).toBe(false)
  })

  it('should persist each preference under its own key', async () => {
    // Arrange
    const { showDuration, showCategories, setShowDuration, setShowCategories } =
      await loadFresh()

    // Act
    setShowDuration(true)

    // Assert
    expect(showDuration.value).toBe(true)
    expect(showCategories.value).toBe(false)
    expect(localStorage.getItem('unwind-show-duration')).toBe('true')
    expect(localStorage.getItem('unwind-show-categories')).toBeNull()

    // Act
    setShowCategories(true)

    // Assert
    expect(localStorage.getItem('unwind-show-categories')).toBe('true')
  })

  it('should read a stored opt-in on the next load', async () => {
    // Arrange
    localStorage.setItem('unwind-show-duration', 'true')

    // Act
    const { showDuration, showCategories } = await loadFresh()

    // Assert
    expect(showDuration.value).toBe(true)
    expect(showCategories.value).toBe(false)
  })
})
