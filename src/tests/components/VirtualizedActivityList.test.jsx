import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { useVirtualizer } from '@tanstack/react-virtual'
import VirtualizedActivityList from '../../components/VirtualizedActivityList'

const { measureElementMock } = vi.hoisted(() => ({
  measureElementMock: vi.fn(),
}))

vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: vi.fn(),
}))

const DAY_TITLE = 'Day 1 - Arrival'
const ROW_HEIGHT = 340
const ROW_GAP = 12

function createActivities(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: `activity-${index + 1}`,
    title: `Activity ${index + 1}`,
    notes: '',
    duration: 60,
    cost: 100,
    tags: ['Sightseeing'],
    version: 1,
    lastModifiedAt: '2026-12-12T00:00:00.000Z',
  }))
}

function renderActivity(activity) {
  return (
    <article aria-label={activity.title}>
      <h3>{activity.title}</h3>
      <p>{activity.duration} min</p>
    </article>
  )
}

function mockVirtualRange(startIndex = 0, visibleCount = 6) {
  vi.mocked(useVirtualizer).mockImplementation((options) => {
    const count = options.count

    const indices = Array.from(
      {
        length: Math.min(visibleCount, Math.max(0, count - startIndex)),
      },
      (_, offset) => startIndex + offset
    )

    return {
      getVirtualItems: () =>
        indices.map((index) => ({
          index,
          key: options.getItemKey(index),
          start: index * (ROW_HEIGHT + ROW_GAP),
          size: ROW_HEIGHT,
          end: index * (ROW_HEIGHT + ROW_GAP) + ROW_HEIGHT,
          lane: 0,
        })),

      getTotalSize: () => (count === 0 ? 0 : count * ROW_HEIGHT + (count - 1) * ROW_GAP),

      measureElement: measureElementMock,
    }
  })
}

function renderList(count, overrides = {}) {
  const user = userEvent.setup()

  const props = {
    activities: createActivities(count),
    renderActivity,
    dayTitle: DAY_TITLE,
    ...overrides,
  }

  const result = render(<VirtualizedActivityList {...props} />)

  return {
    ...result,
    user,
    props,
  }
}

function getModeButton() {
  return screen.getByRole('button', {
    name: /Show all activities|Enable optimized scrolling/,
  })
}

function getVirtualRegion() {
  return screen.getByRole('region', {
    name: `${DAY_TITLE} scrollable activities`,
  })
}

function getActivitiesList() {
  return screen.getByRole('list', {
    name: `Activities in ${DAY_TITLE}`,
  })
}

function getVirtualizerOptions() {
  return vi.mocked(useVirtualizer).mock.calls.at(-1)[0]
}

