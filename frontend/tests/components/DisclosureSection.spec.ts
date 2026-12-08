import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DisclosureSection from '../../src/components/DisclosureSection.vue'

// VTU's isVisible() is unreliable on the second toggle of a v-show; read the
// inline style v-show actually sets instead.
function isHidden(wrapper: ReturnType<typeof mount>) {
  const content = wrapper.get('[data-test="content"]').element.parentElement as HTMLElement
  return content.style.display === 'none'
}

function mountSection(props: { defaultOpen?: boolean } = {}) {
  return mount(DisclosureSection, {
    props: { label: 'Beschrijving', ...props },
    slots: { default: '<p data-test="content">inhoud</p>' },
  })
}

describe('DisclosureSection', () => {
  it('should start collapsed with the content hidden', () => {
    // Arrange / Act
    const wrapper = mountSection()

    // Assert
    expect(wrapper.get('button').attributes('aria-expanded')).toBe('false')
    expect(isHidden(wrapper)).toBe(true)
  })

  it('should start open when defaultOpen is set', () => {
    // Arrange / Act
    const wrapper = mountSection({ defaultOpen: true })

    // Assert
    expect(wrapper.get('button').attributes('aria-expanded')).toBe('true')
    expect(isHidden(wrapper)).toBe(false)
  })

  it('should show and hide the content when the row is tapped', async () => {
    // Arrange
    const wrapper = mountSection()

    // Act
    await wrapper.get('button').trigger('click')

    // Assert
    expect(wrapper.get('button').attributes('aria-expanded')).toBe('true')
    expect(isHidden(wrapper)).toBe(false)

    // Act
    await wrapper.get('button').trigger('click')

    // Assert
    expect(isHidden(wrapper)).toBe(true)
  })
})
