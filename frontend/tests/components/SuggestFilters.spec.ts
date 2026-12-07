import { describe, it, expect } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import SuggestFilters from '../../src/components/SuggestFilters.vue'

describe('SuggestFilters', () => {
  it('should open the filter panel on trigger click', async () => {
    // Arrange
    const wrapper = shallowMount(SuggestFilters)

    // Act
    await wrapper.get('[aria-expanded]').trigger('click')

    // Assert
    expect(wrapper.get('[aria-expanded]').attributes('aria-expanded')).toBe('true')
    expect(wrapper.findComponent({ name: 'StressLevelPicker' }).exists()).toBe(true)
  })

  it('should close and return focus to the trigger on Escape', async () => {
    // Arrange
    const wrapper = shallowMount(SuggestFilters, { attachTo: document.body })
    await wrapper.get('[aria-expanded]').trigger('click')

    // Act
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.vm.$nextTick()

    // Assert
    expect(wrapper.get('[aria-expanded]').attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(wrapper.get('[aria-expanded]').element)

    wrapper.unmount()
  })

  it('should show only an icon in every category button, named by aria-label', async () => {
    // Arrange
    const wrapper = mount(SuggestFilters)
    await wrapper.get('[aria-expanded]').trigger('click')

    // Act
    const buttons = wrapper
      .findAll('[aria-pressed]')
      .filter((button) => button.attributes('aria-label')?.startsWith('categories.'))

    // Assert
    expect(buttons).toHaveLength(3)
    for (const button of buttons) {
      expect(button.find('svg').exists()).toBe(true)
      expect(button.text()).toBe('')
    }
  })

  it('should not render the heading or end captions', async () => {
    // Arrange
    const wrapper = mount(SuggestFilters)
    await wrapper.get('[aria-expanded]').trigger('click')

    // Assert
    expect(wrapper.text()).not.toContain('filter.title')
    expect(wrapper.text()).toContain('filter.categories')
    expect(wrapper.text()).not.toContain('stress.low')
    expect(wrapper.text()).not.toContain('stress.high')
  })

  it('should close the panel with an icon-only done button', async () => {
    // Arrange
    const wrapper = mount(SuggestFilters)
    await wrapper.get('[aria-expanded]').trigger('click')

    // Act
    await wrapper.get('[aria-label="filter.done"]').trigger('click')

    // Assert
    expect(wrapper.get('[aria-expanded]').attributes('aria-expanded')).toBe('false')
  })
})