describe('VirtualizedActivityList component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockVirtualRange()
  })

  describe('Normal list rendering', () => {
    it.each([0, 1, 5, 10, 19, 20])('renders all %i activities in normal mode', (count) => {
      renderList(count)

      expect(screen.queryAllByRole('article')).toHaveLength(count)
    })

    it('does not initialize the virtualizer for a small list', () => {
      renderList(5)

      expect(useVirtualizer).not.toHaveBeenCalled()
    })

    it('does not initialize the virtualizer at exactly 20 activities', () => {
      renderList(20)

      expect(useVirtualizer).not.toHaveBeenCalled()
    })

    it('does not show virtualization controls for small lists', () => {
      renderList(10)

      expect(
        screen.queryByRole('button', {
          name: 'Show all activities',
        })
      ).not.toBeInTheDocument()
    })

    it('renders the supplied activity content', () => {
      renderList(3)

      expect(
        screen.getByRole('heading', {
          name: 'Activity 1',
        })
      ).toBeInTheDocument()

      expect(
        screen.getByRole('heading', {
          name: 'Activity 3',
        })
      ).toBeInTheDocument()
    })

    it('preserves the original activity order', () => {
      renderList(3)

      const headings = screen.getAllByRole('heading')

      expect(headings.map((heading) => heading.textContent)).toEqual([
        'Activity 1',
        'Activity 2',
        'Activity 3',
      ])
    })

    it('handles an empty activities array', () => {
      renderList(0)

      expect(screen.queryByRole('article')).not.toBeInTheDocument()
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      expect(useVirtualizer).not.toHaveBeenCalled()
    })
  })

  describe('Virtualization threshold', () => {
    it.each([21, 50, 100, 500])('enables virtualization for %i activities', (count) => {
      renderList(count)

      expect(useVirtualizer).toHaveBeenCalled()

      expect(
        screen.getByRole('button', {
          name: 'Show all activities',
        })
      ).toBeInTheDocument()
    })

    it('passes the complete activity count to the virtualizer', () => {
      renderList(500)

      expect(getVirtualizerOptions().count).toBe(500)
    })

    it('renders only the rows supplied by the virtualizer', () => {
      renderList(500)

      expect(screen.getAllByRole('article')).toHaveLength(6)

      expect(
        screen.queryByRole('heading', {
          name: 'Activity 500',
        })
      ).not.toBeInTheDocument()
    })

    it('does not render all 500 activities in optimized mode', () => {
      renderList(500)

      expect(screen.getAllByRole('article').length).toBeLessThan(500)
    })

    it('displays the total number of available activities', () => {
      renderList(500)

      expect(screen.getByRole('status')).toHaveTextContent('500 activities available')
    })

    it('reports that optimized scrolling is enabled', () => {
      renderList(21)

      expect(screen.getByText('Optimized scrolling is enabled.')).toBeInTheDocument()
    })
  })

  describe('Virtualizer configuration', () => {
    it('uses the expected estimated row size', () => {
      renderList(50)

      expect(getVirtualizerOptions().estimateSize()).toBe(340)
    })

    it('uses four overscan items', () => {
      renderList(50)

      expect(getVirtualizerOptions().overscan).toBe(4)
    })

    it('uses a 12-pixel row gap', () => {
      renderList(50)

      expect(getVirtualizerOptions().gap).toBe(12)
    })

    it('uses activity IDs as stable row keys', () => {
      renderList(50)

      const { getItemKey } = getVirtualizerOptions()

      expect(getItemKey(0)).toBe('activity-1')
      expect(getItemKey(10)).toBe('activity-11')
      expect(getItemKey(49)).toBe('activity-50')
    })

    it('connects the virtualizer to the scrolling region', () => {
      renderList(50)

      expect(getVirtualizerOptions().getScrollElement()).toBe(getVirtualRegion())
    })

    it('connects rendered rows to the measurement callback', () => {
      renderList(50)

      const rows = screen.getAllByRole('listitem')

      rows.forEach((row) => {
        expect(measureElementMock).toHaveBeenCalledWith(row)
      })
    })
  })

  describe('Virtual row rendering', () => {
    it('renders an accessible scrolling region', () => {
      renderList(50)

      expect(getVirtualRegion()).toHaveAccessibleName('Day 1 - Arrival scrollable activities')
    })

    it('renders an accessible activities list', () => {
      renderList(50)

      expect(getActivitiesList()).toHaveAccessibleName('Activities in Day 1 - Arrival')
    })

    it('uses the total virtual height for the list', () => {
      renderList(50)

      const expectedHeight = 50 * ROW_HEIGHT + 49 * ROW_GAP

      expect(getActivitiesList()).toHaveStyle({
        height: `${expectedHeight}px`,
      })
    })

    it('positions virtual rows using translateY', () => {
      renderList(50)

      const rows = screen.getAllByRole('listitem')

      expect(rows[0]).toHaveStyle({
        transform: 'translateY(0px)',
      })

      expect(rows[1]).toHaveStyle({
        transform: 'translateY(352px)',
      })
    })

    it('assigns the correct data indices', () => {
      renderList(50)

      const rows = screen.getAllByRole('listitem')

      rows.forEach((row, index) => {
        expect(row).toHaveAttribute('data-index', String(index))
      })
    })

    it('assigns accessible positions to virtual rows', () => {
      renderList(50)

      const rows = screen.getAllByRole('listitem')

      rows.forEach((row, index) => {
        expect(row).toHaveAttribute('aria-posinset', String(index + 1))
      })
    })

    it('reports the complete list size for virtual rows', () => {
      renderList(500)

      screen.getAllByRole('listitem').forEach((row) => {
        expect(row).toHaveAttribute('aria-setsize', '500')
      })
    })

    it('renders the correct activity for each virtual row index', () => {
      mockVirtualRange(10, 4)

      renderList(50)

      const rows = screen.getAllByRole('listitem')

      expect(rows).toHaveLength(4)

      expect(
        within(rows[0]).getByRole('heading', {
          name: 'Activity 11',
        })
      ).toBeInTheDocument()

      expect(
        within(rows[3]).getByRole('heading', {
          name: 'Activity 14',
        })
      ).toBeInTheDocument()

      expect(rows[0]).toHaveAttribute('aria-posinset', '11')
    })

    it('supports a virtual range near the end of the list', () => {
      mockVirtualRange(497, 6)

      renderList(500)

      expect(screen.getAllByRole('listitem')).toHaveLength(3)

      expect(
        screen.getByRole('heading', {
          name: 'Activity 500',
        })
      ).toBeInTheDocument()
    })

    it('updates rendered rows when the virtual range changes', () => {
      const { rerender, props } = renderList(50)

      expect(
        screen.getByRole('heading', {
          name: 'Activity 1',
        })
      ).toBeInTheDocument()

      mockVirtualRange(20, 6)

      rerender(<VirtualizedActivityList {...props} />)

      expect(
        screen.queryByRole('heading', {
          name: 'Activity 1',
        })
      ).not.toBeInTheDocument()

      expect(
        screen.getByRole('heading', {
          name: 'Activity 21',
        })
      ).toBeInTheDocument()
    })
  })

  describe('Full list mode', () => {
    it('starts with optimized scrolling enabled', () => {
      renderList(50)

      expect(getModeButton()).toHaveAttribute('aria-pressed', 'false')
    })

    it('shows the full list mode instructions', () => {
      renderList(50)

      expect(
        screen.getByText(
          'Use full list mode for unrestricted keyboard navigation and long-distance drag and drop.'
        )
      ).toBeInTheDocument()
    })

    it('enables full list mode when requested', async () => {
      const { user } = renderList(50)

      await user.click(getModeButton())

      expect(screen.getByText('Full list mode is enabled.')).toBeInTheDocument()
    })

    it.each([21, 50, 100, 500])('renders all %i activities in full list mode', async (count) => {
      const { user } = renderList(count)

      await user.click(getModeButton())

      expect(screen.getAllByRole('article')).toHaveLength(count)

      expect(screen.getAllByRole('listitem')).toHaveLength(count)
    })

    it('renders the last activity in full list mode', async () => {
      const { user } = renderList(500)

      await user.click(getModeButton())

      expect(
        screen.getByRole('heading', {
          name: 'Activity 500',
        })
      ).toBeInTheDocument()
    })

    it('removes the virtual scrolling region in full list mode', async () => {
      const { user } = renderList(50)

      await user.click(getModeButton())

      expect(
        screen.queryByRole('region', {
          name: `${DAY_TITLE} scrollable activities`,
        })
      ).not.toBeInTheDocument()
    })

    it('updates the accessible pressed state in full list mode', async () => {
      const { user } = renderList(50)

      await user.click(getModeButton())

      expect(getModeButton()).toHaveAttribute('aria-pressed', 'true')
    })

    it('changes the button label in full list mode', async () => {
      const { user } = renderList(50)

      await user.click(getModeButton())

      expect(getModeButton()).toHaveTextContent('Enable optimized scrolling')
    })

    it('hides the full list instructions after switching modes', async () => {
      const { user } = renderList(50)

      await user.click(getModeButton())

      expect(
        screen.queryByText(/Use full list mode for unrestricted keyboard navigation/)
      ).not.toBeInTheDocument()
    })

    it('preserves the reported activity count in full list mode', async () => {
      const { user } = renderList(50)

      await user.click(getModeButton())

      expect(screen.getByRole('status')).toHaveTextContent('50 activities available')
    })

    it('preserves accessible list semantics in full list mode', async () => {
      const { user } = renderList(50)

      await user.click(getModeButton())

      expect(getActivitiesList()).toBeInTheDocument()

      expect(within(getActivitiesList()).getAllByRole('listitem')).toHaveLength(50)
    })

    it('does not add virtual row transforms in full list mode', async () => {
      const { user } = renderList(50)

      await user.click(getModeButton())

      const firstRow = screen.getAllByRole('listitem')[0]

      expect(firstRow).not.toHaveClass('absolute')
      expect(firstRow.style.transform).toBe('')
    })
  })

  describe('Switching back to optimized mode', () => {
    it('returns to optimized scrolling', async () => {
      const { user } = renderList(50)

      await user.click(getModeButton())
      await user.click(getModeButton())

      expect(screen.getByText('Optimized scrolling is enabled.')).toBeInTheDocument()
    })

    it('restores the virtual scrolling region', async () => {
      const { user } = renderList(50)

      await user.click(getModeButton())
      await user.click(getModeButton())

      expect(getVirtualRegion()).toBeInTheDocument()
    })

    it('renders fewer rows after returning to optimized mode', async () => {
      const { user } = renderList(500)

      await user.click(getModeButton())

      expect(screen.getAllByRole('article')).toHaveLength(500)

      await user.click(getModeButton())

      expect(screen.getAllByRole('article')).toHaveLength(6)
    })

    it('resets the button pressed state', async () => {
      const { user } = renderList(50)

      await user.click(getModeButton())
      await user.click(getModeButton())

      expect(getModeButton()).toHaveAttribute('aria-pressed', 'false')
    })

    it('supports repeated switching between both display modes', async () => {
      const { user } = renderList(21)

      for (let index = 0; index < 3; index += 1) {
        await user.click(getModeButton())

        expect(screen.getAllByRole('article')).toHaveLength(21)

        await user.click(getModeButton())

        expect(screen.getAllByRole('article')).toHaveLength(6)
      }
    })
  })

  describe('Accessibility and keyboard interaction', () => {
    it('makes the virtual scrolling region keyboard focusable', () => {
      renderList(50)

      expect(getVirtualRegion()).toHaveAttribute('tabindex', '0')
    })

    it('uses a non-submit mode toggle button', () => {
      renderList(50)

      expect(getModeButton()).toHaveAttribute('type', 'button')
    })

    it('supports keyboard navigation to the mode button', async () => {
      const { user } = renderList(50)

      await user.tab()

      expect(getModeButton()).toHaveFocus()
    })

    it('supports keyboard navigation to the scrolling region', async () => {
      const { user } = renderList(50)

      await user.tab()
      await user.tab()

      expect(getVirtualRegion()).toHaveFocus()
    })

    it.each(['{Enter}', ' '])('supports switching display modes using %s', async (key) => {
      const { user } = renderList(21)

      getModeButton().focus()

      await user.keyboard(key)

      expect(screen.getByText('Full list mode is enabled.')).toBeInTheDocument()
    })

    it('provides the correct accessible total for a large list', () => {
      renderList(500)

      const firstRow = screen.getAllByRole('listitem')[0]

      expect(firstRow).toHaveAttribute('aria-posinset', '1')
      expect(firstRow).toHaveAttribute('aria-setsize', '500')
    })
  })

  describe('Activity list updates', () => {
    it('enables virtualization when the list grows beyond 20 items', () => {
      const { rerender, props } = renderList(20)

      expect(useVirtualizer).not.toHaveBeenCalled()

      rerender(<VirtualizedActivityList {...props} activities={createActivities(21)} />)

      expect(useVirtualizer).toHaveBeenCalled()
      expect(getModeButton()).toBeInTheDocument()
    })

    it('returns to normal rendering when activity count decreases', () => {
      const { rerender, props } = renderList(50)

      rerender(<VirtualizedActivityList {...props} activities={createActivities(10)} />)

      expect(screen.getAllByRole('article')).toHaveLength(10)

      expect(
        screen.queryByRole('button', {
          name: 'Show all activities',
        })
      ).not.toBeInTheDocument()
    })

    it('updates the displayed count when activities are added', () => {
      const { rerender, props } = renderList(50)

      rerender(<VirtualizedActivityList {...props} activities={createActivities(75)} />)

      expect(screen.getByRole('status')).toHaveTextContent('75 activities available')

      expect(getVirtualizerOptions().count).toBe(75)
    })

    it('updates the accessible list size when activities change', () => {
      const { rerender, props } = renderList(50)

      rerender(<VirtualizedActivityList {...props} activities={createActivities(100)} />)

      screen.getAllByRole('listitem').forEach((row) => {
        expect(row).toHaveAttribute('aria-setsize', '100')
      })
    })

    it('updates the accessible labels when the day title changes', () => {
      const { rerender, props } = renderList(50)

      rerender(<VirtualizedActivityList {...props} dayTitle="Explore Cairo" />)

      expect(
        screen.getByRole('region', {
          name: 'Explore Cairo scrollable activities',
        })
      ).toBeInTheDocument()

      expect(
        screen.getByRole('list', {
          name: 'Activities in Explore Cairo',
        })
      ).toBeInTheDocument()
    })

    it('renders updated activity content', () => {
      const { rerender, props } = renderList(50)

      const activities = props.activities.map((activity, index) =>
        index === 0
          ? {
              ...activity,
              title: 'Updated Activity',
            }
          : activity
      )

      rerender(<VirtualizedActivityList {...props} activities={activities} />)

      expect(
        screen.getByRole('heading', {
          name: 'Updated Activity',
        })
      ).toBeInTheDocument()
    })

    it('preserves full list mode when activities are added', async () => {
      const { user, rerender, props } = renderList(21)

      await user.click(getModeButton())

      rerender(<VirtualizedActivityList {...props} activities={createActivities(30)} />)

      expect(screen.getByText('Full list mode is enabled.')).toBeInTheDocument()

      expect(screen.getAllByRole('article')).toHaveLength(30)
    })

    it('handles the activity list becoming empty', () => {
      const { rerender, props } = renderList(50)

      rerender(<VirtualizedActivityList {...props} activities={[]} />)

      expect(screen.queryByRole('article')).not.toBeInTheDocument()

      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    it('does not mutate activities when switching display modes', async () => {
      const activities = createActivities(50)
      const original = structuredClone(activities)

      const { user } = renderList(50, {
        activities,
      })

      await user.click(getModeButton())
      await user.click(getModeButton())

      expect(activities).toEqual(original)
    })
  })
})
