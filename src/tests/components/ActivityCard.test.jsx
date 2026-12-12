import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import ActivityCard from '../../components/ActivityCard'
import { useSettings } from '../../context/SettingsContext'

vi.mock('../../context/SettingsContext', () => ({
  useSettings: vi.fn(),
}))

const SAMPLE_ACTIVITY = {
  id: 'activity-1',
  title: 'Nile Cruise',
  notes: 'Enjoy a sunset cruise on the Nile.',
  duration: 90,
  cost: 600,
  tags: ['Sightseeing'],
  version: 1,
  lastModifiedAt: '2026-12-07T00:00:00.000Z',
}

const TAGS = ['Transit', 'Food', 'Sightseeing', 'Hotel']

const MOVE_CONTROLS = [
  ['canMoveLeft', 'onMoveLeft', 'to previous day'],
  ['canMoveUp', 'onMoveUp', 'up'],
  ['canMoveDown', 'onMoveDown', 'down'],
  ['canMoveRight', 'onMoveRight', 'to next day'],
]

function renderCard(overrides = {}) {
  const user = userEvent.setup()

  const callbacks = {
    onView: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onMoveUp: vi.fn(),
    onMoveDown: vi.fn(),
    onMoveLeft: vi.fn(),
    onMoveRight: vi.fn(),
  }

  const props = {
    activity: structuredClone(SAMPLE_ACTIVITY),
    dayId: 'day-1',
    ...callbacks,
    ...overrides,
  }

  const result = render(<ActivityCard {...props} />)

  return {
    ...result,
    user,
    props,
    ...callbacks,
    card: screen.getByRole('article'),
    dragHandle: screen.getByText('Drag to move').parentElement,
  }
}

function getMoveButton(direction, title = SAMPLE_ACTIVITY.title) {
  return screen.getByRole('button', {
    name: `Move ${title} ${direction}`,
  })
}

function createDataTransfer() {
  return {
    effectAllowed: 'none',
    dropEffect: 'none',
    setData: vi.fn(),
    getData: vi.fn(),
    types: [],
  }
}

