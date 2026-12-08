import { describe, it, expect } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import UserMenu from '../../src/components/UserMenu.vue'

describe('UserMenu', () => {
  it('should open the menu on trigger click', async () => {
    // Arrange
    const wrapper = shallowMount(UserMenu)

    // Act
    await wrapper.get('[aria-expanded]').trigger('click')

    // Assert
    expect(wrapper.get('[aria-expanded]').attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('nav').exists()).toBe(true)
  })

  it('should close and return focus to the trigger on Escape', async () => {
    // Arrange
    const wrapper = shallowMount(UserMenu, { attachTo: document.body })
    await wrapper.get('[aria-expanded]').trigger('click')

    // Act
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.vm.$nextTick()

    // Assert
    expect(wrapper.find('nav').exists()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('[aria-expanded]').element)

    wrapper.unmount()
  })

  it('should show a decorative icon next to every menu link', async () => {
    // Arrange
    const wrapper = mount(UserMenu, {
      global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
    })
    await wrapper.get('[aria-expanded]').trigger('click')
    await wrapper.get('nav button[aria-expanded]').trigger('click')

    // Act
    const links = wrapper.findAll('nav a')

    // Assert
    expect(links).toHaveLength(6)
    for (const link of links) {
      expect(link.find('svg[aria-hidden="true"]').exists()).toBe(true)
    }
  })

  it('should put the lightbulb on the AI-suggestions heading, not on a link', async () => {
    // Arrange
    const wrapper = mount(UserMenu, {
      global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
    })
    await wrapper.get('[aria-expanded]').trigger('click')

    // Act
    const heading = wrapper.get('nav button[aria-expanded]')

    // Assert
    expect(heading.find('svg[aria-hidden="true"]').exists()).toBe(true)
  })

  it('should start with the AI group collapsed and toggle it open and closed', async () => {
    // Arrange
    const wrapper = mount(UserMenu, {
      global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
    })
    await wrapper.get('[aria-expanded]').trigger('click')
    const toggle = wrapper.get('nav button[aria-expanded]')

    // Assert: collapsed, only the 4 always-visible links
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.findAll('nav a')).toHaveLength(4)

    // Act: expand
    await toggle.trigger('click')

    // Assert
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.findAll('nav a')).toHaveLength(6)

    // Act: collapse again
    await toggle.trigger('click')

    // Assert
    expect(wrapper.findAll('nav a')).toHaveLength(4)
  })
})
