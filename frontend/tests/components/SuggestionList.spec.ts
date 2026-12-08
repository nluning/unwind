import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import SuggestionList from '../../src/components/SuggestionList.vue'
import { useDisplayPreferences } from '../../src/composables/useDisplayPreferences'

const stubT = { global: { mocks: { $t: (key: string) => key } } }

const oneSuggestion = [
  { title: 'Lees een boek', description: 'Een half uur fictie', category: 'Head', duration_minutes: 30 },
]

const created = { id: 'created-1', title: 'Lees een boek' }

function mountList(save = vi.fn().mockResolvedValue(created)) {
  const wrapper = mount(SuggestionList, {
    props: { suggestions: oneSuggestion, save },
    ...stubT,
  })
  return { wrapper, save }
}

describe('SuggestionList', () => {
  it('should show the full details of each suggestion', () => {
    // Arrange & Act
    const { wrapper } = mountList()

    // Assert
    expect(wrapper.text()).toContain('Lees een boek')
    expect(wrapper.text()).toContain('Een half uur fictie')
  })

  it('should offer both "nu doen" and "opslaan" from the start', () => {
    // Arrange & Act
    const { wrapper } = mountList()

    // Assert
    expect(wrapper.get('[data-test="do-now"]').attributes('aria-label')).toBe('suggestFromList.doNow')
    expect(wrapper.get('[data-test="save"]').attributes('aria-label')).toBe('suggestFromList.add')
  })

  it('should only save, not accept, when the user taps "opslaan"', async () => {
    // Arrange
    const { wrapper, save } = mountList()

    // Act
    await wrapper.get('[data-test="save"]').trigger('click')
    await flushPromises()

    // Assert
    expect(save).toHaveBeenCalledWith(oneSuggestion[0])
    expect(wrapper.emitted('accept')).toBeUndefined()
    expect(wrapper.text()).toContain('suggestFromList.added')
    expect(wrapper.find('[data-test="save"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="do-now"]').exists()).toBe(true)
  })

  it('should save AND accept when the user taps "nu doen"', async () => {
    // Arrange
    const { wrapper, save } = mountList()

    // Act
    await wrapper.get('[data-test="do-now"]').trigger('click')
    await flushPromises()

    // Assert
    expect(save).toHaveBeenCalledWith(oneSuggestion[0])
    expect(wrapper.emitted('accept')).toEqual([[created]])
    expect(wrapper.text()).toContain('suggestFromList.added')
    expect(wrapper.find('[data-test="do-now"]').exists()).toBe(false)
  })

  it('should not save a second time when "nu doen" follows "opslaan"', async () => {
    // Arrange
    const { wrapper, save } = mountList()
    await wrapper.get('[data-test="save"]').trigger('click')
    await flushPromises()

    // Act
    await wrapper.get('[data-test="do-now"]').trigger('click')
    await flushPromises()

    // Assert
    expect(save).toHaveBeenCalledOnce()
    expect(wrapper.emitted('accept')).toEqual([[created]])
  })

  it('should keep both buttons and not accept when saving fails', async () => {
    // Arrange
    const { wrapper } = mountList(vi.fn().mockRejectedValue(new Error('network')))

    // Act
    await wrapper.get('[data-test="do-now"]').trigger('click')
    await flushPromises()

    // Assert
    expect(wrapper.emitted('accept')).toBeUndefined()
    expect(wrapper.find('[data-test="do-now"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="save"]').exists()).toBe(true)
  })

  it('should show the category as an icon with its name only for screen readers', () => {
    // Arrange
    const { setShowDuration, setShowCategories } = useDisplayPreferences()
    setShowDuration(true)
    setShowCategories(true)

    // Act
    const { wrapper } = mountList()
    const chips = wrapper.findAll('.uw-chip')

    // Assert
    expect(chips).toHaveLength(2)
    expect(chips[1]!.find('svg').exists()).toBe(true)
    expect(chips[1]!.find('.sr-only').text()).toBe('categories.Head')
  })

  it('should show no pills by default', () => {
    // Arrange
    const { setShowDuration, setShowCategories } = useDisplayPreferences()
    setShowDuration(false)
    setShowCategories(false)

    // Act
    const { wrapper } = mountList()

    // Assert
    expect(wrapper.findAll('.uw-chip')).toHaveLength(0)
  })
})
