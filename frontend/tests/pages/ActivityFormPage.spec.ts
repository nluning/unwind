import { describe, it, expect, vi } from 'vitest'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ActivityFormPage from '../../src/pages/ActivityFormPage.vue'
import IconButton from '../../src/components/IconButton.vue'
import ToggleButton from '../../src/components/ToggleButton.vue'
import StressRangePicker from '../../src/components/StressRangePicker.vue'
import DisclosureSection from '../../src/components/DisclosureSection.vue'
import TextField from '../../src/components/TextField.vue'
import { NetworkError } from '../../src/api/client'
import { useActivities } from '../../src/composables/useActivities'
import { makeUseActivitiesMock } from '../../src/composables/__mocks__/useActivities'
import type { Activity } from '../../src/types/activity'

vi.mock('../../src/composables/useActivities')
vi.mock('vue-router', () => ({ useRoute: vi.fn(), useRouter: vi.fn() }))

const existingActivity = {
  id: '2',
  title: 'Eigen activiteit',
  description: 'Zelf toegevoegd',
  suggested_duration: 20,
  min_stress_level: 2,
  max_stress_level: 4,
  categories: ['Hands'],
  source: 'user',
} as unknown as Activity

function mockRoute(params: Record<string, string> = {}) {
  vi.mocked(useRoute).mockReturnValue({ params } as unknown as ReturnType<typeof useRoute>)
}

// PageShell has no script — just a slot — so shallowMount stubs it into an
// empty tag unless the default slot is forced to render. onMounted awaits
// even when no real await is hit internally, so every call flushes pending
// promises before the form (behind `ready`) is usable.
async function mountPage() {
  const wrapper = shallowMount(ActivityFormPage, {
    global: { renderStubDefaultSlot: true },
  })
  await flushPromises()
  return wrapper
}

