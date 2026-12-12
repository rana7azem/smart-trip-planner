import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import DayColumn from '../../components/DayColumn'
import { useTrip } from '../../context/TripContext'
import { useSettings } from '../../context/SettingsContext'
import { initialState } from '../../context/initialState'

vi.mock('../../context/TripContext', () => ({
  useTrip: vi.fn(),
}))

vi.mock('../../context/SettingsContext', () => ({
  useSettings: vi.fn(),
}))

vi.mock('../../components/VirtualizedActivityList', () => ({
  default: ({ activities, renderActivity }) => (
    <div>
      {activities.map((activity) => (
        <div key={activity.id}>{renderActivity(activity)}</div>
      ))}
    </div>
  ),
}))

const DRAG_DATA_TYPE = 'application/x-tripwise-activity'

function renderColumn({ dayId = 'day-1', customize, visibleActivities, currency = 'EGP' } = {}) {
  const state = structuredClone(initialState)

  customize?.(state)

  const day = state.trip.days.find((item) => item.id === dayId)

  const dispatch = vi.fn()
  const user = userEvent.setup()

  vi.mocked(useTrip).mockReturnValue({
    state,
    dispatch,
  })

  vi.mocked(useSettings).mockReturnValue({
    currency,
  })

  const result = render(<DayColumn day={day} visibleActivities={visibleActivities} />)

  return {
    ...result,
    state,
    day,
    user,
    dispatch,
    column: screen.getByRole('region', {
      name: day.title,
    }),
  }
}

function getButton(name) {
  return screen.getByRole('button', { name, exact: true })
}

function getLastAction(dispatch) {
  return dispatch.mock.calls.at(-1)[0]
}

function expectTimestamp(timestamp) {
  expect(new Date(timestamp).toISOString()).toBe(timestamp)
}

function expectDayTotal(label, value) {
  const element = screen.getByText(label, { exact: true })

  expect(element.nextElementSibling.textContent).toBe(value)
}

function createDataTransfer({
  activityId = 'activity-1',
  sourceDayId = 'day-0',
  rawData,
  types = [DRAG_DATA_TYPE],
} = {}) {
  return {
    types,
    effectAllowed: 'move',
    dropEffect: 'none',
    setData: vi.fn(),
    getData: vi.fn().mockReturnValue(
      rawData ??
        JSON.stringify({
          activityId,
          sourceDayId,
        })
    ),
  }
}

function createDropEvent(dataTransfer, clientY = 0) {
  const event = new Event('drop', {
    bubbles: true,
    cancelable: true,
  })

  Object.defineProperties(event, {
    dataTransfer: {
      value: dataTransfer,
    },
    clientY: {
      value: clientY,
    },
  })

  return event
}

function getActivityTarget(title) {
  return screen
    .getByRole('heading', {
      name: title,
      level: 3,
    })
    .closest('.activity-drop-target')
}

async function openAddModal(result) {
  await result.user.click(getButton(`Add activity to ${result.day.title}`))

  return screen.findByRole('dialog', {
    name: 'Add Activity',
  })
}

function fillActivityForm(dialog, values) {
  const form = within(dialog)

  fireEvent.change(form.getByLabelText(/Activity Title/i), {
    target: {
      value: values.title,
    },
  })

  fireEvent.change(form.getByLabelText(/Notes \/ Description/i), {
    target: {
      value: values.notes,
    },
  })

  fireEvent.change(form.getByLabelText(/Duration \(minutes\)/i), {
    target: {
      value: String(values.duration),
    },
  })

  fireEvent.change(form.getByLabelText(/Estimated Cost/i), {
    target: {
      value: String(values.cost),
    },
  })
}

const NEW_ACTIVITY = {
  title: 'Museum Visit',
  notes: 'Explore Egyptian history.',
  duration: 120,
  cost: 500,
  tags: ['Sightseeing'],
}

