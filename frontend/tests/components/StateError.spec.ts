import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import StateError from '../../src/components/StateError.vue'
import IconButton from '../../src/components/IconButton.vue'

// $t is stubbed to a passthrough in tests/setup.ts, so the default copy renders
// as its i18n key.
describe('StateError', () => {
  it('should show the default error message', () => {
    // Arrange & Act
    const wrapper = shallowMount(StateError)

    // Assert
    expect(wrapper.text()).toContain('suggest.error')
  })

  it('should render a custom message via the default slot', () => {
    // Arrange & Act
    const wrapper = shallowMount(StateError, {
      slots: { default: 'Er ging iets mis' },
    })

    // Assert
    expect(wrapper.text()).toContain('Er ging iets mis')
  })

  it('should label the retry icon button for screen readers', () => {
    // Arrange & Act
    const wrapper = shallowMount(StateError)

    // Assert
    expect(wrapper.findComponent(IconButton).props('label')).toBe('suggest.retry')
  })

  it('should let the parent handle the retry action', async () => {
    // Arrange
    const wrapper = shallowMount(StateError)

    // Act
    wrapper.findComponent(IconButton).vm.$emit('click')

    // Assert
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })
})