describe('ActivityCard component', () => {
  beforeEach(() => {
    vi.mocked(useSettings).mockReturnValue({
      currency: 'EGP',
    })
  })

  describe('Activity rendering', () => {
    it('renders an article element', () => {
      const { card } = renderCard()

      expect(card.tagName).toBe('ARTICLE')
    })

    it('renders the activity title', () => {
      renderCard()

      expect(
        screen.getByRole('heading', {
          name: SAMPLE_ACTIVITY.title,
          level: 3,
        })
      ).toBeInTheDocument()
    })

    it('renders the activity notes', () => {
      renderCard()

      expect(screen.getByText(SAMPLE_ACTIVITY.notes)).toBeInTheDocument()
    })

    it('renders the activity duration', () => {
      renderCard()

      expect(screen.getByText('90 min')).toBeInTheDocument()
    })

    it('renders the activity cost', () => {
      renderCard()

      expect(screen.getByText('600 EGP')).toBeInTheDocument()
    })

    it.each(['', null, undefined])('displays fallback text when notes are %s', (notes) => {
      renderCard({
        activity: {
          ...SAMPLE_ACTIVITY,
          notes,
        },
      })

      expect(screen.getByText('No notes provided.')).toBeInTheDocument()
    })

    it('supports multiline activity notes', () => {
      const notes = 'First line\nSecond line'

      renderCard({
        activity: {
          ...SAMPLE_ACTIVITY,
          notes,
        },
      })

      const paragraph = screen.getByText('First line Second line')

      expect(paragraph.textContent).toBe(notes)
      expect(paragraph).toHaveClass('whitespace-pre-wrap')
    })

    it('supports Arabic activity titles', () => {
      renderCard({
        activity: {
          ...SAMPLE_ACTIVITY,
          title: 'رحلة نيلية',
        },
      })

      expect(
        screen.getByRole('heading', {
          name: 'رحلة نيلية',
        })
      ).toBeInTheDocument()
    })

    it('supports long activity titles', () => {
      const title = 'A'.repeat(100)

      renderCard({
        activity: {
          ...SAMPLE_ACTIVITY,
          title,
        },
      })

      expect(
        screen.getByRole('heading', {
          name: title,
        })
      ).toBeInTheDocument()
    })

    it('does not call action callbacks during rendering', () => {
      const result = renderCard()

      expect(result.onView).not.toHaveBeenCalled()
      expect(result.onEdit).not.toHaveBeenCalled()
      expect(result.onDelete).not.toHaveBeenCalled()
      expect(result.onMoveUp).not.toHaveBeenCalled()
      expect(result.onMoveDown).not.toHaveBeenCalled()
      expect(result.onMoveLeft).not.toHaveBeenCalled()
      expect(result.onMoveRight).not.toHaveBeenCalled()
    })
  })

  describe('Category tags', () => {
    it.each(TAGS)('renders the %s category', (tag) => {
      renderCard({
        activity: {
          ...SAMPLE_ACTIVITY,
          tags: [tag],
        },
      })

      expect(screen.getByText(tag)).toBeInTheDocument()
    })

    it('renders multiple categories', () => {
      renderCard({
        activity: {
          ...SAMPLE_ACTIVITY,
          tags: TAGS,
        },
      })

      TAGS.forEach((tag) => {
        expect(screen.getByText(tag)).toBeInTheDocument()
      })
    })

    it('supports an activity without category tags', () => {
      renderCard({
        activity: {
          ...SAMPLE_ACTIVITY,
          tags: [],
        },
      })

      TAGS.forEach((tag) => {
        expect(screen.queryByText(tag)).not.toBeInTheDocument()
      })
    })

    it.each([
      ['Transit', 'bg-blue-100'],
      ['Food', 'bg-amber-100'],
      ['Hotel', 'bg-purple-100'],
      ['Sightseeing', 'bg-teal-100'],
    ])('applies the appropriate style to %s', (tag, expectedClass) => {
      renderCard({
        activity: {
          ...SAMPLE_ACTIVITY,
          tags: [tag],
        },
      })

      expect(screen.getByText(tag)).toHaveClass(expectedClass)
    })

    it('uses a fallback style for unknown categories', () => {
      renderCard({
        activity: {
          ...SAMPLE_ACTIVITY,
          tags: ['Adventure'],
        },
      })

      expect(screen.getByText('Adventure')).toHaveClass('bg-slate-100')
    })
  })

  describe('Duration and cost', () => {
    it.each([1, 30, 60, 120, 1440])('displays an activity duration of %i minutes', (duration) => {
      renderCard({
        activity: {
          ...SAMPLE_ACTIVITY,
          duration,
        },
      })

      expect(screen.getByText(`${duration} min`)).toBeInTheDocument()
    })

    it.each([
      [0, '0 EGP'],
      [0.5, '0.5 EGP'],
      [125.75, '125.75 EGP'],
      [1500, '1,500 EGP'],
      [100000, '100,000 EGP'],
    ])('formats cost %s correctly', (cost, expected) => {
      renderCard({
        activity: {
          ...SAMPLE_ACTIVITY,
          cost,
        },
      })

      expect(screen.getByText(expected)).toBeInTheDocument()
    })
  })

  describe('Currency handling', () => {
    it.each([
      ['EGP', '600 EGP'],
      ['USD', '12 USD'],
      ['EUR', '10.91 EUR'],
    ])('displays the correct amount in %s', (currency, expected) => {
      vi.mocked(useSettings).mockReturnValue({
        currency,
      })

      renderCard()

      expect(screen.getByText(expected)).toBeInTheDocument()
    })

    it('falls back to EGP for unsupported currencies', () => {
      vi.mocked(useSettings).mockReturnValue({
        currency: 'GBP',
      })

      renderCard()

      expect(screen.getByText('600 EGP')).toBeInTheDocument()
    })

    it('does not modify the original activity cost', () => {
      const activity = structuredClone(SAMPLE_ACTIVITY)

      vi.mocked(useSettings).mockReturnValue({
        currency: 'USD',
      })

      renderCard({ activity })

      expect(screen.getByText('12 USD')).toBeInTheDocument()
      expect(activity.cost).toBe(600)
    })
  })

  describe('Activity actions', () => {
    it.each(['View', 'Edit', 'Delete'])('renders the %s button', (action) => {
      renderCard()

      expect(
        screen.getByRole('button', {
          name: `${action} Nile Cruise`,
        })
      ).toBeEnabled()
    })

    it.each([
      ['View', 'onView'],
      ['Edit', 'onEdit'],
      ['Delete', 'onDelete'],
    ])('calls the correct callback when %s is clicked', async (action, callback) => {
      const result = renderCard()

      await result.user.click(
        screen.getByRole('button', {
          name: `${action} Nile Cruise`,
        })
      )

      expect(result[callback]).toHaveBeenCalledTimes(1)
    })

    it('calls only onView when View is clicked', async () => {
      const result = renderCard()

      await result.user.click(
        screen.getByRole('button', {
          name: 'View Nile Cruise',
        })
      )

      expect(result.onView).toHaveBeenCalledTimes(1)
      expect(result.onEdit).not.toHaveBeenCalled()
      expect(result.onDelete).not.toHaveBeenCalled()
    })

    it('calls only onEdit when Edit is clicked', async () => {
      const result = renderCard()

      await result.user.click(
        screen.getByRole('button', {
          name: 'Edit Nile Cruise',
        })
      )

      expect(result.onEdit).toHaveBeenCalledTimes(1)
      expect(result.onView).not.toHaveBeenCalled()
      expect(result.onDelete).not.toHaveBeenCalled()
    })

    it('calls only onDelete when Delete is clicked', async () => {
      const result = renderCard()

      await result.user.click(
        screen.getByRole('button', {
          name: 'Delete Nile Cruise',
        })
      )

      expect(result.onDelete).toHaveBeenCalledTimes(1)
      expect(result.onView).not.toHaveBeenCalled()
      expect(result.onEdit).not.toHaveBeenCalled()
    })
  })

  describe('Movement controls', () => {
    it('renders the movement instructions', () => {
      renderCard()

      expect(screen.getByText('Move Activity')).toBeInTheDocument()

      expect(
        screen.getByText('Use the arrows to reorder activities or move them between days.')
      ).toBeInTheDocument()
    })

    it.each(MOVE_CONTROLS)('disables %s by default', (_flag, _callback, direction) => {
      renderCard()

      expect(getMoveButton(direction)).toBeDisabled()
    })

    it.each(MOVE_CONTROLS)(
      'enables the corresponding button when %s is true',
      (flag, _callback, direction) => {
        renderCard({
          [flag]: true,
        })

        expect(getMoveButton(direction)).toBeEnabled()
      }
    )

    it.each(MOVE_CONTROLS)(
      'calls the correct movement callback when %s is enabled',
      async (flag, callback, direction) => {
        const result = renderCard({
          [flag]: true,
        })

        await result.user.click(getMoveButton(direction))

        expect(result[callback]).toHaveBeenCalledTimes(1)

        MOVE_CONTROLS.forEach(([, otherCallback]) => {
          if (otherCallback !== callback) {
            expect(result[otherCallback]).not.toHaveBeenCalled()
          }
        })
      }
    )

    it.each(MOVE_CONTROLS)(
      'does not trigger movement when %s is false',
      async (flag, callback, direction) => {
        const result = renderCard({
          [flag]: false,
        })

        await result.user.click(getMoveButton(direction))

        expect(result[callback]).not.toHaveBeenCalled()
      }
    )

    it('enables all movement controls when allowed', () => {
      renderCard({
        canMoveUp: true,
        canMoveDown: true,
        canMoveLeft: true,
        canMoveRight: true,
      })

      MOVE_CONTROLS.forEach(([, , direction]) => {
        expect(getMoveButton(direction)).toBeEnabled()
      })
    })

    it('supports independent movement permissions', () => {
      renderCard({
        canMoveUp: false,
        canMoveDown: true,
        canMoveLeft: false,
        canMoveRight: true,
      })

      expect(getMoveButton('up')).toBeDisabled()
      expect(getMoveButton('down')).toBeEnabled()

      expect(getMoveButton('to previous day')).toBeDisabled()

      expect(getMoveButton('to next day')).toBeEnabled()
    })
  })

  describe('Drag and drop', () => {
    it('renders a drag handle', () => {
      const { dragHandle } = renderCard()

      expect(dragHandle).toHaveClass('drag-handle')
    })

    it('enables dragging when a day ID exists', () => {
      const { dragHandle } = renderCard()

      expect(dragHandle).toHaveAttribute('draggable', 'true')
    })

    it.each([undefined, null, ''])('disables dragging when dayId is %s', (dayId) => {
      const { dragHandle } = renderCard({ dayId })

      expect(dragHandle).toHaveAttribute('draggable', 'false')
    })

    it('does not make the entire article draggable', () => {
      const { card } = renderCard()

      expect(card).not.toHaveAttribute('draggable', 'true')
    })

    it('stores the activity and source day IDs on drag start', () => {
      const { dragHandle } = renderCard()
      const dataTransfer = createDataTransfer()

      fireEvent.dragStart(dragHandle, { dataTransfer })

      expect(dataTransfer.setData).toHaveBeenCalledWith(
        'application/x-tripwise-activity',
        JSON.stringify({
          activityId: 'activity-1',
          sourceDayId: 'day-1',
        })
      )
    })

    it('sets the allowed drag operation to move', () => {
      const { dragHandle } = renderCard()
      const dataTransfer = createDataTransfer()

      fireEvent.dragStart(dragHandle, { dataTransfer })

      expect(dataTransfer.effectAllowed).toBe('move')
    })

    it('uses the actual activity and day IDs', () => {
      const { dragHandle } = renderCard({
        activity: {
          ...SAMPLE_ACTIVITY,
          id: 'custom-activity',
        },
        dayId: 'day-2',
      })

      const dataTransfer = createDataTransfer()

      fireEvent.dragStart(dragHandle, { dataTransfer })

      expect(dataTransfer.setData).toHaveBeenCalledWith(
        'application/x-tripwise-activity',
        JSON.stringify({
          activityId: 'custom-activity',
          sourceDayId: 'day-2',
        })
      )
    })

    it('starts without the dragging visual state', () => {
      const { card } = renderCard()

      expect(card).not.toHaveClass('opacity-50')
      expect(card).toHaveClass('border-slate-200')
    })

    it('applies dragging styles when dragging starts', () => {
      const { card, dragHandle } = renderCard()

      fireEvent.dragStart(dragHandle, {
        dataTransfer: createDataTransfer(),
      })

      expect(card).toHaveClass('opacity-50')
      expect(card).toHaveClass('border-teal-600')
    })

    it('removes dragging styles when dragging ends', () => {
      const { card, dragHandle } = renderCard()

      fireEvent.dragStart(dragHandle, {
        dataTransfer: createDataTransfer(),
      })

      fireEvent.dragEnd(dragHandle)

      expect(card).not.toHaveClass('opacity-50')
      expect(card).not.toHaveClass('border-teal-600')
      expect(card).toHaveClass('border-slate-200')
    })

    it('supports repeated drag operations', () => {
      const { card, dragHandle } = renderCard()

      for (let index = 0; index < 3; index += 1) {
        fireEvent.dragStart(dragHandle, {
          dataTransfer: createDataTransfer(),
        })

        expect(card).toHaveClass('opacity-50')

        fireEvent.dragEnd(dragHandle)

        expect(card).not.toHaveClass('opacity-50')
      }
    })
  })

  describe('Accessibility', () => {
    it('provides an accessible activity actions group', () => {
      renderCard()

      const group = screen.getByRole('group', {
        name: 'Actions for Nile Cruise',
      })

      expect(within(group).getAllByRole('button')).toHaveLength(3)
    })

    it('provides an accessible movement controls group', () => {
      renderCard()

      const group = screen.getByRole('group', {
        name: 'Move Nile Cruise',
      })

      expect(within(group).getAllByRole('button')).toHaveLength(4)
    })

    it('hides the decorative drag icon from assistive technology', () => {
      renderCard()

      expect(screen.getByText('⋮⋮')).toHaveAttribute('aria-hidden', 'true')
    })

    it('renders seven accessible buttons', () => {
      renderCard()

      expect(screen.getAllByRole('button')).toHaveLength(7)
    })

    it('uses non-submit buttons for all actions', () => {
      renderCard()

      screen.getAllByRole('button').forEach((button) => {
        expect(button).toHaveAttribute('type', 'button')
      })
    })

    it.each([
      ['to previous day', 'Previous day'],
      ['up', 'Move up'],
      ['down', 'Move down'],
      ['to next day', 'Next day'],
    ])('provides a tooltip for movement %s', (direction, title) => {
      renderCard()

      expect(getMoveButton(direction)).toHaveAttribute('title', title)
    })

    it('includes the activity title in accessible action names', () => {
      renderCard({
        activity: {
          ...SAMPLE_ACTIVITY,
          title: 'Museum Visit',
        },
      })

      expect(
        screen.getByRole('button', {
          name: 'View Museum Visit',
        })
      ).toBeInTheDocument()

      expect(
        screen.getByRole('button', {
          name: 'Edit Museum Visit',
        })
      ).toBeInTheDocument()

      expect(
        screen.getByRole('button', {
          name: 'Delete Museum Visit',
        })
      ).toBeInTheDocument()
    })
  })

  describe('Keyboard interaction', () => {
    it('supports keyboard navigation through activity actions', async () => {
      const { user } = renderCard()

      await user.tab()

      expect(
        screen.getByRole('button', {
          name: 'View Nile Cruise',
        })
      ).toHaveFocus()

      await user.tab()

      expect(
        screen.getByRole('button', {
          name: 'Edit Nile Cruise',
        })
      ).toHaveFocus()

      await user.tab()

      expect(
        screen.getByRole('button', {
          name: 'Delete Nile Cruise',
        })
      ).toHaveFocus()
    })

    it('skips disabled movement buttons during keyboard navigation', async () => {
      const { user } = renderCard({
        canMoveUp: false,
        canMoveDown: true,
        canMoveLeft: false,
        canMoveRight: false,
      })

      screen
        .getByRole('button', {
          name: 'Delete Nile Cruise',
        })
        .focus()

      await user.tab()

      expect(getMoveButton('down')).toHaveFocus()
    })

    it('supports reverse keyboard navigation', async () => {
      const { user } = renderCard()

      screen
        .getByRole('button', {
          name: 'Edit Nile Cruise',
        })
        .focus()

      await user.tab({ shift: true })

      expect(
        screen.getByRole('button', {
          name: 'View Nile Cruise',
        })
      ).toHaveFocus()
    })

    it.each([
      ['View', 'onView'],
      ['Edit', 'onEdit'],
      ['Delete', 'onDelete'],
    ])('supports activating %s with Enter', async (action, callback) => {
      const result = renderCard()

      screen
        .getByRole('button', {
          name: `${action} Nile Cruise`,
        })
        .focus()

      await result.user.keyboard('{Enter}')

      expect(result[callback]).toHaveBeenCalledTimes(1)
    })

    it.each(MOVE_CONTROLS)(
      'supports keyboard movement when %s is enabled',
      async (flag, callback, direction) => {
        const result = renderCard({
          [flag]: true,
        })

        getMoveButton(direction).focus()

        await result.user.keyboard('{Enter}')

        expect(result[callback]).toHaveBeenCalledTimes(1)
      }
    )

    it('supports activating movement with Space', async () => {
      const { user, onMoveDown } = renderCard({
        canMoveDown: true,
      })

      getMoveButton('down').focus()

      await user.keyboard(' ')

      expect(onMoveDown).toHaveBeenCalledTimes(1)
    })
  })

  describe('Component updates and data integrity', () => {
    it('updates the displayed title when activity props change', () => {
      const { rerender, props } = renderCard()

      rerender(
        <ActivityCard
          {...props}
          activity={{
            ...props.activity,
            title: 'Updated Cruise',
          }}
        />
      )

      expect(
        screen.getByRole('heading', {
          name: 'Updated Cruise',
        })
      ).toBeInTheDocument()

      expect(
        screen.queryByRole('heading', {
          name: 'Nile Cruise',
        })
      ).not.toBeInTheDocument()
    })

    it('updates accessible labels when the title changes', () => {
      const { rerender, props } = renderCard()

      rerender(
        <ActivityCard
          {...props}
          activity={{
            ...props.activity,
            title: 'Updated Cruise',
          }}
        />
      )

      expect(
        screen.getByRole('button', {
          name: 'View Updated Cruise',
        })
      ).toBeInTheDocument()

      expect(
        screen.getByRole('group', {
          name: 'Move Updated Cruise',
        })
      ).toBeInTheDocument()
    })

    it('updates duration and cost when activity data changes', () => {
      const { rerender, props } = renderCard()

      rerender(
        <ActivityCard
          {...props}
          activity={{
            ...props.activity,
            duration: 120,
            cost: 800,
          }}
        />
      )

      expect(screen.getByText('120 min')).toBeInTheDocument()
      expect(screen.getByText('800 EGP')).toBeInTheDocument()
    })

    it('updates category tags when activity data changes', () => {
      const { rerender, props } = renderCard()

      rerender(
        <ActivityCard
          {...props}
          activity={{
            ...props.activity,
            tags: ['Food', 'Hotel'],
          }}
        />
      )

      expect(screen.getByText('Food')).toBeInTheDocument()
      expect(screen.getByText('Hotel')).toBeInTheDocument()

      expect(screen.queryByText('Sightseeing')).not.toBeInTheDocument()
    })

    it('updates movement permissions when props change', () => {
      const { rerender, props } = renderCard()

      expect(getMoveButton('up')).toBeDisabled()

      rerender(<ActivityCard {...props} canMoveUp />)

      expect(getMoveButton('up')).toBeEnabled()
    })

    it('uses updated callbacks after rerendering', async () => {
      const { rerender, props, user, onEdit } = renderCard()

      const newOnEdit = vi.fn()

      rerender(<ActivityCard {...props} onEdit={newOnEdit} />)

      await user.click(
        screen.getByRole('button', {
          name: 'Edit Nile Cruise',
        })
      )

      expect(newOnEdit).toHaveBeenCalledTimes(1)
      expect(onEdit).not.toHaveBeenCalled()
    })

    it('does not mutate the activity object during interaction', async () => {
      const activity = structuredClone(SAMPLE_ACTIVITY)
      const original = structuredClone(activity)

      const { user, dragHandle } = renderCard({
        activity,
        canMoveDown: true,
      })

      await user.click(
        screen.getByRole('button', {
          name: 'View Nile Cruise',
        })
      )

      await user.click(getMoveButton('down'))

      fireEvent.dragStart(dragHandle, {
        dataTransfer: createDataTransfer(),
      })

      fireEvent.dragEnd(dragHandle)

      expect(activity).toEqual(original)
    })
  })
})
