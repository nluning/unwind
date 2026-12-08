import { describe, it, expect, vi } from 'vitest'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { NetworkError } from '../../src/api/client'
import { nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import ActivitiesListPage from '../../src/pages/ActivitiesListPage.vue'
import ActivityChips from '../../src/components/ActivityChips.vue'
import ConfirmDeleteButton from '../../src/components/ConfirmDeleteButton.vue'
import IconButton from '../../src/components/IconButton.vue'
import { useActivities } from '../../src/composables/useActivities'
import { makeUseActivitiesMock } from '../../src/composables/__mocks__/useActivities'
import type { Activity } from '../../src/types/activity'

vi.mock('../../src/composables/useActivities')
vi.mock('../../src/composables/useActivityTranslation')
vi.mock('vue-router', () => ({ useRouter: vi.fn() }))

const baseActivity = {
  id: '1',
  title: 'Even wandelen',
  description: 'Rondje om het blok',
  suggested_duration: 15,
  min_stress_level: 1,
  max_stress_level: 5,
  categories: ['Hands', 'Heart'],
  source: 'base',
} as unknown as Activity

const ownActivity = {
  ...baseActivity,
  id: '2',
  title: 'Eigen activiteit',
  source: 'user',
} as unknown as Activity

// PageShell has no script — just a slot — so shallowMount stubs it into an
// empty tag unless the default slot is forced to render. StateMessage is left
// un-stubbed too: its `#action` named slot (the "new activity" button)
// doesn't render via renderStubDefaultSlot, which only covers the default slot.
function mountPage() {
  return shallowMount(ActivitiesListPage, {
    global: { renderStubDefaultSlot: true, stubs: { StateMessage: false } },
  })
}

function findToggle(wrapper: ReturnType<typeof mountPage>) {
  return wrapper
    .findAllComponents(IconButton)
    .find((button) => ['activitiesList.showMore', 'activitiesList.showLess'].includes(button.props('label')))!
}

async function expandCard(wrapper: ReturnType<typeof mountPage>) {
  findToggle(wrapper).vm.$emit('click')
  await nextTick()
}

describe('ActivitiesListPage', () => {
  it('should show the empty state and let the user create their first activity', async () => {
    // Arrange
    vi.mocked(useActivities).mockReturnValue(makeUseActivitiesMock({ activities: ref([]) }))
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push } as unknown as ReturnType<typeof useRouter>)
    const wrapper = mountPage()

    // Act
    await wrapper.find('button').trigger('click')

    // Assert
    expect(push).toHaveBeenCalledWith('/activities/new')
  })

  it('should show only the title and a show-more button on a collapsed card', () => {
    // Arrange
    vi.mocked(useActivities).mockReturnValue(
      makeUseActivitiesMock({ activities: ref([ownActivity]) }),
    )

    // Act
    const wrapper = mountPage()

    // Assert
    expect(wrapper.text()).toContain('Eigen activiteit')
    expect(wrapper.text()).not.toContain('Rondje om het blok')
    expect(wrapper.findComponent(ActivityChips).exists()).toBe(false)
    expect(wrapper.findComponent(ConfirmDeleteButton).exists()).toBe(false)
    expect(wrapper.findAllComponents(IconButton).map((button) => button.props('label')))
      .not.toContain('activitiesList.editButton')
    expect(findToggle(wrapper).attributes('aria-expanded')).toBe('false')
  })

  it('should reveal the description, pills and actions when the card is expanded', async () => {
    // Arrange
    vi.mocked(useActivities).mockReturnValue(
      makeUseActivitiesMock({ activities: ref([ownActivity]) }),
    )
    const wrapper = mountPage()

    // Act
    await expandCard(wrapper)

    // Assert
    expect(wrapper.text()).toContain('Rondje om het blok')
    expect(wrapper.findComponent(ActivityChips).props()).toMatchObject({
      duration: 15,
      categories: ['Hands', 'Heart'],
    })
    expect(wrapper.findComponent(ConfirmDeleteButton).exists()).toBe(true)
    expect(findToggle(wrapper).attributes('aria-expanded')).toBe('true')
    expect(findToggle(wrapper).props('label')).toBe('activitiesList.showLess')
  })

  it('should hide the details again when the card is collapsed', async () => {
    // Arrange
    vi.mocked(useActivities).mockReturnValue(
      makeUseActivitiesMock({ activities: ref([ownActivity]) }),
    )
    const wrapper = mountPage()
    await expandCard(wrapper)

    // Act
    await expandCard(wrapper)

    // Assert
    expect(wrapper.text()).not.toContain('Rondje om het blok')
    expect(wrapper.findComponent(ConfirmDeleteButton).exists()).toBe(false)
    expect(findToggle(wrapper).props('label')).toBe('activitiesList.showMore')
  })

  it('should expand only the card that was toggled', async () => {
    // Arrange
    vi.mocked(useActivities).mockReturnValue(
      makeUseActivitiesMock({ activities: ref([baseActivity, ownActivity]) }),
    )
    const wrapper = mountPage()

    // Act
    await expandCard(wrapper)

    // Assert
    expect(wrapper.findAllComponents(ActivityChips)).toHaveLength(1)
  })

  it('should hide the edit button for base-library activities', async () => {
    // Arrange
    vi.mocked(useActivities).mockReturnValue(
      makeUseActivitiesMock({ activities: ref([baseActivity]) }),
    )
    const wrapper = mountPage()

    // Act
    await expandCard(wrapper)

    // Assert
    expect(wrapper.text()).not.toContain('activitiesList.editButton')
  })

  it("should let the user edit one of their own activities", async () => {
    // Arrange
    vi.mocked(useActivities).mockReturnValue(
      makeUseActivitiesMock({ activities: ref([ownActivity]) }),
    )
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push } as unknown as ReturnType<typeof useRouter>)
    const wrapper = mountPage()
    await expandCard(wrapper)

    // Act
    const editButton = wrapper
      .findAllComponents(IconButton)
      .find((button) => button.props('label') === 'activitiesList.editButton')
    editButton!.vm.$emit('click')

    // Assert
    expect(push).toHaveBeenCalledWith('/activities/2/edit')
  })

  it('should let the user delete an activity', async () => {
    // Arrange
    const deleteActivity = vi.fn().mockResolvedValue(undefined)
    vi.mocked(useActivities).mockReturnValue(
      makeUseActivitiesMock({ activities: ref([baseActivity]), deleteActivity }),
    )
    const wrapper = mountPage()
    await expandCard(wrapper)

    // Act
    wrapper.findComponent(ConfirmDeleteButton).vm.$emit('confirm')

    // Assert
    expect(deleteActivity).toHaveBeenCalledWith('1')
  })

  it('should tell the user they are offline when a delete fails without a connection', async () => {
    // Arrange
    const deleteActivity = vi.fn().mockRejectedValue(new NetworkError(new TypeError('Failed to fetch')))
    vi.mocked(useActivities).mockReturnValue(
      makeUseActivitiesMock({ activities: ref([baseActivity]), deleteActivity }),
    )
    const wrapper = mountPage()
    await expandCard(wrapper)

    // Act
    wrapper.findComponent(ConfirmDeleteButton).vm.$emit('confirm')
    await flushPromises()

    // Assert
    expect(wrapper.text()).toContain('activitiesList.deleteOffline')
  })

  it('should not claim to be offline when a delete fails for another reason', async () => {
    // Arrange
    const deleteActivity = vi.fn().mockRejectedValue(new Error('boom'))
    vi.mocked(useActivities).mockReturnValue(
      makeUseActivitiesMock({ activities: ref([baseActivity]), deleteActivity }),
    )
    const wrapper = mountPage()
    await expandCard(wrapper)

    // Act
    wrapper.findComponent(ConfirmDeleteButton).vm.$emit('confirm')
    await flushPromises()

    // Assert
    expect(wrapper.text()).not.toContain('activitiesList.deleteOffline')
  })
})