describe('DayColumn component', () => {
  describe('Rendering and accessibility', () => {
    it('renders the day as an accessible region', () => {
      const { column, day } = renderColumn()

      expect(column).toHaveAccessibleName(day.title)
    })

    it('renders the day heading', () => {
      renderColumn()

      expect(
        screen.getByRole('heading', {
          name: 'Day 1 - Arrival',
          level: 2,
        })
      ).toBeInTheDocument()
    })

    it('renders all activities by default', () => {
      renderColumn()

      expect(screen.getAllByRole('article')).toHaveLength(2)

      expect(
        screen.getByRole('heading', {
          name: 'Airport Transfer',
        })
      ).toBeInTheDocument()

      expect(
        screen.getByRole('heading', {
          name: 'Hotel Check-in',
        })
      ).toBeInTheDocument()
    })

    it('displays the plural activity count', () => {
      renderColumn()

      expect(screen.getByText('2 activities')).toBeInTheDocument()
    })

    it('displays the singular activity count', () => {
      renderColumn({
        dayId: 'day-0',
      })

      expect(screen.getByText('1 activity')).toBeInTheDocument()
    })

    it('renders the Rename button', () => {
      renderColumn()

      expect(getButton('Rename Day 1 - Arrival')).toBeEnabled()
    })

    it('renders the Archive button', () => {
      renderColumn()

      expect(getButton('Archive Day 1 - Arrival')).toBeEnabled()
    })

    it('renders the Add Activity button', () => {
      renderColumn()

      expect(getButton('Add activity to Day 1 - Arrival')).toBeEnabled()
    })

    it('does not render dialogs initially', () => {
      renderColumn()

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })

    it('does not dispatch mutations during rendering', () => {
      const { dispatch } = renderColumn()

      expect(dispatch).not.toHaveBeenCalled()
    })
  })

  describe('Day totals', () => {
    it.each([
      ['day-0', '1 hr 30 min', '600 EGP'],
      ['day-1', '1 hr 30 min', '1,850 EGP'],
      ['day-2', '4 hr', '950 EGP'],
    ])('calculates the correct totals for %s', (dayId, duration, cost) => {
      renderColumn({ dayId })

      expectDayTotal('Total Duration', duration)
      expectDayTotal('Total Cost', cost)
    })

    it.each([
      ['EGP', '1,850 EGP'],
      ['USD', '37 USD'],
      ['EUR', '33.64 EUR'],
    ])('displays day costs in %s', (currency, expected) => {
      renderColumn({ currency })

      expectDayTotal('Total Cost', expected)
    })

    it('displays zero totals for an empty day', () => {
      renderColumn({
        customize: (state) => {
          state.trip.days[1].activities = []
        },
      })

      expectDayTotal('Total Duration', '0 min')
      expectDayTotal('Total Cost', '0 EGP')
    })

    it('preserves complete day totals when activities are filtered', () => {
      renderColumn({
        visibleActivities: [initialState.trip.days[1].activities[0]],
      })

      expectDayTotal('Total Duration', '1 hr 30 min')
      expectDayTotal('Total Cost', '1,850 EGP')
    })

    it('preserves original cost values when displaying USD', () => {
      const { day } = renderColumn({
        currency: 'USD',
      })

      expect(day.activities[0].cost).toBe(350)
      expect(day.activities[1].cost).toBe(1500)

      expectDayTotal('Total Cost', '37 USD')
    })
  })

  describe('Overpacked day warnings', () => {
    it.each([60, 719, 720])('does not show a warning for %i total minutes', (duration) => {
      renderColumn({
        customize: (state) => {
          state.trip.days[1].activities = [
            {
              ...state.trip.days[1].activities[0],
              duration,
            },
          ]
        },
      })

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it.each([721, 900, 1440])('shows a warning for %i total minutes', (duration) => {
      renderColumn({
        customize: (state) => {
          state.trip.days[1].activities = [
            {
              ...state.trip.days[1].activities[0],
              duration,
            },
          ]
        },
      })

      expect(screen.getByRole('alert')).toHaveTextContent('Overpacked Day — More than 12 hours.')
    })

    it('calculates overpacking using the combined duration', () => {
      renderColumn({
        customize: (state) => {
          state.trip.days[1].activities[0].duration = 400
          state.trip.days[1].activities[1].duration = 400
        },
      })

      expect(screen.getByRole('alert')).toHaveTextContent('Overpacked Day')
    })

    it('does not show an overpacked warning for Unscheduled Ideas', () => {
      renderColumn({
        dayId: 'day-0',
        customize: (state) => {
          state.trip.days[0].activities[0].duration = 1500
        },
      })

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('preserves the warning even when long activities are filtered out', () => {
      renderColumn({
        visibleActivities: [],
        customize: (state) => {
          state.trip.days[1].activities[0].duration = 900
        },
      })

      expect(screen.getByRole('alert')).toHaveTextContent('Overpacked Day')
    })
  })

  describe('Empty and filtered states', () => {
    it('displays the empty day message', () => {
      renderColumn({
        customize: (state) => {
          state.trip.days[1].activities = []
        },
      })

      expect(screen.getByText('No activities yet.')).toBeInTheDocument()

      expect(screen.getByText('Drop an activity here or use Add Activity.')).toBeInTheDocument()
    })

    it('displays zero activities for an empty day', () => {
      renderColumn({
        customize: (state) => {
          state.trip.days[1].activities = []
        },
      })

      expect(screen.getByText('0 activities')).toBeInTheDocument()

      expect(screen.queryByRole('article')).not.toBeInTheDocument()
    })

    it('allows adding activities to an empty day', () => {
      renderColumn({
        customize: (state) => {
          state.trip.days[1].activities = []
        },
      })

      expect(getButton('Add activity to Day 1 - Arrival')).toBeEnabled()
    })

    it('renders only activities matching the current filters', () => {
      renderColumn({
        visibleActivities: [initialState.trip.days[1].activities[0]],
      })

      expect(screen.getAllByRole('article')).toHaveLength(1)

      expect(
        screen.getByRole('heading', {
          name: 'Airport Transfer',
        })
      ).toBeInTheDocument()

      expect(
        screen.queryByRole('heading', {
          name: 'Hotel Check-in',
        })
      ).not.toBeInTheDocument()
    })

    it('displays the total and matching activity count', () => {
      renderColumn({
        visibleActivities: [initialState.trip.days[1].activities[0]],
      })

      expect(screen.getByText('2 activities · 1 matching')).toBeInTheDocument()
    })

    it('displays the no matching activities state', () => {
      renderColumn({
        visibleActivities: [],
      })

      expect(screen.getByText('No matching activities.')).toBeInTheDocument()

      expect(screen.getByText('Try changing your search or filters.')).toBeInTheDocument()
    })

    it('does not confuse a filtered day with an empty day', () => {
      renderColumn({
        visibleActivities: [],
      })

      expect(screen.queryByText('No activities yet.')).not.toBeInTheDocument()

      expect(screen.getByText('2 activities · 0 matching')).toBeInTheDocument()
    })

    it('still allows adding activities while filters are active', () => {
      renderColumn({
        visibleActivities: [],
      })

      expect(getButton('Add activity to Day 1 - Arrival')).toBeEnabled()
    })
  })

  describe('Unscheduled Ideas protection', () => {
    it('renders the Unscheduled Ideas heading', () => {
      renderColumn({
        dayId: 'day-0',
      })

      expect(
        screen.getByRole('heading', {
          name: 'Unscheduled Ideas',
        })
      ).toBeInTheDocument()
    })

    it('does not allow renaming Unscheduled Ideas', () => {
      renderColumn({
        dayId: 'day-0',
      })

      expect(
        screen.queryByRole('button', {
          name: 'Rename Unscheduled Ideas',
        })
      ).not.toBeInTheDocument()
    })

    it('does not allow archiving Unscheduled Ideas', () => {
      renderColumn({
        dayId: 'day-0',
      })

      expect(
        screen.queryByRole('button', {
          name: 'Archive Unscheduled Ideas',
        })
      ).not.toBeInTheDocument()
    })

    it('allows adding activities to Unscheduled Ideas', async () => {
      const result = renderColumn({
        dayId: 'day-0',
      })

      const dialog = await openAddModal(result)

      expect(dialog).toBeInTheDocument()
    })

    it('allows editing unscheduled activities', async () => {
      const { user } = renderColumn({
        dayId: 'day-0',
      })

      await user.click(getButton('Edit Nile Cruise'))

      expect(
        screen.getByRole('dialog', {
          name: 'Edit Activity',
        })
      ).toBeInTheDocument()
    })

    it('allows requesting deletion of unscheduled activities', async () => {
      const { user } = renderColumn({
        dayId: 'day-0',
      })

      await user.click(getButton('Delete Nile Cruise'))

      expect(
        screen.getByRole('alertdialog', {
          name: 'Delete Activity',
        })
      ).toBeInTheDocument()
    })
  })

  describe('Renaming a day', () => {
    it('opens the inline editor with the current day name', async () => {
      const { user } = renderColumn()

      await user.click(getButton('Rename Day 1 - Arrival'))

      expect(
        screen.getByRole('textbox', {
          name: 'Day name',
        })
      ).toHaveValue('Day 1 - Arrival')
    })

    it('focuses the day name input', async () => {
      const { user } = renderColumn()

      await user.click(getButton('Rename Day 1 - Arrival'))

      expect(
        screen.getByRole('textbox', {
          name: 'Day name',
        })
      ).toHaveFocus()
    })

    it('hides day management buttons while renaming', async () => {
      const { user } = renderColumn()

      await user.click(getButton('Rename Day 1 - Arrival'))

      expect(
        screen.queryByRole('button', {
          name: 'Rename Day 1 - Arrival',
        })
      ).not.toBeInTheDocument()

      expect(
        screen.queryByRole('button', {
          name: 'Archive Day 1 - Arrival',
        })
      ).not.toBeInTheDocument()
    })

    it('dispatches RENAME_DAY with the correct payload', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Rename Day 1 - Arrival'))

      const input = screen.getByRole('textbox', {
        name: 'Day name',
      })

      await user.clear(input)
      await user.type(input, 'Arrival in Cairo')
      await user.click(getButton('Save'))

      expect(dispatch).toHaveBeenCalledTimes(1)

      expect(dispatch).toHaveBeenCalledWith({
        type: 'RENAME_DAY',
        payload: {
          id: 'day-1',
          title: 'Arrival in Cairo',
          lastModifiedAt: expect.any(String),
        },
      })

      expectTimestamp(getLastAction(dispatch).payload.lastModifiedAt)
    })

    it('trims whitespace when renaming a day', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Rename Day 1 - Arrival'))

      fireEvent.change(
        screen.getByRole('textbox', {
          name: 'Day name',
        }),
        {
          target: {
            value: '   Cairo Arrival   ',
          },
        }
      )

      await user.click(getButton('Save'))

      expect(getLastAction(dispatch).payload.title).toBe('Cairo Arrival')
    })

    it('prevents saving an empty day name', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Rename Day 1 - Arrival'))

      await user.clear(
        screen.getByRole('textbox', {
          name: 'Day name',
        })
      )

      expect(getButton('Save')).toBeDisabled()

      await user.click(getButton('Save'))

      expect(dispatch).not.toHaveBeenCalled()
    })

    it('closes the editor after saving', async () => {
      const { user } = renderColumn()

      await user.click(getButton('Rename Day 1 - Arrival'))
      await user.click(getButton('Save'))

      expect(
        screen.queryByRole('textbox', {
          name: 'Day name',
        })
      ).not.toBeInTheDocument()
    })

    it('cancels renaming without dispatching a mutation', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Rename Day 1 - Arrival'))
      await user.click(getButton('Cancel'))

      expect(dispatch).not.toHaveBeenCalled()

      expect(
        screen.getByRole('heading', {
          name: 'Day 1 - Arrival',
        })
      ).toBeInTheDocument()
    })

    it('supports cancelling rename using Escape', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Rename Day 1 - Arrival'))
      await user.keyboard('{Escape}')

      expect(dispatch).not.toHaveBeenCalled()

      expect(
        screen.queryByRole('textbox', {
          name: 'Day name',
        })
      ).not.toBeInTheDocument()
    })
  })

  describe('Archiving a day', () => {
    it('opens the archive confirmation dialog', async () => {
      const { user } = renderColumn()

      await user.click(getButton('Archive Day 1 - Arrival'))

      expect(
        screen.getByRole('alertdialog', {
          name: 'Archive Day',
        })
      ).toBeInTheDocument()
    })

    it('includes the day title in the confirmation message', async () => {
      const { user } = renderColumn()

      await user.click(getButton('Archive Day 1 - Arrival'))

      expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription(
        'Are you sure you want to archive "Day 1 - Arrival"? Its activities will be preserved.'
      )
    })

    it('does not archive before confirmation', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Archive Day 1 - Arrival'))

      expect(dispatch).not.toHaveBeenCalled()
    })

    it('focuses the safest confirmation action', async () => {
      const { user } = renderColumn()

      await user.click(getButton('Archive Day 1 - Arrival'))

      expect(
        within(screen.getByRole('alertdialog')).getByRole('button', {
          name: 'Cancel',
        })
      ).toHaveFocus()
    })

    it('dispatches ARCHIVE_DAY after confirmation', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Archive Day 1 - Arrival'))

      await user.click(
        within(screen.getByRole('alertdialog')).getByRole('button', {
          name: 'Archive',
        })
      )

      expect(dispatch).toHaveBeenCalledTimes(1)

      expect(dispatch).toHaveBeenCalledWith({
        type: 'ARCHIVE_DAY',
        payload: {
          id: 'day-1',
          lastModifiedAt: expect.any(String),
        },
      })

      expectTimestamp(getLastAction(dispatch).payload.lastModifiedAt)
    })

    it('closes the archive dialog after confirmation', async () => {
      const { user } = renderColumn()

      await user.click(getButton('Archive Day 1 - Arrival'))

      await user.click(
        within(screen.getByRole('alertdialog')).getByRole('button', {
          name: 'Archive',
        })
      )

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })

    it('cancels archiving without dispatching', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Archive Day 1 - Arrival'))

      await user.click(
        within(screen.getByRole('alertdialog')).getByRole('button', {
          name: 'Cancel',
        })
      )

      expect(dispatch).not.toHaveBeenCalled()

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })

    it('supports cancellation through the native dialog event', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Archive Day 1 - Arrival'))

      fireEvent(
        screen.getByRole('alertdialog'),
        new Event('cancel', {
          bubbles: true,
          cancelable: true,
        })
      )

      expect(dispatch).not.toHaveBeenCalled()

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  describe('Adding activities', () => {
    it('opens the Add Activity modal', async () => {
      const result = renderColumn()
      const dialog = await openAddModal(result)

      expect(dialog).toBeInTheDocument()
    })

    it('starts with empty activity fields', async () => {
      const result = renderColumn()
      const dialog = await openAddModal(result)

      expect(within(dialog).getByLabelText(/Activity Title/i)).toHaveValue('')

      expect(within(dialog).getByLabelText(/Duration \(minutes\)/i)).toHaveValue(null)
    })

    it('does not dispatch merely by opening the modal', async () => {
      const result = renderColumn()

      await openAddModal(result)

      expect(result.dispatch).not.toHaveBeenCalled()
    })

    it('rejects an invalid empty activity form', async () => {
      const result = renderColumn()
      const dialog = await openAddModal(result)

      await result.user.click(
        within(dialog).getByRole('button', {
          name: 'Save Activity',
        })
      )

      expect(result.dispatch).not.toHaveBeenCalled()

      expect(within(dialog).getAllByRole('alert')).toHaveLength(4)
    })

    it.each(['day-0', 'day-1', 'day-2'])('creates a valid activity in %s', async (dayId) => {
      const result = renderColumn({ dayId })
      const dialog = await openAddModal(result)

      fillActivityForm(dialog, NEW_ACTIVITY)

      await result.user.click(
        within(dialog).getByRole('checkbox', {
          name: 'Sightseeing',
        })
      )

      await result.user.click(
        within(dialog).getByRole('button', {
          name: 'Save Activity',
        })
      )

      expect(result.dispatch).toHaveBeenCalledTimes(1)

      expect(result.dispatch).toHaveBeenCalledWith({
        type: 'ADD_ACTIVITY',
        payload: {
          dayId,
          activity: {
            ...NEW_ACTIVITY,
            id: expect.any(String),
            version: 1,
            lastModifiedAt: expect.any(String),
          },
        },
      })

      const activity = getLastAction(result.dispatch).payload.activity

      expect(activity.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      )

      expectTimestamp(activity.lastModifiedAt)

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('does not modify the existing day when dispatching an addition', async () => {
      const result = renderColumn()
      const original = structuredClone(result.day)

      const dialog = await openAddModal(result)

      fillActivityForm(dialog, NEW_ACTIVITY)

      await result.user.click(
        within(dialog).getByRole('checkbox', {
          name: 'Sightseeing',
        })
      )

      await result.user.click(
        within(dialog).getByRole('button', {
          name: 'Save Activity',
        })
      )

      expect(result.day).toEqual(original)
    })

    it('cancels adding an activity without dispatching', async () => {
      const result = renderColumn()
      const dialog = await openAddModal(result)

      await result.user.click(
        within(dialog).getByRole('button', {
          name: 'Cancel',
        })
      )

      expect(result.dispatch).not.toHaveBeenCalled()

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('clears unsaved data when reopening the Add Activity modal', async () => {
      const result = renderColumn()
      const dialog = await openAddModal(result)

      fillActivityForm(dialog, NEW_ACTIVITY)

      await result.user.click(
        within(dialog).getByRole('button', {
          name: 'Cancel',
        })
      )

      const reopened = await openAddModal(result)

      expect(within(reopened).getByLabelText(/Activity Title/i)).toHaveValue('')
    })
  })

  describe('Viewing activities', () => {
    it.each([
      ['Airport Transfer', 60, '350 EGP'],
      ['Hotel Check-in', 30, '1,500 EGP'],
    ])('displays the correct details for %s', async (title, duration, cost) => {
      const { user } = renderColumn()

      await user.click(getButton(`View ${title}`))

      const dialog = screen.getByRole('dialog', {
        name: 'Activity Details',
      })

      expect(within(dialog).getByLabelText(/Activity Title/i)).toHaveValue(title)

      expect(within(dialog).getByLabelText(/Duration \(minutes\)/i)).toHaveValue(duration)

      expect(within(dialog).getByLabelText(/Estimated Cost/i)).toHaveValue(cost)
    })

    it('renders read-only activity fields', async () => {
      const { user } = renderColumn()

      await user.click(getButton('View Airport Transfer'))

      const dialog = screen.getByRole('dialog')

      expect(within(dialog).getByLabelText(/Activity Title/i)).toHaveAttribute('readonly')

      expect(
        within(dialog).queryByRole('button', {
          name: 'Save Activity',
        })
      ).not.toBeInTheDocument()
    })

    it('closes the activity view without dispatching', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('View Airport Transfer'))

      await user.click(
        within(screen.getByRole('dialog')).getByRole('button', {
          name: 'Close',
          exact: true,
        })
      )

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(dispatch).not.toHaveBeenCalled()
    })

    it('displays activity details in the selected currency', async () => {
      const { user } = renderColumn({
        currency: 'USD',
      })

      await user.click(getButton('View Airport Transfer'))

      expect(within(screen.getByRole('dialog')).getByLabelText(/Estimated Cost/i)).toHaveValue(
        '7 USD'
      )
    })
  })

  describe('Editing activities', () => {
    it('opens the Edit Activity modal with existing values', async () => {
      const { user } = renderColumn()

      await user.click(getButton('Edit Airport Transfer'))

      const dialog = screen.getByRole('dialog', {
        name: 'Edit Activity',
      })

      expect(within(dialog).getByLabelText(/Activity Title/i)).toHaveValue('Airport Transfer')

      expect(
        within(dialog).getByRole('checkbox', {
          name: 'Transit',
        })
      ).toBeChecked()
    })

    it('dispatches UPDATE_ACTIVITY with correct values', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Edit Airport Transfer'))

      const dialog = screen.getByRole('dialog')

      fillActivityForm(dialog, {
        title: 'Private Airport Transfer',
        notes: 'Private car to the hotel.',
        duration: 75,
        cost: 600,
      })

      await user.click(
        within(dialog).getByRole('button', {
          name: 'Save Activity',
        })
      )

      expect(dispatch).toHaveBeenCalledTimes(1)

      expect(dispatch).toHaveBeenCalledWith({
        type: 'UPDATE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'activity-2',
          updates: {
            title: 'Private Airport Transfer',
            notes: 'Private car to the hotel.',
            duration: 75,
            cost: 600,
            tags: ['Transit'],
          },
          lastModifiedAt: expect.any(String),
        },
      })

      expectTimestamp(getLastAction(dispatch).payload.lastModifiedAt)

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('uses the selected activity ID when editing a different activity', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Edit Hotel Check-in'))

      await user.click(
        within(screen.getByRole('dialog')).getByRole('button', {
          name: 'Save Activity',
        })
      )

      expect(getLastAction(dispatch).payload.activityId).toBe('activity-3')
    })

    it('rejects invalid edits without dispatching', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Edit Airport Transfer'))

      const dialog = screen.getByRole('dialog')

      fireEvent.change(within(dialog).getByLabelText(/Activity Title/i), {
        target: {
          value: '',
        },
      })

      await user.click(
        within(dialog).getByRole('button', {
          name: 'Save Activity',
        })
      )

      expect(dispatch).not.toHaveBeenCalled()

      expect(within(dialog).getByText('Activity title is required.')).toBeInTheDocument()
    })

    it('cancels editing without saving changes', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Edit Airport Transfer'))

      const dialog = screen.getByRole('dialog')

      fireEvent.change(within(dialog).getByLabelText(/Activity Title/i), {
        target: {
          value: 'Unsaved Transfer',
        },
      })

      await user.click(
        within(dialog).getByRole('button', {
          name: 'Cancel',
        })
      )

      expect(dispatch).not.toHaveBeenCalled()

      expect(
        screen.getByRole('heading', {
          name: 'Airport Transfer',
        })
      ).toBeInTheDocument()
    })

    it('does not mutate the original activity when editing', async () => {
      const { user, day } = renderColumn()

      const original = structuredClone(day.activities[0])

      await user.click(getButton('Edit Airport Transfer'))

      const dialog = screen.getByRole('dialog')

      fireEvent.change(within(dialog).getByLabelText(/Activity Title/i), {
        target: {
          value: 'Updated Transfer',
        },
      })

      await user.click(
        within(dialog).getByRole('button', {
          name: 'Save Activity',
        })
      )

      expect(day.activities[0]).toEqual(original)
    })

    it('loads the correct activity after closing a previous edit', async () => {
      const { user } = renderColumn()

      await user.click(getButton('Edit Airport Transfer'))

      await user.click(
        within(screen.getByRole('dialog')).getByRole('button', {
          name: 'Cancel',
        })
      )

      await user.click(getButton('Edit Hotel Check-in'))

      expect(within(screen.getByRole('dialog')).getByLabelText(/Activity Title/i)).toHaveValue(
        'Hotel Check-in'
      )
    })
  })

  describe('Deleting activities', () => {
    it('opens a delete confirmation dialog', async () => {
      const { user } = renderColumn()

      await user.click(getButton('Delete Airport Transfer'))

      expect(
        screen.getByRole('alertdialog', {
          name: 'Delete Activity',
        })
      ).toBeInTheDocument()
    })

    it('includes the selected activity in the confirmation message', async () => {
      const { user } = renderColumn()

      await user.click(getButton('Delete Airport Transfer'))

      expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription(
        'Are you sure you want to delete "Airport Transfer"?'
      )
    })

    it('does not delete an activity before confirming', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Delete Airport Transfer'))

      expect(dispatch).not.toHaveBeenCalled()
    })

    it.each([
      ['Airport Transfer', 'activity-2'],
      ['Hotel Check-in', 'activity-3'],
    ])('dispatches DELETE_ACTIVITY for %s', async (title, activityId) => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton(`Delete ${title}`))

      await user.click(
        within(screen.getByRole('alertdialog')).getByRole('button', {
          name: 'Delete',
        })
      )

      expect(dispatch).toHaveBeenCalledTimes(1)

      expect(dispatch).toHaveBeenCalledWith({
        type: 'DELETE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId,
          lastModifiedAt: expect.any(String),
        },
      })

      expectTimestamp(getLastAction(dispatch).payload.lastModifiedAt)
    })

    it('closes the delete dialog after confirmation', async () => {
      const { user } = renderColumn()

      await user.click(getButton('Delete Airport Transfer'))

      await user.click(
        within(screen.getByRole('alertdialog')).getByRole('button', {
          name: 'Delete',
        })
      )

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })

    it('cancels deletion without dispatching', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Delete Airport Transfer'))

      await user.click(
        within(screen.getByRole('alertdialog')).getByRole('button', {
          name: 'Cancel',
        })
      )

      expect(dispatch).not.toHaveBeenCalled()

      expect(screen.getAllByRole('article')).toHaveLength(2)
    })

    it('cancels deletion through the native cancel event', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Delete Airport Transfer'))

      fireEvent(
        screen.getByRole('alertdialog'),
        new Event('cancel', {
          bubbles: true,
          cancelable: true,
        })
      )

      expect(dispatch).not.toHaveBeenCalled()

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  describe('Movement permissions', () => {
    it('disables moving the first activity upward', () => {
      renderColumn()

      expect(getButton('Move Airport Transfer up')).toBeDisabled()
    })

    it('allows moving the first activity downward', () => {
      renderColumn()

      expect(getButton('Move Airport Transfer down')).toBeEnabled()
    })

    it('allows moving the last activity upward', () => {
      renderColumn()

      expect(getButton('Move Hotel Check-in up')).toBeEnabled()
    })

    it('disables moving the last activity downward', () => {
      renderColumn()

      expect(getButton('Move Hotel Check-in down')).toBeDisabled()
    })

    it('allows movement to adjacent days', () => {
      renderColumn()

      expect(getButton('Move Airport Transfer to previous day')).toBeEnabled()

      expect(getButton('Move Airport Transfer to next day')).toBeEnabled()
    })

    it('disables previous-day movement in Unscheduled Ideas', () => {
      renderColumn({
        dayId: 'day-0',
      })

      expect(getButton('Move Nile Cruise to previous day')).toBeDisabled()
    })

    it('disables next-day movement in the final active day', () => {
      renderColumn({
        dayId: 'day-2',
      })

      expect(getButton('Move Visit the Pyramids to next day')).toBeDisabled()
    })

    it('disables vertical movement for a single activity', () => {
      renderColumn({
        dayId: 'day-0',
      })

      expect(getButton('Move Nile Cruise up')).toBeDisabled()
      expect(getButton('Move Nile Cruise down')).toBeDisabled()
    })

    it('skips archived days when calculating movement permissions', () => {
      renderColumn({
        customize: (state) => {
          state.trip.days[2].archived = true
        },
      })

      expect(getButton('Move Airport Transfer to next day')).toBeDisabled()
    })

    it('calculates movement permissions using original unfiltered indices', () => {
      renderColumn({
        visibleActivities: [initialState.trip.days[1].activities[1]],
      })

      expect(getButton('Move Hotel Check-in up')).toBeEnabled()

      expect(getButton('Move Hotel Check-in down')).toBeDisabled()
    })
  })

  describe('Activity movement actions', () => {
    it.each([
      ['Move Airport Transfer down', 'activity-2', 'day-1', 1],
      ['Move Hotel Check-in up', 'activity-3', 'day-1', 0],
      ['Move Airport Transfer to previous day', 'activity-2', 'day-0', undefined],
      ['Move Hotel Check-in to next day', 'activity-3', 'day-2', undefined],
    ])(
      'dispatches the correct action for %s',
      async (buttonName, activityId, targetDayId, targetIndex) => {
        const { user, dispatch } = renderColumn()

        await user.click(getButton(buttonName))

        expect(dispatch).toHaveBeenCalledTimes(1)

        expect(dispatch).toHaveBeenCalledWith({
          type: 'MOVE_ACTIVITY',
          payload: {
            activityId,
            sourceDayId: 'day-1',
            targetDayId,
            targetIndex,
            lastModifiedAt: expect.any(String),
          },
        })

        expectTimestamp(getLastAction(dispatch).payload.lastModifiedAt)
      }
    )

    it('moves an unscheduled activity to the next active day', async () => {
      const { user, dispatch } = renderColumn({
        dayId: 'day-0',
        customize: (state) => {
          state.trip.days[1].archived = true
        },
      })

      await user.click(getButton('Move Nile Cruise to next day'))

      expect(dispatch).toHaveBeenCalledWith({
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-1',
          sourceDayId: 'day-0',
          targetDayId: 'day-2',
          targetIndex: undefined,
          lastModifiedAt: expect.any(String),
        },
      })
    })

    it('moves to the previous active day while skipping archived days', async () => {
      const { user, dispatch } = renderColumn({
        dayId: 'day-2',
        customize: (state) => {
          state.trip.days[1].archived = true
        },
      })

      await user.click(getButton('Move Visit the Pyramids to previous day'))

      expect(getLastAction(dispatch).payload.targetDayId).toBe('day-0')
    })

    it('does not dispatch when a disabled movement button is clicked', async () => {
      const { user, dispatch } = renderColumn()

      await user.click(getButton('Move Airport Transfer up'))

      expect(dispatch).not.toHaveBeenCalled()
    })

    it('uses original activity indices when filters are active', async () => {
      const { user, dispatch } = renderColumn({
        visibleActivities: [initialState.trip.days[1].activities[1]],
      })

      await user.click(getButton('Move Hotel Check-in up'))

      expect(getLastAction(dispatch).payload.targetIndex).toBe(0)
      expect(getLastAction(dispatch).payload.activityId).toBe('activity-3')
    })

    it('supports keyboard activation of movement controls', async () => {
      const { user, dispatch } = renderColumn()

      getButton('Move Airport Transfer down').focus()

      await user.keyboard('{Enter}')

      expect(dispatch).toHaveBeenCalledTimes(1)

      expect(getLastAction(dispatch).type).toBe('MOVE_ACTIVITY')
    })
  })

  describe('Column drag and drop', () => {
    it('allows valid activity data to be dragged over the column', () => {
      const { column } = renderColumn()
      const dataTransfer = createDataTransfer()

      const event = new Event('dragover', {
        bubbles: true,
        cancelable: true,
      })

      Object.defineProperty(event, 'dataTransfer', {
        value: dataTransfer,
      })

      fireEvent(column, event)

      expect(event.defaultPrevented).toBe(true)
      expect(dataTransfer.dropEffect).toBe('move')
    })

    it('ignores unrelated drag data types', () => {
      const { column } = renderColumn()

      const dataTransfer = createDataTransfer({
        types: ['text/plain'],
      })

      const event = new Event('dragover', {
        bubbles: true,
        cancelable: true,
      })

      Object.defineProperty(event, 'dataTransfer', {
        value: dataTransfer,
      })

      fireEvent(column, event)

      expect(event.defaultPrevented).toBe(false)
    })

    it('moves an activity into the destination column', () => {
      const { column, dispatch } = renderColumn()

      fireEvent(column, createDropEvent(createDataTransfer()))

      expect(dispatch).toHaveBeenCalledTimes(1)

      expect(dispatch).toHaveBeenCalledWith({
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-1',
          sourceDayId: 'day-0',
          targetDayId: 'day-1',
          targetIndex: undefined,
          lastModifiedAt: expect.any(String),
        },
      })
    })

    it('allows moving an activity into an empty day', () => {
      const { column, dispatch } = renderColumn({
        customize: (state) => {
          state.trip.days[1].activities = []
        },
      })

      fireEvent(column, createDropEvent(createDataTransfer()))

      expect(getLastAction(dispatch).payload.targetDayId).toBe('day-1')
    })

    it.each(['', 'invalid JSON', '{}', 'null', '{"activityId":123,"sourceDayId":"day-0"}'])(
      'ignores invalid dropped data: %s',
      (rawData) => {
        const { column, dispatch } = renderColumn()

        fireEvent(column, createDropEvent(createDataTransfer({ rawData })))

        expect(dispatch).not.toHaveBeenCalled()
      }
    )

    it('prevents the default behavior during column drop', () => {
      const { column } = renderColumn()

      const event = createDropEvent(createDataTransfer())

      fireEvent(column, event)

      expect(event.defaultPrevented).toBe(true)
    })
  })

  describe('Dropping onto an activity', () => {
    it.each([
      [25, 0],
      [75, 1],
    ])('calculates insertion index at vertical position %i', (clientY, targetIndex) => {
      const { dispatch } = renderColumn()

      const target = getActivityTarget('Airport Transfer')

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        height: 100,
      })

      fireEvent(target, createDropEvent(createDataTransfer(), clientY))

      expect(dispatch).toHaveBeenCalledTimes(1)

      expect(dispatch).toHaveBeenCalledWith({
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-1',
          sourceDayId: 'day-0',
          targetDayId: 'day-1',
          targetIndex,
          lastModifiedAt: expect.any(String),
        },
      })
    })

    it('reorders an activity within the same day', () => {
      const { dispatch } = renderColumn()

      const target = getActivityTarget('Hotel Check-in')

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        height: 100,
      })

      fireEvent(
        target,
        createDropEvent(
          createDataTransfer({
            activityId: 'activity-2',
            sourceDayId: 'day-1',
          }),
          75
        )
      )

      expect(dispatch).toHaveBeenCalledTimes(1)

      expect(getLastAction(dispatch).payload).toEqual({
        activityId: 'activity-2',
        sourceDayId: 'day-1',
        targetDayId: 'day-1',
        targetIndex: 1,
        lastModifiedAt: expect.any(String),
      })
    })

    it('does not dispatch when an activity is dropped onto itself', () => {
      const { dispatch } = renderColumn()

      const target = getActivityTarget('Airport Transfer')

      fireEvent(
        target,
        createDropEvent(
          createDataTransfer({
            activityId: 'activity-2',
            sourceDayId: 'day-1',
          })
        )
      )

      expect(dispatch).not.toHaveBeenCalled()
    })

    it('does not dispatch for invalid dropped activity data', () => {
      const { dispatch } = renderColumn()

      const target = getActivityTarget('Airport Transfer')

      fireEvent(
        target,
        createDropEvent(
          createDataTransfer({
            rawData: 'invalid JSON',
          })
        )
      )

      expect(dispatch).not.toHaveBeenCalled()
    })

    it('prevents duplicate column dispatch when dropping onto a card', () => {
      const { dispatch } = renderColumn()

      const target = getActivityTarget('Airport Transfer')

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        height: 100,
      })

      fireEvent(target, createDropEvent(createDataTransfer(), 25))

      expect(dispatch).toHaveBeenCalledTimes(1)
    })

    it('uses full activity ordering when dropping onto a filtered card', () => {
      const { dispatch } = renderColumn({
        visibleActivities: [initialState.trip.days[1].activities[1]],
      })

      const target = getActivityTarget('Hotel Check-in')

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        height: 100,
      })

      fireEvent(target, createDropEvent(createDataTransfer(), 25))

      expect(getLastAction(dispatch).payload.targetIndex).toBe(1)
    })
  })

  describe('Component updates', () => {
    it('updates the day title and accessible region name', () => {
      const { rerender, day } = renderColumn()

      rerender(
        <DayColumn
          day={{
            ...day,
            title: 'Arrival in Cairo',
          }}
        />
      )

      expect(
        screen.getByRole('region', {
          name: 'Arrival in Cairo',
        })
      ).toBeInTheDocument()

      expect(getButton('Rename Arrival in Cairo')).toBeInTheDocument()
    })

    it('updates activity totals after an immutable day update', () => {
      const { rerender, day } = renderColumn()

      rerender(
        <DayColumn
          day={{
            ...day,
            activities: [
              ...day.activities,
              {
                ...NEW_ACTIVITY,
                id: 'new-activity',
                version: 1,
                lastModifiedAt: '2026-12-12T00:00:00.000Z',
              },
            ],
          }}
        />
      )

      expectDayTotal('Total Cost', '2,350 EGP')
      expectDayTotal('Total Duration', '3 hr 30 min')

      expect(screen.getAllByRole('article')).toHaveLength(3)
    })

    it('updates the visible activities when filters change', () => {
      const { rerender, day } = renderColumn()

      rerender(<DayColumn day={day} visibleActivities={[day.activities[1]]} />)

      expect(screen.getAllByRole('article')).toHaveLength(1)

      expect(
        screen.getByRole('heading', {
          name: 'Hotel Check-in',
        })
      ).toBeInTheDocument()

      expectDayTotal('Total Cost', '1,850 EGP')
    })

    it('updates currency display without changing activity data', () => {
      const { rerender, day } = renderColumn()

      vi.mocked(useSettings).mockReturnValue({
        currency: 'USD',
      })

      rerender(<DayColumn day={day} visibleActivities={[...day.activities]} />)

      expectDayTotal('Total Cost', '37 USD')

      expect(day.activities[0].cost).toBe(350)
      expect(day.activities[1].cost).toBe(1500)
    })

    it('does not mutate the original day during activity movement', async () => {
      const { user, day } = renderColumn()

      const original = structuredClone(day)

      await user.click(getButton('Move Airport Transfer down'))

      expect(day).toEqual(original)
    })
  })
})
