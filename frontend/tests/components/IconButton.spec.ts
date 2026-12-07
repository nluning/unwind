import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import IconButton from '../../src/components/IconButton.vue'
import PlusIcon from '../../src/components/icons/PlusIcon.vue'

describe('IconButton', () => {
  it('should expose the label as the accessible name', () => {
    // Arrange & Act
    const wrapper = mount(IconButton, { props: { label: 'Toevoegen' } })

    // Assert
    expect(wrapper.find('button').attributes('aria-label')).toBe('Toevoegen')
  })

  it('should render the slotted icon inside the button', () => {
    // Arrange & Act
    const wrapper = mount(IconButton, {
      props: { label: 'Toevoegen' },
      slots: { default: PlusIcon },
    })

    // Assert
    expect(wrapper.find('button svg').exists()).toBe(true)
  })

  it('should emit click when pressed', async () => {
    // Arrange
    const wrapper = mount(IconButton, { props: { label: 'Toevoegen' } })

    // Act
    await wrapper.find('button').trigger('click')

    // Assert
    expect(wrapper.emitted('click')).toHaveLength(1)
  })

  it('should not emit click when disabled', async () => {
    // Arrange
    const wrapper = mount(IconButton, {
      props: { label: 'Toevoegen', disabled: true },
    })

    // Act
    await wrapper.find('button').trigger('click')

    // Assert
    expect(wrapper.find('button').attributes('disabled')).toBeDefined()
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('should default to the soft variant and apply the requested one', () => {
    // Arrange & Act
    const soft = mount(IconButton, { props: { label: 'Toevoegen' } })
    const primary = mount(IconButton, {
      props: { label: 'Toevoegen', variant: 'primary' },
    })

    // Assert
    expect(soft.find('button').classes()).toContain('uw-icon-button--soft')
    expect(primary.find('button').classes()).toContain('uw-icon-button--primary')
  })

  it('should use the shared icon-button class that carries the 44px target', () => {
    // Arrange & Act
    const wrapper = mount(IconButton, { props: { label: 'Toevoegen' } })

    // Assert
    expect(wrapper.find('button').classes()).toContain('uw-icon-button')
  })
})
