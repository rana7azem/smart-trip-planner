import { beforeEach, describe, expect, it, vi } from 'vitest'

import { isValidStoredState, saveState, loadState, clearStoredState } from '../../utils/storage'

import { initialState } from '../../context/initialState'

const STORAGE_KEY = 'tripwise-app-state'
const STORAGE_VERSION = 1
const TIMESTAMP = '2026-12-12T12:00:00.000Z'

function createState() {
  return structuredClone(initialState)
}

function createStoredData(state = createState(), version = STORAGE_VERSION) {
  return {
    version,
    savedAt: TIMESTAMP,
    state,
  }
}

describe('Trip storage utilities', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  // STORED STATE VALIDATION

  describe('isValidStoredState', () => {
    it('accepts a valid initial trip state', () => {
      expect(isValidStoredState(createState())).toBe(true)
    })

    it.each([
      ['null', null],
      ['undefined', undefined],
      ['empty object', {}],
      ['number', 123],
      ['string', 'invalid'],
      ['boolean', true],
      ['empty array', []],
      ['null trip', { trip: null }],
      ['invalid trip type', { trip: 'invalid' }],
    ])('rejects %s as stored state', (_, state) => {
      expect(isValidStoredState(state)).toBe(false)
    })

    it('rejects a trip with an invalid title', () => {
      const state = createState()

      state.trip.title = 123

      expect(isValidStoredState(state)).toBe(false)
    })

    it.each([
      ['negative budget', -100],
      ['NaN budget', NaN],
      ['infinite budget', Infinity],
      ['string budget', '5000'],
      ['null budget', null],
      ['missing budget', undefined],
    ])('rejects a trip with %s', (_, budget) => {
      const state = createState()

      state.trip.budget = budget

      expect(isValidStoredState(state)).toBe(false)
    })

    it('accepts a zero budget', () => {
      const state = createState()

      state.trip.budget = 0

      expect(isValidStoredState(state)).toBe(true)
    })

    it('accepts a decimal budget', () => {
      const state = createState()

      state.trip.budget = 5000.5

      expect(isValidStoredState(state)).toBe(true)
    })

    it('rejects a trip without a days array', () => {
      const state = createState()

      delete state.trip.days

      expect(isValidStoredState(state)).toBe(false)
    })

    it('rejects a non-array days value', () => {
      const state = createState()

      state.trip.days = {}

      expect(isValidStoredState(state)).toBe(false)
    })

    it('rejects a trip with no days', () => {
      const state = createState()

      state.trip.days = []

      expect(isValidStoredState(state)).toBe(false)
    })

    it('rejects a trip without the Unscheduled Ideas day', () => {
      const state = createState()

      state.trip.days = state.trip.days.filter((day) => day.id !== 'day-0')

      expect(isValidStoredState(state)).toBe(false)
    })

    it('rejects a trip with archived Unscheduled Ideas', () => {
      const state = createState()

      state.trip.days[0].archived = true

      expect(isValidStoredState(state)).toBe(false)
    })

    it('accepts archived regular days', () => {
      const state = createState()

      state.trip.days[1].archived = true

      expect(isValidStoredState(state)).toBe(true)
    })

    it('accepts days with empty activity lists', () => {
      const state = createState()

      state.trip.days[1].activities = []

      expect(isValidStoredState(state)).toBe(true)
    })

    it.each([
      ['id', 123],
      ['title', null],
      ['archived', 'false'],
      ['activities', null],
      ['activities', {}],
    ])('rejects an invalid day field: %s', (field, value) => {
      const state = createState()

      state.trip.days[1][field] = value

      expect(isValidStoredState(state)).toBe(false)
    })

    it('rejects a null day', () => {
      const state = createState()

      state.trip.days.push(null)

      expect(isValidStoredState(state)).toBe(false)
    })

    it('rejects a non-object day', () => {
      const state = createState()

      state.trip.days.push('invalid day')

      expect(isValidStoredState(state)).toBe(false)
    })

    it.each([
      ['id', 123],
      ['title', null],
      ['notes', null],
      ['duration', 0],
      ['duration', -30],
      ['duration', 30.5],
      ['duration', '60'],
      ['duration', NaN],
      ['duration', Infinity],
      ['cost', -100],
      ['cost', NaN],
      ['cost', Infinity],
      ['cost', '500'],
      ['cost', null],
      ['tags', null],
      ['tags', 'Hotel'],
      ['tags', [123]],
      ['tags', ['Hotel', null]],
    ])('rejects invalid activity field %s with value %j', (field, value) => {
      const state = createState()

      state.trip.days[1].activities[0][field] = value

      expect(isValidStoredState(state)).toBe(false)
    })

    it('rejects a null activity', () => {
      const state = createState()

      state.trip.days[1].activities.push(null)

      expect(isValidStoredState(state)).toBe(false)
    })

    it('rejects a non-object activity', () => {
      const state = createState()

      state.trip.days[1].activities.push('invalid activity')

      expect(isValidStoredState(state)).toBe(false)
    })

    it('accepts activities with zero cost', () => {
      const state = createState()

      state.trip.days[1].activities[0].cost = 0

      expect(isValidStoredState(state)).toBe(true)
    })

    it('accepts activities with decimal costs', () => {
      const state = createState()

      state.trip.days[1].activities[0].cost = 125.75

      expect(isValidStoredState(state)).toBe(true)
    })

    it('accepts activities with empty notes', () => {
      const state = createState()

      state.trip.days[1].activities[0].notes = ''

      expect(isValidStoredState(state)).toBe(true)
    })

    it('accepts activities with multiple string tags', () => {
      const state = createState()

      state.trip.days[1].activities[0].tags = ['Transit', 'Sightseeing']

      expect(isValidStoredState(state)).toBe(true)
    })

    it('accepts a trip containing only Unscheduled Ideas', () => {
      const state = createState()

      state.trip.days = [state.trip.days[0]]

      expect(isValidStoredState(state)).toBe(true)
    })

    it('does not mutate the validated state', () => {
      const state = createState()
      const original = structuredClone(state)

      isValidStoredState(state)

      expect(state).toEqual(original)
    })
  })

  // SAVE STATE

  describe('saveState', () => {
    it('successfully saves a valid trip state', () => {
      expect(saveState(createState())).toBe(true)

      expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull()
    })

    it('stores the correct storage schema version', () => {
      saveState(createState())

      const data = JSON.parse(localStorage.getItem(STORAGE_KEY))

      expect(data.version).toBe(STORAGE_VERSION)
    })

    it('stores the complete trip state', () => {
      const state = createState()

      saveState(state)

      const data = JSON.parse(localStorage.getItem(STORAGE_KEY))

      expect(data.state).toEqual(state)
    })

    it('stores a valid ISO timestamp', () => {
      saveState(createState())

      const data = JSON.parse(localStorage.getItem(STORAGE_KEY))

      expect(new Date(data.savedAt).toISOString()).toBe(data.savedAt)
    })

    it('records the current save timestamp', () => {
      vi.useFakeTimers()

      try {
        vi.setSystemTime(new Date(TIMESTAMP))

        saveState(createState())

        const data = JSON.parse(localStorage.getItem(STORAGE_KEY))

        expect(data.savedAt).toBe(TIMESTAMP)
      } finally {
        vi.useRealTimers()
      }
    })

    it('rejects invalid state without writing to storage', () => {
      const storageSpy = vi.spyOn(Storage.prototype, 'setItem')

      expect(saveState({})).toBe(false)
      expect(storageSpy).not.toHaveBeenCalled()
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    })

    it('preserves previously saved data when invalid state is provided', () => {
      saveState(createState())

      const original = localStorage.getItem(STORAGE_KEY)

      expect(saveState(null)).toBe(false)

      expect(localStorage.getItem(STORAGE_KEY)).toBe(original)
    })

    it('replaces previously saved state with updated state', () => {
      const state = createState()

      saveState(state)

      state.trip.budget = 7000

      saveState(state)

      const data = JSON.parse(localStorage.getItem(STORAGE_KEY))

      expect(data.state.trip.budget).toBe(7000)
    })

    it('does not mutate the original state', () => {
      const state = createState()
      const original = structuredClone(state)

      saveState(state)

      expect(state).toEqual(original)
    })

    it('handles localStorage write failures', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Storage quota exceeded')
      })

      expect(saveState(createState())).toBe(false)

      expect(consoleSpy).toHaveBeenCalledWith('Failed to save trip data:', expect.any(Error))
    })

    it('handles JSON serialization failures', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      const state = createState()

      state.circularReference = state

      expect(saveState(state)).toBe(false)

      expect(consoleSpy).toHaveBeenCalled()
    })
  })

  // LOAD STATE

  describe('loadState', () => {
    it('returns the fallback state when storage is empty', () => {
      const fallbackState = createState()

      expect(loadState(fallbackState)).toBe(fallbackState)
    })

    it('loads a valid stored trip state', () => {
      const savedState = createState()

      savedState.trip.budget = 7000

      localStorage.setItem(STORAGE_KEY, JSON.stringify(createStoredData(savedState)))

      expect(loadState(createState())).toEqual(savedState)
    })

    it('returns the stored state instead of the fallback state', () => {
      const savedState = createState()

      savedState.trip.budget = 9000

      saveState(savedState)

      const fallbackState = createState()
      const result = loadState(fallbackState)

      expect(result.trip.budget).toBe(9000)
      expect(result).not.toEqual(fallbackState)
    })

    it.each([
      ['older version', 0],
      ['newer version', 2],
      ['string version', '1'],
      ['null version', null],
    ])('rejects stored data with %s', (_, version) => {
      const fallbackState = createState()

      localStorage.setItem(STORAGE_KEY, JSON.stringify(createStoredData(createState(), version)))

      expect(loadState(fallbackState)).toBe(fallbackState)
    })

    it('rejects stored data without a schema version', () => {
      const fallbackState = createState()

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          state: createState(),
        })
      )

      expect(loadState(fallbackState)).toBe(fallbackState)
    })

    it.each([
      ['null', 'null'],
      ['empty object', '{}'],
      ['empty array', '[]'],
      ['numeric value', '123'],
      ['boolean value', 'true'],
      ['string value', '"invalid"'],
    ])('returns fallback state for stored %s', (_, rawData) => {
      const fallbackState = createState()

      localStorage.setItem(STORAGE_KEY, rawData)

      expect(loadState(fallbackState)).toBe(fallbackState)
    })

    it('returns fallback state for malformed JSON', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      const fallbackState = createState()

      localStorage.setItem(STORAGE_KEY, '{invalid-json')

      expect(loadState(fallbackState)).toBe(fallbackState)

      expect(consoleSpy).toHaveBeenCalledWith('Failed to load trip data:', expect.any(Error))
    })

    it('rejects stored data containing an invalid trip state', () => {
      const fallbackState = createState()

      localStorage.setItem(STORAGE_KEY, JSON.stringify(createStoredData({})))

      expect(loadState(fallbackState)).toBe(fallbackState)
    })

    it('rejects stored data with corrupted nested activities', () => {
      const fallbackState = createState()
      const corruptedState = createState()

      corruptedState.trip.days[1].activities[0].cost = -100

      localStorage.setItem(STORAGE_KEY, JSON.stringify(createStoredData(corruptedState)))

      expect(loadState(fallbackState)).toBe(fallbackState)
    })

    it('handles localStorage read failures', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Storage unavailable')
      })

      const fallbackState = createState()

      expect(loadState(fallbackState)).toBe(fallbackState)

      expect(consoleSpy).toHaveBeenCalled()
    })

    it('does not mutate the fallback state', () => {
      const fallbackState = createState()
      const original = structuredClone(fallbackState)

      saveState(createState())

      loadState(fallbackState)

      expect(fallbackState).toEqual(original)
    })
  })

  // CLEAR STORED STATE

  describe('clearStoredState', () => {
    it('successfully removes saved trip data', () => {
      saveState(createState())

      expect(clearStoredState()).toBe(true)

      expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    })

    it('supports clearing an already empty storage entry', () => {
      expect(clearStoredState()).toBe(true)

      expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    })

    it('preserves unrelated localStorage entries', () => {
      localStorage.setItem('unrelated-key', 'preserved-value')

      saveState(createState())

      clearStoredState()

      expect(localStorage.getItem('unrelated-key')).toBe('preserved-value')
    })

    it('preserves the offline mutation queue', () => {
      localStorage.setItem('tripwise-mutation-queue', '[]')

      saveState(createState())

      clearStoredState()

      expect(localStorage.getItem('tripwise-mutation-queue')).toBe('[]')
    })

    it('returns fallback state after saved data is cleared', () => {
      const fallbackState = createState()

      saveState(createState())

      clearStoredState()

      expect(loadState(fallbackState)).toBe(fallbackState)
    })

    it('handles localStorage removal failures', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
        throw new Error('Storage unavailable')
      })

      expect(clearStoredState()).toBe(false)

      expect(consoleSpy).toHaveBeenCalledWith('Failed to clear trip data:', expect.any(Error))
    })
  })

  // DATA PERSISTENCE WORKFLOW

  describe('Data persistence workflow', () => {
    it('preserves state through a complete save and load cycle', () => {
      const state = createState()

      state.trip.budget = 7500

      state.trip.days[1].title = 'Updated Arrival Day'

      state.trip.days[1].activities[0].cost = 450

      expect(saveState(state)).toBe(true)

      expect(loadState(createState())).toEqual(state)
    })

    it('preserves activity version and timestamp metadata', () => {
      const state = createState()
      const activity = state.trip.days[1].activities[0]

      activity.version = 5
      activity.lastModifiedAt = TIMESTAMP

      saveState(state)

      const result = loadState(createState())

      expect(result.trip.days[1].activities[0].version).toBe(5)

      expect(result.trip.days[1].activities[0].lastModifiedAt).toBe(TIMESTAMP)
    })

    it('preserves day version and timestamp metadata', () => {
      const state = createState()

      state.trip.days[1].version = 4
      state.trip.days[1].lastModifiedAt = TIMESTAMP

      saveState(state)

      const result = loadState(createState())

      expect(result.trip.days[1].version).toBe(4)

      expect(result.trip.days[1].lastModifiedAt).toBe(TIMESTAMP)
    })

    it('preserves archived days and their activities', () => {
      const state = createState()

      state.trip.days[1].archived = true

      saveState(state)

      const result = loadState(createState())

      expect(result.trip.days[1].archived).toBe(true)

      expect(result.trip.days[1].activities).toEqual(state.trip.days[1].activities)
    })

    it('keeps saved data independent of later state mutations', () => {
      const state = createState()

      saveState(state)

      state.trip.budget = 9999

      const result = loadState(createState())

      expect(result.trip.budget).toBe(5000)
    })

    it('supports saving again after clearing stored data', () => {
      saveState(createState())

      clearStoredState()

      const updatedState = createState()

      updatedState.trip.budget = 8000

      expect(saveState(updatedState)).toBe(true)

      expect(loadState(createState()).trip.budget).toBe(8000)
    })
  })
})
