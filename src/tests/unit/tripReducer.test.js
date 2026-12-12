import { beforeEach, describe, expect, it } from 'vitest'

import { tripReducer } from '../../context/tripReducer'
import { initialState } from '../../context/initialState'

const timestamp = '2026-12-12T12:00:00.000Z'

function getDay(state, dayId) {
  return state.trip.days.find((day) => day.id === dayId)
}

function getActivity(state, dayId, activityId) {
  return getDay(state, dayId).activities.find((activity) => activity.id === activityId)
}

function createActivity() {
  return {
    id: 'activity-test',
    title: 'Visit Cairo Museum',
    notes: 'Explore Egyptian history.',
    duration: 120,
    cost: 500,
    tags: ['Sightseeing'],
    version: 1,
    lastModifiedAt: timestamp,
  }
}

function createDay() {
  return {
    id: 'day-test',
    title: 'Day 3 - Cairo Museum',
    archived: false,
    version: 1,
    lastModifiedAt: timestamp,
    activities: [],
  }
}

describe('tripReducer', () => {
  let state

  beforeEach(() => {
    state = structuredClone(initialState)
  })

  // ADD_DAY

  describe('ADD_DAY', () => {
    it('adds a new day to the trip', () => {
      const newDay = createDay()

      const result = tripReducer(state, {
        type: 'ADD_DAY',
        payload: newDay,
      })

      expect(result.trip.days).toHaveLength(4)
      expect(getDay(result, newDay.id)).toEqual(newDay)
    })

    it('does not mutate the original state when adding a day', () => {
      const originalState = structuredClone(state)

      const result = tripReducer(state, {
        type: 'ADD_DAY',
        payload: createDay(),
      })

      expect(state).toEqual(originalState)
      expect(result).not.toBe(state)
      expect(result.trip.days).not.toBe(state.trip.days)
    })
  })

  // RENAME_DAY

  describe('RENAME_DAY', () => {
    it('renames an existing day', () => {
      const result = tripReducer(state, {
        type: 'RENAME_DAY',
        payload: {
          id: 'day-1',
          title: 'Updated Arrival Day',
          lastModifiedAt: timestamp,
        },
      })

      expect(getDay(result, 'day-1').title).toBe('Updated Arrival Day')
    })

    it('increments the day version and updates its timestamp', () => {
      const result = tripReducer(state, {
        type: 'RENAME_DAY',
        payload: {
          id: 'day-1',
          title: 'Updated Arrival Day',
          lastModifiedAt: timestamp,
        },
      })

      const day = getDay(result, 'day-1')

      expect(day.version).toBe(2)
      expect(day.lastModifiedAt).toBe(timestamp)
    })

    it('does not change other days', () => {
      const result = tripReducer(state, {
        type: 'RENAME_DAY',
        payload: {
          id: 'day-1',
          title: 'Updated Arrival Day',
          lastModifiedAt: timestamp,
        },
      })

      expect(getDay(result, 'day-2')).toBe(getDay(state, 'day-2'))
    })

    it('preserves trip data when the day ID is invalid', () => {
      const result = tripReducer(state, {
        type: 'RENAME_DAY',
        payload: {
          id: 'invalid-day',
          title: 'Invalid Day',
          lastModifiedAt: timestamp,
        },
      })

      expect(result).toEqual(state)
    })
  })

  // ARCHIVE_DAY

  describe('ARCHIVE_DAY', () => {
    it('archives an existing day', () => {
      const result = tripReducer(state, {
        type: 'ARCHIVE_DAY',
        payload: {
          id: 'day-1',
          lastModifiedAt: timestamp,
        },
      })

      expect(getDay(result, 'day-1').archived).toBe(true)
      expect(getDay(result, 'day-1').version).toBe(2)
      expect(getDay(result, 'day-1').lastModifiedAt).toBe(timestamp)
    })

    it('preserves activities when archiving a day', () => {
      const originalActivities = getDay(state, 'day-1').activities

      const result = tripReducer(state, {
        type: 'ARCHIVE_DAY',
        payload: {
          id: 'day-1',
          lastModifiedAt: timestamp,
        },
      })

      expect(getDay(result, 'day-1').activities).toEqual(originalActivities)

      expect(result.trip.days).toHaveLength(3)
    })

    it('prevents archiving the unscheduled ideas day', () => {
      const result = tripReducer(state, {
        type: 'ARCHIVE_DAY',
        payload: {
          id: 'day-0',
          lastModifiedAt: timestamp,
        },
      })

      expect(getDay(result, 'day-0').archived).toBe(false)
      expect(getDay(result, 'day-0').version).toBe(1)
      expect(result).toEqual(state)
    })

    it('handles an invalid day ID safely', () => {
      const result = tripReducer(state, {
        type: 'ARCHIVE_DAY',
        payload: {
          id: 'invalid-day',
          lastModifiedAt: timestamp,
        },
      })

      expect(result).toEqual(state)
    })
  })

  // ADD_ACTIVITY

  describe('ADD_ACTIVITY', () => {
    it('adds a new activity to an active day', () => {
      const activity = createActivity()

      const result = tripReducer(state, {
        type: 'ADD_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activity,
        },
      })

      expect(getDay(result, 'day-1').activities).toHaveLength(3)

      expect(getActivity(result, 'day-1', activity.id)).toEqual(activity)
    })

    it('updates the day version and timestamp', () => {
      const result = tripReducer(state, {
        type: 'ADD_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activity: createActivity(),
        },
      })

      expect(getDay(result, 'day-1').version).toBe(2)
      expect(getDay(result, 'day-1').lastModifiedAt).toBe(timestamp)
    })

    it('does not add activities to archived days', () => {
      getDay(state, 'day-1').archived = true

      const result = tripReducer(state, {
        type: 'ADD_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activity: createActivity(),
        },
      })

      expect(result).toEqual(state)
    })

    it('handles an invalid destination day safely', () => {
      const result = tripReducer(state, {
        type: 'ADD_ACTIVITY',
        payload: {
          dayId: 'invalid-day',
          activity: createActivity(),
        },
      })

      expect(result).toEqual(state)
    })

    it('preserves the original state when adding an activity', () => {
      const originalState = structuredClone(state)

      tripReducer(state, {
        type: 'ADD_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activity: createActivity(),
        },
      })

      expect(state).toEqual(originalState)
    })
  })

  // UPDATE_ACTIVITY

  describe('UPDATE_ACTIVITY', () => {
    it('updates an existing activity', () => {
      const result = tripReducer(state, {
        type: 'UPDATE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'activity-2',
          updates: {
            title: 'Private Airport Transfer',
            duration: 45,
            cost: 450,
          },
          lastModifiedAt: timestamp,
        },
      })

      const activity = getActivity(result, 'day-1', 'activity-2')

      expect(activity.title).toBe('Private Airport Transfer')
      expect(activity.duration).toBe(45)
      expect(activity.cost).toBe(450)
    })

    it('preserves the original activity ID', () => {
      const result = tripReducer(state, {
        type: 'UPDATE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'activity-2',
          updates: {
            id: 'modified-id',
            title: 'Updated Transfer',
          },
          lastModifiedAt: timestamp,
        },
      })

      expect(getActivity(result, 'day-1', 'activity-2').id).toBe('activity-2')

      expect(getActivity(result, 'day-1', 'modified-id')).toBeUndefined()
    })

    it('increments activity and day versions', () => {
      const result = tripReducer(state, {
        type: 'UPDATE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'activity-2',
          updates: {
            cost: 400,
          },
          lastModifiedAt: timestamp,
        },
      })

      const day = getDay(result, 'day-1')
      const activity = getActivity(result, 'day-1', 'activity-2')

      expect(day.version).toBe(2)
      expect(activity.version).toBe(2)
      expect(day.lastModifiedAt).toBe(timestamp)
      expect(activity.lastModifiedAt).toBe(timestamp)
    })

    it('preserves fields that are not updated', () => {
      const originalActivity = getActivity(state, 'day-1', 'activity-2')

      const result = tripReducer(state, {
        type: 'UPDATE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'activity-2',
          updates: {
            cost: 400,
          },
          lastModifiedAt: timestamp,
        },
      })

      const updatedActivity = getActivity(result, 'day-1', 'activity-2')

      expect(updatedActivity.title).toBe(originalActivity.title)
      expect(updatedActivity.notes).toBe(originalActivity.notes)
      expect(updatedActivity.tags).toEqual(originalActivity.tags)
      expect(updatedActivity.duration).toBe(originalActivity.duration)
    })

    it('does not modify unrelated activities', () => {
      const result = tripReducer(state, {
        type: 'UPDATE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'activity-2',
          updates: {
            cost: 400,
          },
          lastModifiedAt: timestamp,
        },
      })

      expect(getActivity(result, 'day-1', 'activity-3')).toBe(
        getActivity(state, 'day-1', 'activity-3')
      )
    })

    it('handles an invalid activity ID safely', () => {
      const result = tripReducer(state, {
        type: 'UPDATE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'invalid-activity',
          updates: {
            cost: 400,
          },
          lastModifiedAt: timestamp,
        },
      })

      expect(result).toEqual(state)
    })

    it('prevents updating activities in archived days', () => {
      getDay(state, 'day-1').archived = true

      const result = tripReducer(state, {
        type: 'UPDATE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'activity-2',
          updates: {
            cost: 400,
          },
          lastModifiedAt: timestamp,
        },
      })

      expect(result).toEqual(state)
    })
  })

  // DELETE_ACTIVITY

  describe('DELETE_ACTIVITY', () => {
    it('deletes an existing activity', () => {
      const result = tripReducer(state, {
        type: 'DELETE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'activity-2',
          lastModifiedAt: timestamp,
        },
      })

      expect(getActivity(result, 'day-1', 'activity-2')).toBeUndefined()

      expect(getDay(result, 'day-1').activities).toHaveLength(1)
    })

    it('updates the day version and timestamp after deletion', () => {
      const result = tripReducer(state, {
        type: 'DELETE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'activity-2',
          lastModifiedAt: timestamp,
        },
      })

      expect(getDay(result, 'day-1').version).toBe(2)
      expect(getDay(result, 'day-1').lastModifiedAt).toBe(timestamp)
    })

    it('preserves other activities when deleting an activity', () => {
      const result = tripReducer(state, {
        type: 'DELETE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'activity-2',
          lastModifiedAt: timestamp,
        },
      })

      expect(getActivity(result, 'day-1', 'activity-3')).toEqual(
        getActivity(state, 'day-1', 'activity-3')
      )
    })

    it('handles an invalid activity ID safely', () => {
      const result = tripReducer(state, {
        type: 'DELETE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'invalid-activity',
          lastModifiedAt: timestamp,
        },
      })

      expect(result).toEqual(state)
    })

    it('prevents deleting activities from archived days', () => {
      getDay(state, 'day-1').archived = true

      const result = tripReducer(state, {
        type: 'DELETE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'activity-2',
          lastModifiedAt: timestamp,
        },
      })

      expect(result).toEqual(state)
    })
  })

  // MOVE_ACTIVITY

  describe('MOVE_ACTIVITY', () => {
    it('reorders activities within the same day', () => {
      const result = tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'day-1',
          targetDayId: 'day-1',
          targetIndex: 1,
          lastModifiedAt: timestamp,
        },
      })

      const activityIds = getDay(result, 'day-1').activities.map((activity) => activity.id)

      expect(activityIds).toEqual(['activity-3', 'activity-2'])
    })

    it('moves activities between different days', () => {
      const result = tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'day-1',
          targetDayId: 'day-2',
          lastModifiedAt: timestamp,
        },
      })

      expect(getActivity(result, 'day-1', 'activity-2')).toBeUndefined()

      expect(getActivity(result, 'day-2', 'activity-2')).toBeDefined()

      expect(getDay(result, 'day-1').activities).toHaveLength(1)
      expect(getDay(result, 'day-2').activities).toHaveLength(3)
    })

    it('inserts an activity at a specified target index', () => {
      const result = tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'day-1',
          targetDayId: 'day-2',
          targetIndex: 0,
          lastModifiedAt: timestamp,
        },
      })

      expect(getDay(result, 'day-2').activities[0].id).toBe('activity-2')
    })

    it('appends an activity when no target index is provided', () => {
      const result = tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'day-1',
          targetDayId: 'day-2',
          lastModifiedAt: timestamp,
        },
      })

      expect(getDay(result, 'day-2').activities.at(-1).id).toBe('activity-2')
    })

    it('increments the versions of both days and the moved activity', () => {
      const result = tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'day-1',
          targetDayId: 'day-2',
          lastModifiedAt: timestamp,
        },
      })

      expect(getDay(result, 'day-1').version).toBe(2)
      expect(getDay(result, 'day-2').version).toBe(2)

      expect(getActivity(result, 'day-2', 'activity-2').version).toBe(2)

      expect(getDay(result, 'day-1').lastModifiedAt).toBe(timestamp)

      expect(getDay(result, 'day-2').lastModifiedAt).toBe(timestamp)

      expect(getActivity(result, 'day-2', 'activity-2').lastModifiedAt).toBe(timestamp)
    })

    it('clamps a negative target index to zero', () => {
      const result = tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'day-1',
          targetDayId: 'day-2',
          targetIndex: -10,
          lastModifiedAt: timestamp,
        },
      })

      expect(getDay(result, 'day-2').activities[0].id).toBe('activity-2')
    })

    it('clamps an oversized target index to the end', () => {
      const result = tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'day-1',
          targetDayId: 'day-2',
          targetIndex: 999,
          lastModifiedAt: timestamp,
        },
      })

      expect(getDay(result, 'day-2').activities.at(-1).id).toBe('activity-2')
    })

    it('returns the original state when moving to the same position', () => {
      const result = tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'day-1',
          targetDayId: 'day-1',
          targetIndex: 0,
          lastModifiedAt: timestamp,
        },
      })

      expect(result).toBe(state)
    })

    it('handles an invalid source day', () => {
      const result = tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'invalid-day',
          targetDayId: 'day-2',
          lastModifiedAt: timestamp,
        },
      })

      expect(result).toBe(state)
    })

    it('handles an invalid target day', () => {
      const result = tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'day-1',
          targetDayId: 'invalid-day',
          lastModifiedAt: timestamp,
        },
      })

      expect(result).toBe(state)
    })

    it('handles an invalid activity ID', () => {
      const result = tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'invalid-activity',
          sourceDayId: 'day-1',
          targetDayId: 'day-2',
          lastModifiedAt: timestamp,
        },
      })

      expect(result).toBe(state)
    })

    it('prevents moving activities from archived days', () => {
      getDay(state, 'day-1').archived = true

      const result = tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'day-1',
          targetDayId: 'day-2',
          lastModifiedAt: timestamp,
        },
      })

      expect(result).toBe(state)
    })

    it('prevents moving activities to archived days', () => {
      getDay(state, 'day-2').archived = true

      const result = tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'day-1',
          targetDayId: 'day-2',
          lastModifiedAt: timestamp,
        },
      })

      expect(result).toBe(state)
    })

    it('preserves the total number of activities when moving', () => {
      const countActivities = (currentState) =>
        currentState.trip.days.reduce((total, day) => total + day.activities.length, 0)

      const result = tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'day-1',
          targetDayId: 'day-2',
          lastModifiedAt: timestamp,
        },
      })

      expect(countActivities(result)).toBe(countActivities(state))
    })

    it('does not mutate the original state during movement', () => {
      const originalState = structuredClone(state)

      tripReducer(state, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'day-1',
          targetDayId: 'day-2',
          lastModifiedAt: timestamp,
        },
      })

      expect(state).toEqual(originalState)
    })
  })

  // SET_BUDGET

  describe('SET_BUDGET', () => {
    it('updates the trip budget', () => {
      const result = tripReducer(state, {
        type: 'SET_BUDGET',
        payload: 7000,
      })

      expect(result.trip.budget).toBe(7000)
    })

    it('supports a zero budget', () => {
      const result = tripReducer(state, {
        type: 'SET_BUDGET',
        payload: 0,
      })

      expect(result.trip.budget).toBe(0)
    })

    it('supports decimal budget values', () => {
      const result = tripReducer(state, {
        type: 'SET_BUDGET',
        payload: 7500.5,
      })

      expect(result.trip.budget).toBe(7500.5)
    })

    it('preserves itinerary data when updating the budget', () => {
      const result = tripReducer(state, {
        type: 'SET_BUDGET',
        payload: 7000,
      })

      expect(result.trip.days).toBe(state.trip.days)
      expect(state.trip.budget).toBe(5000)
    })
  })

  // SET_CURRENCY

  describe('SET_CURRENCY', () => {
    it('updates the trip currency', () => {
      const result = tripReducer(state, {
        type: 'SET_CURRENCY',
        payload: 'USD',
      })

      expect(result.trip.currency).toBe('USD')
    })

    it('preserves the original budget and itinerary', () => {
      const result = tripReducer(state, {
        type: 'SET_CURRENCY',
        payload: 'USD',
      })

      expect(result.trip.budget).toBe(state.trip.budget)
      expect(result.trip.days).toBe(state.trip.days)
      expect(state.trip.currency).toBe('EGP')
    })
  })

  // UNKNOWN_ACTION

  describe('Unknown actions', () => {
    it('returns the original state for unknown action types', () => {
      const result = tripReducer(state, {
        type: 'UNKNOWN_ACTION',
      })

      expect(result).toBe(state)
    })
  })
})
