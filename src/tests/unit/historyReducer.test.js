import { beforeEach, describe, expect, it } from 'vitest'

import { createHistoryState, historyReducer } from '../../context/historyReducer'

import { initialState } from '../../context/initialState'

const TIMESTAMP = '2026-12-12T12:00:00.000Z'
const HISTORY_LIMIT = 50

function setBudget(history, budget) {
  return historyReducer(history, {
    type: 'SET_BUDGET',
    payload: budget,
  })
}

function undo(history) {
  return historyReducer(history, {
    type: 'UNDO',
  })
}

function redo(history) {
  return historyReducer(history, {
    type: 'REDO',
  })
}

function applyBudgets(history, budgets) {
  return budgets.reduce((currentHistory, budget) => setBudget(currentHistory, budget), history)
}

describe('History reducer', () => {
  let state
  let history

  beforeEach(() => {
    state = structuredClone(initialState)
    history = createHistoryState(state)
  })

  describe('createHistoryState', () => {
    it('creates an empty past history', () => {
      expect(history.past).toEqual([])
    })

    it('uses the initial state as the present state', () => {
      expect(history.present).toBe(state)
    })

    it('creates an empty future history', () => {
      expect(history.future).toEqual([])
    })

    it('creates independent history objects', () => {
      const anotherHistory = createHistoryState(state)

      expect(anotherHistory).not.toBe(history)
      expect(anotherHistory.past).not.toBe(history.past)
      expect(anotherHistory.future).not.toBe(history.future)
    })
  })

  describe('Recording state changes', () => {
    it('updates the present state', () => {
      const result = setBudget(history, 7000)

      expect(result.present.trip.budget).toBe(7000)
    })

    it('stores the previous state in past', () => {
      const result = setBudget(history, 7000)

      expect(result.past).toEqual([state])
    })

    it('keeps the future empty after a new action', () => {
      const result = setBudget(history, 7000)

      expect(result.future).toEqual([])
    })

    it('records multiple state changes in chronological order', () => {
      const result = applyBudgets(history, [6000, 7000, 8000])

      expect(result.past.map((item) => item.trip.budget)).toEqual([5000, 6000, 7000])

      expect(result.present.trip.budget).toBe(8000)
    })

    it('supports changes to the trip currency', () => {
      const result = historyReducer(history, {
        type: 'SET_CURRENCY',
        payload: 'USD',
      })

      expect(result.present.trip.currency).toBe('USD')
      expect(result.past[0].trip.currency).toBe('EGP')
    })

    it('records day creation', () => {
      const newDay = {
        id: 'day-3',
        title: 'Day 3',
        archived: false,
        activities: [],
        version: 1,
        lastModifiedAt: TIMESTAMP,
      }

      const result = historyReducer(history, {
        type: 'ADD_DAY',
        payload: newDay,
      })

      expect(result.present.trip.days).toHaveLength(4)
      expect(result.past[0].trip.days).toHaveLength(3)
    })

    it('does not mutate the original history', () => {
      const original = structuredClone(history)

      setBudget(history, 7000)

      expect(history).toEqual(original)
    })

    it('returns a new history object for a state change', () => {
      const result = setBudget(history, 7000)

      expect(result).not.toBe(history)
    })
  })

  describe('UNDO', () => {
    it('returns the same history when past is empty', () => {
      expect(undo(history)).toBe(history)
    })

    it('restores the previous budget', () => {
      const updated = setBudget(history, 7000)
      const result = undo(updated)

      expect(result.present.trip.budget).toBe(5000)
    })

    it('removes the restored state from past', () => {
      const updated = setBudget(history, 7000)
      const result = undo(updated)

      expect(result.past).toEqual([])
    })

    it('moves the previous present state into future', () => {
      const updated = setBudget(history, 7000)
      const result = undo(updated)

      expect(result.future).toEqual([updated.present])
    })

    it('supports multiple consecutive undo operations', () => {
      let result = applyBudgets(history, [6000, 7000, 8000])

      result = undo(result)
      expect(result.present.trip.budget).toBe(7000)

      result = undo(result)
      expect(result.present.trip.budget).toBe(6000)

      result = undo(result)
      expect(result.present.trip.budget).toBe(5000)
    })

    it('stores undone states in the correct redo order', () => {
      let result = applyBudgets(history, [6000, 7000, 8000])

      result = undo(undo(undo(result)))

      expect(result.future.map((item) => item.trip.budget)).toEqual([6000, 7000, 8000])
    })

    it('does not undo beyond the earliest available state', () => {
      const updated = setBudget(history, 7000)
      const result = undo(updated)

      expect(undo(result)).toBe(result)
    })

    it('restores the exact previous state reference', () => {
      const updated = setBudget(history, 7000)

      expect(undo(updated).present).toBe(state)
    })

    it('does not mutate the previous history object', () => {
      const updated = applyBudgets(history, [6000, 7000])
      const original = structuredClone(updated)

      undo(updated)

      expect(updated).toEqual(original)
    })
  })

  describe('REDO', () => {
    it('returns the same history when future is empty', () => {
      expect(redo(history)).toBe(history)
    })

    it('restores an undone budget change', () => {
      const updated = setBudget(history, 7000)
      const result = redo(undo(updated))

      expect(result.present.trip.budget).toBe(7000)
    })

    it('moves the previous present state into past', () => {
      const undone = undo(setBudget(history, 7000))
      const result = redo(undone)

      expect(result.past).toEqual([undone.present])
    })

    it('removes the restored state from future', () => {
      const undone = undo(setBudget(history, 7000))
      const result = redo(undone)

      expect(result.future).toEqual([])
    })

    it('supports multiple consecutive redo operations', () => {
      let result = applyBudgets(history, [6000, 7000, 8000])

      result = undo(undo(undo(result)))

      result = redo(result)
      expect(result.present.trip.budget).toBe(6000)

      result = redo(result)
      expect(result.present.trip.budget).toBe(7000)

      result = redo(result)
      expect(result.present.trip.budget).toBe(8000)
    })

    it('does not redo beyond the latest state', () => {
      const result = redo(undo(setBudget(history, 7000)))

      expect(redo(result)).toBe(result)
    })

    it('restores the exact future state reference', () => {
      const updated = setBudget(history, 7000)
      const undone = undo(updated)

      expect(redo(undone).present).toBe(updated.present)
    })

    it('does not mutate the previous history object', () => {
      const undone = undo(setBudget(history, 7000))
      const original = structuredClone(undone)

      redo(undone)

      expect(undone).toEqual(original)
    })
  })

  describe('Undo and redo branching', () => {
    it('clears future history after a new state change', () => {
      let result = applyBudgets(history, [6000, 7000])

      result = undo(result)

      expect(result.future).toHaveLength(1)

      result = setBudget(result, 9000)

      expect(result.future).toEqual([])
    })

    it('prevents redo after a new branch is created', () => {
      let result = applyBudgets(history, [6000, 7000])

      result = undo(result)
      result = setBudget(result, 9000)

      expect(redo(result)).toBe(result)
    })

    it('preserves the correct past when creating a new branch', () => {
      let result = applyBudgets(history, [6000, 7000])

      result = undo(result)
      result = setBudget(result, 9000)

      expect(result.past.map((item) => item.trip.budget)).toEqual([5000, 6000])

      expect(result.present.trip.budget).toBe(9000)
    })

    it('allows undo and redo on the new branch', () => {
      let result = applyBudgets(history, [6000, 7000])

      result = undo(result)
      result = setBudget(result, 9000)

      result = undo(result)
      expect(result.present.trip.budget).toBe(6000)

      result = redo(result)
      expect(result.present.trip.budget).toBe(9000)
    })

    it('supports repeated undo and redo cycles', () => {
      let result = setBudget(history, 7000)

      for (let index = 0; index < 5; index += 1) {
        result = undo(result)

        expect(result.present.trip.budget).toBe(5000)

        result = redo(result)

        expect(result.present.trip.budget).toBe(7000)
      }

      expect(result.past).toHaveLength(1)
      expect(result.future).toHaveLength(0)
    })
  })

  describe('History limit', () => {
    it('allows fewer than 50 history entries', () => {
      let result = history

      for (let index = 1; index <= 20; index += 1) {
        result = setBudget(result, 5000 + index)
      }

      expect(result.past).toHaveLength(20)
    })

    it('supports exactly 50 history entries', () => {
      let result = history

      for (let index = 1; index <= HISTORY_LIMIT; index += 1) {
        result = setBudget(result, 5000 + index)
      }

      expect(result.past).toHaveLength(HISTORY_LIMIT)
    })

    it('does not store more than 50 history entries', () => {
      let result = history

      for (let index = 1; index <= 100; index += 1) {
        result = setBudget(result, 5000 + index)
      }

      expect(result.past).toHaveLength(HISTORY_LIMIT)
      expect(result.present.trip.budget).toBe(5100)
    })

    it('discards the oldest history entry when the limit is exceeded', () => {
      let result = history

      for (let index = 1; index <= 51; index += 1) {
        result = setBudget(result, 5000 + index)
      }

      expect(result.past[0].trip.budget).toBe(5001)
      expect(result.past).toHaveLength(HISTORY_LIMIT)
    })

    it('preserves the most recent 50 states', () => {
      let result = history

      for (let index = 1; index <= 100; index += 1) {
        result = setBudget(result, 5000 + index)
      }

      const expectedBudgets = Array.from({ length: HISTORY_LIMIT }, (_, index) => 5050 + index)

      expect(result.past.map((item) => item.trip.budget)).toEqual(expectedBudgets)
    })

    it('allows at most 50 consecutive undo operations after 100 changes', () => {
      let result = history

      for (let index = 1; index <= 100; index += 1) {
        result = setBudget(result, 5000 + index)
      }

      for (let index = 0; index < HISTORY_LIMIT; index += 1) {
        result = undo(result)
      }

      expect(result.present.trip.budget).toBe(5050)
      expect(result.past).toHaveLength(0)
      expect(result.future).toHaveLength(HISTORY_LIMIT)
      expect(undo(result)).toBe(result)
    })

    it('supports redoing all available history entries', () => {
      let result = history

      for (let index = 1; index <= 100; index += 1) {
        result = setBudget(result, 5000 + index)
      }

      for (let index = 0; index < HISTORY_LIMIT; index += 1) {
        result = undo(result)
      }

      for (let index = 0; index < HISTORY_LIMIT; index += 1) {
        result = redo(result)
      }

      expect(result.present.trip.budget).toBe(5100)
      expect(result.past).toHaveLength(HISTORY_LIMIT)
      expect(result.future).toHaveLength(0)
    })
  })

  describe('REPLACE_STATE', () => {
    it('replaces the present state', () => {
      const replacement = structuredClone(state)

      replacement.trip.budget = 12000

      const result = historyReducer(history, {
        type: 'REPLACE_STATE',
        payload: {
          state: replacement,
        },
      })

      expect(result.present).toBe(replacement)
    })

    it('clears all previous undo history', () => {
      const updated = applyBudgets(history, [6000, 7000])

      const result = historyReducer(updated, {
        type: 'REPLACE_STATE',
        payload: {
          state,
        },
      })

      expect(result.past).toEqual([])
    })

    it('clears all previous redo history', () => {
      let updated = applyBudgets(history, [6000, 7000])

      updated = undo(updated)

      const result = historyReducer(updated, {
        type: 'REPLACE_STATE',
        payload: {
          state,
        },
      })

      expect(result.future).toEqual([])
    })

    it('prevents undoing to a state before replacement', () => {
      const updated = setBudget(history, 7000)

      const result = historyReducer(updated, {
        type: 'REPLACE_STATE',
        payload: {
          state,
        },
      })

      expect(undo(result)).toBe(result)
    })

    it('allows recording new history after replacement', () => {
      const replacement = structuredClone(state)

      replacement.trip.budget = 10000

      let result = historyReducer(history, {
        type: 'REPLACE_STATE',
        payload: {
          state: replacement,
        },
      })

      result = setBudget(result, 15000)
      result = undo(result)

      expect(result.present.trip.budget).toBe(10000)
    })

    it('does not mutate the existing history', () => {
      const updated = applyBudgets(history, [6000, 7000])
      const original = structuredClone(updated)

      historyReducer(updated, {
        type: 'REPLACE_STATE',
        payload: {
          state,
        },
      })

      expect(updated).toEqual(original)
    })
  })

  describe('ROLLBACK_HISTORY', () => {
    it('returns the supplied history snapshot', () => {
      const snapshot = applyBudgets(history, [6000, 7000])
      const updated = setBudget(snapshot, 9000)

      const result = historyReducer(updated, {
        type: 'ROLLBACK_HISTORY',
        payload: {
          history: snapshot,
        },
      })

      expect(result).toBe(snapshot)
    })

    it('restores the previous present state', () => {
      const snapshot = setBudget(history, 7000)
      const updated = setBudget(snapshot, 10000)

      const result = historyReducer(updated, {
        type: 'ROLLBACK_HISTORY',
        payload: {
          history: snapshot,
        },
      })

      expect(result.present.trip.budget).toBe(7000)
    })

    it('restores the previous past history', () => {
      const snapshot = applyBudgets(history, [6000, 7000])
      const updated = setBudget(snapshot, 9000)

      const result = historyReducer(updated, {
        type: 'ROLLBACK_HISTORY',
        payload: {
          history: snapshot,
        },
      })

      expect(result.past).toEqual(snapshot.past)
    })

    it('restores the previous future history', () => {
      const snapshot = undo(applyBudgets(history, [6000, 7000, 8000]))

      const updated = setBudget(snapshot, 9000)

      const result = historyReducer(updated, {
        type: 'ROLLBACK_HISTORY',
        payload: {
          history: snapshot,
        },
      })

      expect(result.future).toEqual(snapshot.future)
      expect(redo(result).present.trip.budget).toBe(8000)
    })

    it('supports rolling back to the initial empty history', () => {
      const updated = applyBudgets(history, [6000, 7000])

      const result = historyReducer(updated, {
        type: 'ROLLBACK_HISTORY',
        payload: {
          history,
        },
      })

      expect(result.present).toBe(state)
      expect(result.past).toEqual([])
      expect(result.future).toEqual([])
    })
  })

  describe('Unknown and no-op actions', () => {
    it('returns the same history for an unknown action', () => {
      const result = historyReducer(history, {
        type: 'UNKNOWN_ACTION',
      })

      expect(result).toBe(history)
    })

    it('does not record unknown actions in past', () => {
      const updated = setBudget(history, 7000)

      const result = historyReducer(updated, {
        type: 'UNKNOWN_ACTION',
      })

      expect(result.past).toHaveLength(1)
    })

    it('preserves future history when an unknown action occurs', () => {
      const updated = undo(setBudget(history, 7000))

      const result = historyReducer(updated, {
        type: 'UNKNOWN_ACTION',
      })

      expect(result).toBe(updated)
      expect(result.future).toHaveLength(1)
    })

    it('does not record a move from a nonexistent day', () => {
      const result = historyReducer(history, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-1',
          sourceDayId: 'missing-day',
          targetDayId: 'day-1',
          targetIndex: 0,
          lastModifiedAt: TIMESTAMP,
        },
      })

      expect(result).toBe(history)
    })

    it('does not record a move to a nonexistent day', () => {
      const result = historyReducer(history, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-1',
          sourceDayId: 'day-0',
          targetDayId: 'missing-day',
          targetIndex: 0,
          lastModifiedAt: TIMESTAMP,
        },
      })

      expect(result).toBe(history)
    })

    it('does not record an activity moved to its current position', () => {
      const result = historyReducer(history, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-2',
          sourceDayId: 'day-1',
          targetDayId: 'day-1',
          targetIndex: 0,
          lastModifiedAt: TIMESTAMP,
        },
      })

      expect(result).toBe(history)
    })
  })

  describe('Trip activity integration', () => {
    it('undoes an added activity', () => {
      const activity = {
        id: 'activity-new',
        title: 'Museum Visit',
        notes: 'Visit the museum.',
        duration: 120,
        cost: 500,
        tags: ['Sightseeing'],
        version: 1,
        lastModifiedAt: TIMESTAMP,
      }

      const updated = historyReducer(history, {
        type: 'ADD_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activity,
        },
      })

      expect(updated.present.trip.days[1].activities).toHaveLength(3)

      const result = undo(updated)

      expect(result.present.trip.days[1].activities).toHaveLength(2)
    })

    it('undoes a deleted activity', () => {
      const updated = historyReducer(history, {
        type: 'DELETE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'activity-2',
          lastModifiedAt: TIMESTAMP,
        },
      })

      expect(updated.present.trip.days[1].activities).toHaveLength(1)

      const result = undo(updated)

      expect(result.present.trip.days[1].activities).toHaveLength(2)

      expect(result.present.trip.days[1].activities[0].id).toBe('activity-2')
    })

    it('undoes and redoes an activity update', () => {
      const updated = historyReducer(history, {
        type: 'UPDATE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'activity-2',
          updates: {
            title: 'Private Airport Transfer',
            cost: 600,
          },
          lastModifiedAt: TIMESTAMP,
        },
      })

      const undone = undo(updated)

      expect(undone.present.trip.days[1].activities[0].title).toBe('Airport Transfer')

      const result = redo(undone)

      expect(result.present.trip.days[1].activities[0].title).toBe('Private Airport Transfer')

      expect(result.present.trip.days[1].activities[0].cost).toBe(600)
    })

    it('undoes and redoes movement between days', () => {
      const updated = historyReducer(history, {
        type: 'MOVE_ACTIVITY',
        payload: {
          activityId: 'activity-1',
          sourceDayId: 'day-0',
          targetDayId: 'day-1',
          targetIndex: 0,
          lastModifiedAt: TIMESTAMP,
        },
      })

      expect(updated.present.trip.days[0].activities).toHaveLength(0)
      expect(updated.present.trip.days[1].activities).toHaveLength(3)

      const undone = undo(updated)

      expect(undone.present.trip.days[0].activities).toHaveLength(1)
      expect(undone.present.trip.days[1].activities).toHaveLength(2)

      const result = redo(undone)

      expect(result.present.trip.days[0].activities).toHaveLength(0)
      expect(result.present.trip.days[1].activities).toHaveLength(3)
    })

    it('undoes and redoes archiving a day', () => {
      const updated = historyReducer(history, {
        type: 'ARCHIVE_DAY',
        payload: {
          id: 'day-1',
          lastModifiedAt: TIMESTAMP,
        },
      })

      expect(updated.present.trip.days[1].archived).toBe(true)

      const undone = undo(updated)

      expect(undone.present.trip.days[1].archived).toBe(false)

      expect(redo(undone).present.trip.days[1].archived).toBe(true)
    })

    it('undoes and redoes renaming a day', () => {
      const updated = historyReducer(history, {
        type: 'RENAME_DAY',
        payload: {
          id: 'day-1',
          title: 'Arrival in Cairo',
          lastModifiedAt: TIMESTAMP,
        },
      })

      const undone = undo(updated)

      expect(undone.present.trip.days[1].title).toBe('Day 1 - Arrival')

      expect(redo(undone).present.trip.days[1].title).toBe('Arrival in Cairo')
    })

    it('restores original activity version metadata when undoing', () => {
      const updated = historyReducer(history, {
        type: 'UPDATE_ACTIVITY',
        payload: {
          dayId: 'day-1',
          activityId: 'activity-2',
          updates: {
            cost: 900,
          },
          lastModifiedAt: TIMESTAMP,
        },
      })

      expect(updated.present.trip.days[1].activities[0].version).toBe(2)

      const result = undo(updated)

      expect(result.present).toEqual(state)
    })
  })
})
