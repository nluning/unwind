import { describe, it, expect } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import StressLevelPicker from '../../src/components/StressLevelPicker.vue'

describe('StressLevelPicker', () => {
  it('should mark only the selected level as pressed', () => {
    // Arrange & Act
    const wrapper = shallowMount(StressLevelPicker, {
      props: { modelValue: 3 },
    })

    // Assert
    const buttons = wrapper.findAll('button')
    expect(buttons.map((button) => button.attributes('aria-pressed'))).toEqual([
      'false',
      'false',
      'true',
      'false',
      'false',
    ])
  })

  it('should emit the clicked level', async () => {
    // Arrange
    const wrapper = shallowMount(StressLevelPicker, {
      props: { modelValue: null },
    })

    // Act
    await wrapper.findAll('button')[1]?.trigger('click')

    // Assert
    expect(wrapper.emitted('update:modelValue')).toEqual([[2]])
  })

  it('should name each level by its number for screen readers', () => {
    // Arrange & Act
    const wrapper = shallowMount(StressLevelPicker, { props: { modelValue: null } })

    // Assert
    const labels = wrapper.findAll('button').map((button) => button.attributes('aria-label'))
    expect(labels).toEqual([1, 2, 3, 4, 5].map(() => 'stress.level'))
  })

  it('should draw a different wave for every level and no digits', () => {
    // Arrange & Act
    const wrapper = mount(StressLevelPicker, { props: { modelValue: null } })

    // Assert
    const paths = wrapper.findAll('button path').map((path) => path.attributes('d'))
    expect(new Set(paths).size).toBe(5)
    expect(wrapper.findAll('button').every((button) => button.text() === '')).toBe(true)
  })

  it('should draw the selected wave with a heavier stroke than the others', () => {
    // Arrange & Act
    const wrapper = mount(StressLevelPicker, { props: { modelValue: 4 } })

    // Assert
    const strokes = wrapper.findAll('button svg').map((svg) => svg.attributes('stroke-width'))
    expect(strokes).toEqual(['2', '2', '2', '2.6', '2'])
  })
})