describe('ActivityFormPage', () => {
  it('should create a new activity with the selected category and navigate to the list', async () => {
    // Arrange
    mockRoute()
    const createActivity = vi.fn().mockResolvedValue(undefined)
    vi.mocked(useActivities).mockReturnValue(
      makeUseActivitiesMock({ createActivity }),
    )
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push, replace: vi.fn() } as unknown as ReturnType<typeof useRouter>)
    const wrapper = await mountPage()
    await wrapper.findComponent(ToggleButton).vm.$emit('click')

    // Act
    await wrapper.find('form').trigger('submit')

    // Assert
    expect(createActivity).toHaveBeenCalledWith(
      expect.objectContaining({ category_ids: [1] }),
    )
    expect(push).toHaveBeenCalledWith('/activities')
  })

  it('should prefill the form when editing an existing activity', async () => {
    // Arrange
    mockRoute({ id: '2' })
    vi.mocked(useActivities).mockReturnValue(
      makeUseActivitiesMock({ activities: ref([existingActivity]) }),
    )
    vi.mocked(useRouter).mockReturnValue({
      push: vi.fn(),
      replace: vi.fn(),
    } as unknown as ReturnType<typeof useRouter>)

    // Act
    const wrapper = await mountPage()

    // Assert
    expect(wrapper.findAllComponents(TextField)[0]!.props('modelValue')).toBe('Eigen activiteit')
  })

  it('should redirect to the list when editing an unknown activity id', async () => {
    // Arrange
    mockRoute({ id: 'missing' })
    vi.mocked(useActivities).mockReturnValue(
      makeUseActivitiesMock({ activities: ref([existingActivity]) }),
    )
    const replace = vi.fn()
    vi.mocked(useRouter).mockReturnValue({
      push: vi.fn(),
      replace,
    } as unknown as ReturnType<typeof useRouter>)

    // Act
    await mountPage()

    // Assert
    expect(replace).toHaveBeenCalledWith('/activities')
  })

  it('should save every stress level (1 to 5) when the user does not choose', async () => {
    // Arrange
    mockRoute()
    const createActivity = vi.fn().mockResolvedValue(undefined)
    vi.mocked(useActivities).mockReturnValue(makeUseActivitiesMock({ createActivity }))
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), replace: vi.fn() } as unknown as ReturnType<typeof useRouter>)
    const wrapper = await mountPage()

    // Act
    await wrapper.find('form').trigger('submit')

    // Assert
    expect(createActivity).toHaveBeenCalledWith(
      expect.objectContaining({ min_stress_level: 1, max_stress_level: 5 }),
    )
  })

  it('should save the stress range chosen in the picker', async () => {
    // Arrange
    mockRoute()
    const createActivity = vi.fn().mockResolvedValue(undefined)
    vi.mocked(useActivities).mockReturnValue(makeUseActivitiesMock({ createActivity }))
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), replace: vi.fn() } as unknown as ReturnType<typeof useRouter>)
    const wrapper = await mountPage()
    const picker = wrapper.findComponent(StressRangePicker)

    // Act
    picker.vm.$emit('update:min', 2)
    picker.vm.$emit('update:max', 4)
    await wrapper.vm.$nextTick()
    await wrapper.find('form').trigger('submit')

    // Assert
    expect(createActivity).toHaveBeenCalledWith(
      expect.objectContaining({ min_stress_level: 2, max_stress_level: 4 }),
    )
  })

  it('should hide the optional sections until tapped, but open them when editing filled-in values', async () => {
    // Arrange
    mockRoute({ id: '2' })
    vi.mocked(useActivities).mockReturnValue(
      makeUseActivitiesMock({ activities: ref([existingActivity]) }),
    )
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), replace: vi.fn() } as unknown as ReturnType<typeof useRouter>)

    // Act
    const wrapper = await mountPage()
    const sections = wrapper.findAllComponents(DisclosureSection)

    // Assert: description, duration (20), stress (2–4) and categories (Hands) all have content
    expect(sections.map((section) => section.props('defaultOpen'))).toEqual([true, true, true, true])
  })

  it('should tell the user they are offline when saving fails without a connection', async () => {
    // Arrange
    mockRoute()
    const createActivity = vi.fn().mockRejectedValue(new NetworkError(new TypeError('Failed to fetch')))
    vi.mocked(useActivities).mockReturnValue(makeUseActivitiesMock({ createActivity }))
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push, replace: vi.fn() } as unknown as ReturnType<typeof useRouter>)
    const wrapper = await mountPage()
    await wrapper.findComponent(ToggleButton).vm.$emit('click')

    // Act
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    // Assert
    expect(wrapper.text()).toContain('activitiesList.form.offlineError')
    expect(push).not.toHaveBeenCalled()
  })

  it('should show the generic save error when the server rejects the save', async () => {
    // Arrange
    mockRoute()
    const createActivity = vi.fn().mockRejectedValue(new Error('boom'))
    vi.mocked(useActivities).mockReturnValue(makeUseActivitiesMock({ createActivity }))
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), replace: vi.fn() } as unknown as ReturnType<typeof useRouter>)
    const wrapper = await mountPage()
    await wrapper.findComponent(ToggleButton).vm.$emit('click')

    // Act
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    // Assert
    expect(wrapper.text()).toContain('activitiesList.form.saveError')
  })

  it('should let the user cancel back to the list', async () => {
    // Arrange
    mockRoute()
    vi.mocked(useActivities).mockReturnValue(makeUseActivitiesMock())
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push, replace: vi.fn() } as unknown as ReturnType<typeof useRouter>)
    const wrapper = await mountPage()

    // Act
    wrapper
      .findAllComponents(IconButton)
      .find((button) => button.attributes('data-test') === 'cancel')!
      .vm.$emit('click')

    // Assert
    expect(push).toHaveBeenCalledWith('/activities')
  })

  it('should save through the icon-only save button', async () => {
    // Arrange
    mockRoute()
    const createActivity = vi.fn().mockResolvedValue(undefined)
    vi.mocked(useActivities).mockReturnValue(makeUseActivitiesMock({ createActivity }))
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), replace: vi.fn() } as unknown as ReturnType<typeof useRouter>)
    const wrapper = await mountPage()

    // Act
    wrapper
      .findAllComponents(IconButton)
      .find((button) => button.attributes('data-test') === 'save')!
      .vm.$emit('click')
    await flushPromises()

    // Assert
    expect(createActivity).toHaveBeenCalledOnce()
  })

  it('should name every category toggle by aria-label instead of text', async () => {
    // Arrange
    mockRoute()
    vi.mocked(useActivities).mockReturnValue(makeUseActivitiesMock())
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), replace: vi.fn() } as unknown as ReturnType<typeof useRouter>)

    // Act
    const wrapper = await mountPage()
    const toggles = wrapper.findAllComponents(ToggleButton)

    // Assert
    expect(toggles).toHaveLength(3)
    for (const toggle of toggles) {
      expect(toggle.attributes('aria-label')).toMatch(/^categories\./)
    }
  })
})
