import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ActivityChips from '../../src/components/ActivityChips.vue'
import LaterIcon from '../../src/components/icons/LaterIcon.vue'

function mountChips(props: { duration: number; categories?: string[]; flush?: boolean }) {
  return mount(ActivityChips, { props })
}

describe('ActivityChips', () => {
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
})
