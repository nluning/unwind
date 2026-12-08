import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import ActivityChips from '../../src/components/ActivityChips.vue'
import LaterIcon from '../../src/components/icons/LaterIcon.vue'
import { useDisplayPreferences } from '../../src/composables/useDisplayPreferences'

function mountChips(props: { duration: number; categories?: string[]; flush?: boolean }) {
  return mount(ActivityChips, { props })
}

describe('ActivityChips', () => {
  const { setShowDuration, setShowCategories } = useDisplayPreferences()

  beforeEach(() => {
    setShowDuration(true)
    setShowCategories(true)
  })

  it('should show the duration with the time icon', () => {
    // Arrange & Act
    const wrapper = mountChips({ duration: 15 })
    const chips = wrapper.findAll('.uw-chip')

    // Assert
    expect(chips).toHaveLength(1)
    expect(chips[0]!.findComponent(LaterIcon).exists()).toBe(true)
    expect(chips[0]!.text()).toContain('activity.duration')
  })

  it('should show one icon pill per category, named only for screen readers', () => {
    // Arrange & Act
    const wrapper = mountChips({ duration: 15, categories: ['Hands', 'Heart'] })
    const chips = wrapper.findAll('.uw-chip')

    // Assert
    expect(chips).toHaveLength(3)
    expect(chips[1]!.find('svg').exists()).toBe(true)
    expect(chips[1]!.find('.sr-only').text()).toBe('categories.Hands')
    expect(chips[2]!.find('svg').exists()).toBe(true)
    expect(chips[2]!.find('.sr-only').text()).toBe('categories.Heart')
  })

  it('should fall back to the written name for a category without an icon', () => {
    // Arrange & Act
    const wrapper = mountChips({ duration: 15, categories: ['Unknown'] })
    const categoryChip = wrapper.findAll('.uw-chip')[1]!

    // Assert
    expect(categoryChip.find('svg').exists()).toBe(false)
    expect(categoryChip.find('.sr-only').exists()).toBe(false)
    expect(categoryChip.text()).toBe('categories.Unknown')
  })

  it('should drop the page-edge padding when flush', () => {
    // Arrange & Act
    const wrapper = mountChips({ duration: 15, flush: true })

    // Assert
    expect(wrapper.classes()).toContain('!px-0')
  })

  it('should hide the duration pill when the duration preference is off', () => {
    // Arrange
    setShowDuration(false)

    // Act
    const wrapper = mountChips({ duration: 15, categories: ['Hands'] })
    const chips = wrapper.findAll('.uw-chip')

    // Assert
    expect(chips).toHaveLength(1)
    expect(wrapper.findComponent(LaterIcon).exists()).toBe(false)
    expect(chips[0]!.find('.sr-only').text()).toBe('categories.Hands')
  })

  it('should hide the category pills when the category preference is off', () => {
    // Arrange
    setShowCategories(false)

    // Act
    const wrapper = mountChips({ duration: 15, categories: ['Hands', 'Heart'] })
    const chips = wrapper.findAll('.uw-chip')

    // Assert
    expect(chips).toHaveLength(1)
    expect(chips[0]!.findComponent(LaterIcon).exists()).toBe(true)
  })

  it('should render nothing, not an empty padded row, when both preferences are off', () => {
    // Arrange
    setShowDuration(false)
    setShowCategories(false)

    // Act
    const wrapper = mountChips({ duration: 15, categories: ['Hands'] })

    // Assert
    expect(wrapper.find('.uw-chips').exists()).toBe(false)
  })
})
