import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import StressRangePicker from '../../src/components/StressRangePicker.vue'

function lastEmit(wrapper: ReturnType<typeof mount>, name: string) {
  const events = wrapper.emitted(name)
  return events ? events[events.length - 1]![0] : undefined
}

describe('StressRangePicker', () => {
  it('should show every level in the range as selected', () => {
    // Arrange / Act
    const wrapper = mount(StressRangePicker, { props: { min: 2, max: 4 } })

    // Assert
    const pressed = wrapper.findAll('button').map((button) => button.attributes('aria-pressed'))
    expect(pressed).toEqual(['false', 'true', 'true', 'true', 'false'])
  })

  it('should name each level by aria-label', () => {
    // Arrange / Act
    const wrapper = mount(StressRangePicker, { props: { min: 1, max: 5 } })

    // Assert
    expect(wrapper.findAll('button')[2]!.attributes('aria-label')).toBe('stress.level')
  })

  it('should drop an end level when it is tapped', async () => {
    // Arrange
    const wrapper = mount(StressRangePicker, { props: { min: 1, max: 5 } })

    // Act
    await wrapper.findAll('button')[4]!.trigger('click')

    // Assert
    expect(lastEmit(wrapper, 'update:min')).toBe(1)
    expect(lastEmit(wrapper, 'update:max')).toBe(4)
  })

  it('should stretch the range when a level outside it is tapped', async () => {
    // Arrange
    const wrapper = mount(StressRangePicker, { props: { min: 2, max: 3 } })

    // Act
    await wrapper.findAll('button')[4]!.trigger('click')

    // Assert
    expect(lastEmit(wrapper, 'update:min')).toBe(2)
    expect(lastEmit(wrapper, 'update:max')).toBe(5)
  })

  it('should narrow to a single level when an inner level is tapped', async () => {
    // Arrange
    const wrapper = mount(StressRangePicker, { props: { min: 1, max: 5 } })

    // Act
    await wrapper.findAll('button')[2]!.trigger('click')

    // Assert
    expect(lastEmit(wrapper, 'update:min')).toBe(3)
    expect(lastEmit(wrapper, 'update:max')).toBe(3)
  })

  it('should keep the last remaining level selected', async () => {
    // Arrange
    const wrapper = mount(StressRangePicker, { props: { min: 3, max: 3 } })

    // Act
    await wrapper.findAll('button')[2]!.trigger('click')

    // Assert
    expect(wrapper.emitted('update:min')).toBeUndefined()
    expect(wrapper.emitted('update:max')).toBeUndefined()
  })
})
