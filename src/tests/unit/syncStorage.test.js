import { beforeEach, describe, expect, it, vi } from 'vitest'

import { loadSyncMetadata, saveSyncMetadata } from '../../utils/syncStorage'

import { initialState } from '../../context/initialState'

const SYNC_STORAGE_KEY = 'tripwise-sync-metadata'

function createState(budget = 5000) {
  const state = structuredClone(initialState)

  state.trip.budget = budget

  return state
}

function createConflict(overrides = {}) {
  return {
    serverVersion: 3,
    serverState: createState(8000),
    ...overrides,
  }
}

function createMetadata(overrides = {}) {
  return {
    serverVersion: 2,
    serverSnapshot: createState(),
    conflict: null,
    ...overrides,
  }
}

function storeMetadata(metadata) {
  localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(metadata))
}

describe('Synchronization metadata storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  // LOAD SYNCHRONIZATION METADATA

  describe('loadSyncMetadata', () => {
    it('returns null when no stored metadata exists', () => {
      expect(loadSyncMetadata()).toBeNull()
    })

    it('loads valid synchronization metadata', () => {
      const metadata = createMetadata()

      storeMetadata(metadata)

      expect(loadSyncMetadata()).toEqual(metadata)
    })

    it('restores the stored server version', () => {
      storeMetadata(createMetadata({ serverVersion: 10 }))

      expect(loadSyncMetadata().serverVersion).toBe(10)
    })

    it('restores the complete server snapshot', () => {
      const serverSnapshot = createState(7000)

      storeMetadata(createMetadata({ serverSnapshot }))

      expect(loadSyncMetadata().serverSnapshot).toEqual(serverSnapshot)
    })

    it('restores a valid synchronization conflict', () => {
      const conflict = createConflict()

      storeMetadata(createMetadata({ conflict }))

      expect(loadSyncMetadata().conflict).toEqual(conflict)
    })

    it('returns null conflict when no conflict exists', () => {
      storeMetadata(createMetadata())

      expect(loadSyncMetadata().conflict).toBeNull()
    })

    it('normalizes missing conflict data to null', () => {
      const metadata = createMetadata()

      delete metadata.conflict

      storeMetadata(metadata)

      expect(loadSyncMetadata().conflict).toBeNull()
    })

    it.each([
      ['null', 'null'],
      ['empty object', '{}'],
      ['empty array', '[]'],
      ['numeric value', '123'],
      ['boolean value', 'true'],
      ['string value', '"invalid"'],
    ])('rejects stored metadata containing %s', (_, raw) => {
      localStorage.setItem(SYNC_STORAGE_KEY, raw)

      expect(loadSyncMetadata()).toBeNull()
    })

    it('handles malformed JSON safely', () => {
      const warningSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

      localStorage.setItem(SYNC_STORAGE_KEY, '{invalid-json')

      expect(loadSyncMetadata()).toBeNull()

      expect(warningSpy).toHaveBeenCalledWith(
        'Unable to load synchronization metadata:',
        expect.any(Error)
      )
    })

    it.each([
      ['zero', 0],
      ['negative', -1],
      ['decimal', 1.5],
      ['numeric string', '2'],
      ['NaN', NaN],
      ['Infinity', Infinity],
      ['null', null],
      ['undefined', undefined],
    ])('rejects a %s server version', (_, serverVersion) => {
      storeMetadata(createMetadata({ serverVersion }))

      expect(loadSyncMetadata()).toBeNull()
    })

    it('accepts the minimum valid server version', () => {
      storeMetadata(createMetadata({ serverVersion: 1 }))

      expect(loadSyncMetadata().serverVersion).toBe(1)
    })

    it.each([
      ['null', null],
      ['empty object', {}],
      ['undefined', undefined],
      ['string', 'invalid'],
      ['empty trip', { trip: {} }],
    ])('rejects a %s server snapshot', (_, serverSnapshot) => {
      storeMetadata(createMetadata({ serverSnapshot }))

      expect(loadSyncMetadata()).toBeNull()
    })

    it('rejects a snapshot with a negative budget', () => {
      storeMetadata(
        createMetadata({
          serverSnapshot: createState(-100),
        })
      )

      expect(loadSyncMetadata()).toBeNull()
    })

    it('rejects a snapshot without Unscheduled Ideas', () => {
      const serverSnapshot = createState()

      serverSnapshot.trip.days = serverSnapshot.trip.days.filter((day) => day.id !== 'day-0')

      storeMetadata(createMetadata({ serverSnapshot }))

      expect(loadSyncMetadata()).toBeNull()
    })

    it.each([
      ['empty conflict', {}],
      ['string conflict', 'invalid'],
      ['numeric conflict', 123],
      ['invalid server version', createConflict({ serverVersion: 0 })],
      ['decimal server version', createConflict({ serverVersion: 2.5 })],
      ['negative server version', createConflict({ serverVersion: -1 })],
      ['missing server version', createConflict({ serverVersion: undefined })],
      ['invalid server state', createConflict({ serverState: {} })],
      ['missing server state', createConflict({ serverState: undefined })],
    ])('discards %s while preserving valid metadata', (_, conflict) => {
      const metadata = createMetadata({ conflict })

      storeMetadata(metadata)

      const result = loadSyncMetadata()

      expect(result).toEqual({
        serverVersion: metadata.serverVersion,
        serverSnapshot: metadata.serverSnapshot,
        conflict: null,
      })
    })

    it('returns only supported metadata fields', () => {
      storeMetadata({
        ...createMetadata(),
        unexpectedField: 'ignored',
      })

      expect(loadSyncMetadata()).toEqual(createMetadata())
    })

    it('handles localStorage read failures', () => {
      const warningSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Storage unavailable')
      })

      expect(loadSyncMetadata()).toBeNull()

      expect(warningSpy).toHaveBeenCalled()
    })
  })

  // SAVE SYNCHRONIZATION METADATA

  describe('saveSyncMetadata', () => {
    it('successfully stores valid synchronization metadata', () => {
      const metadata = createMetadata()

      saveSyncMetadata(metadata)

      expect(JSON.parse(localStorage.getItem(SYNC_STORAGE_KEY))).toEqual(metadata)
    })

    it('stores the server version and complete snapshot', () => {
      const metadata = createMetadata({
        serverVersion: 15,
        serverSnapshot: createState(9000),
      })

      saveSyncMetadata(metadata)

      const stored = JSON.parse(localStorage.getItem(SYNC_STORAGE_KEY))

      expect(stored.serverVersion).toBe(15)
      expect(stored.serverSnapshot).toEqual(metadata.serverSnapshot)
    })

    it('stores valid conflict metadata', () => {
      const conflict = createConflict()

      saveSyncMetadata(createMetadata({ conflict }))

      const stored = JSON.parse(localStorage.getItem(SYNC_STORAGE_KEY))

      expect(stored.conflict).toEqual(conflict)
    })

    it('stores null when no conflict exists', () => {
      saveSyncMetadata(createMetadata())

      expect(loadSyncMetadata().conflict).toBeNull()
    })

    it('normalizes missing conflict data to null', () => {
      const metadata = createMetadata()

      delete metadata.conflict

      saveSyncMetadata(metadata)

      expect(loadSyncMetadata().conflict).toBeNull()
    })

    it.each([
      ['null', null],
      ['undefined', undefined],
      ['empty object', {}],
      ['string', 'invalid'],
      ['zero server version', createMetadata({ serverVersion: 0 })],
      ['negative server version', createMetadata({ serverVersion: -1 })],
      ['decimal server version', createMetadata({ serverVersion: 1.5 })],
      ['string server version', createMetadata({ serverVersion: '2' })],
      ['invalid server snapshot', createMetadata({ serverSnapshot: {} })],
      ['missing server snapshot', createMetadata({ serverSnapshot: undefined })],
    ])('does not save %s metadata', (_, metadata) => {
      const storageSpy = vi.spyOn(Storage.prototype, 'setItem')

      saveSyncMetadata(metadata)

      expect(storageSpy).not.toHaveBeenCalled()

      expect(localStorage.getItem(SYNC_STORAGE_KEY)).toBeNull()
    })

    it('preserves existing metadata when invalid metadata is provided', () => {
      const metadata = createMetadata()

      saveSyncMetadata(metadata)

      saveSyncMetadata(createMetadata({ serverVersion: -1 }))

      expect(loadSyncMetadata()).toEqual(metadata)
    })

    it('replaces existing metadata with a newer snapshot', () => {
      saveSyncMetadata(createMetadata())

      const updatedMetadata = createMetadata({
        serverVersion: 10,
        serverSnapshot: createState(7500),
      })

      saveSyncMetadata(updatedMetadata)

      expect(loadSyncMetadata()).toEqual(updatedMetadata)
    })

    it('discards invalid conflict data when saving', () => {
      saveSyncMetadata(
        createMetadata({
          conflict: createConflict({
            serverVersion: 0,
          }),
        })
      )

      expect(loadSyncMetadata().conflict).toBeNull()
    })

    it('discards conflicts containing invalid server states', () => {
      saveSyncMetadata(
        createMetadata({
          conflict: createConflict({
            serverState: {},
          }),
        })
      )

      expect(loadSyncMetadata().conflict).toBeNull()
    })

    it('does not store unsupported metadata fields', () => {
      saveSyncMetadata({
        ...createMetadata(),
        unexpectedField: 'ignored',
      })

      const stored = JSON.parse(localStorage.getItem(SYNC_STORAGE_KEY))

      expect(stored).toEqual(createMetadata())
    })

    it('does not mutate the provided metadata', () => {
      const metadata = createMetadata({
        conflict: createConflict(),
      })

      const original = structuredClone(metadata)

      saveSyncMetadata(metadata)

      expect(metadata).toEqual(original)
    })

    it('handles localStorage write failures safely', () => {
      const warningSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Storage quota exceeded')
      })

      expect(() => {
        saveSyncMetadata(createMetadata())
      }).not.toThrow()

      expect(warningSpy).toHaveBeenCalledWith(
        'Unable to save synchronization metadata:',
        expect.any(Error)
      )
    })

    it('handles JSON serialization failures safely', () => {
      const warningSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

      const metadata = createMetadata()

      metadata.serverSnapshot.circularReference = metadata.serverSnapshot

      expect(() => {
        saveSyncMetadata(metadata)
      }).not.toThrow()

      expect(warningSpy).toHaveBeenCalled()
    })

    it('preserves unrelated localStorage entries', () => {
      localStorage.setItem('unrelated-key', 'preserved-value')

      saveSyncMetadata(createMetadata())

      expect(localStorage.getItem('unrelated-key')).toBe('preserved-value')
    })
  })

  // SYNCHRONIZATION PERSISTENCE WORKFLOW

  describe('Synchronization persistence workflow', () => {
    it('preserves metadata through a complete save and load cycle', () => {
      const metadata = createMetadata({
        serverVersion: 20,
        serverSnapshot: createState(7000),
      })

      saveSyncMetadata(metadata)

      expect(loadSyncMetadata()).toEqual(metadata)
    })

    it('preserves unresolved conflicts across save and load operations', () => {
      const metadata = createMetadata({
        conflict: createConflict(),
      })

      saveSyncMetadata(metadata)

      const restored = loadSyncMetadata()

      expect(restored.conflict).toEqual(metadata.conflict)
      expect(restored.serverVersion).toBe(2)
      expect(restored.conflict.serverVersion).toBe(3)
    })

    it('preserves separate server and conflict snapshots', () => {
      const metadata = createMetadata({
        serverSnapshot: createState(5000),
        conflict: createConflict({
          serverState: createState(8000),
        }),
      })

      saveSyncMetadata(metadata)

      const restored = loadSyncMetadata()

      expect(restored.serverSnapshot.trip.budget).toBe(5000)

      expect(restored.conflict.serverState.trip.budget).toBe(8000)
    })

    it('clears a resolved conflict when updated metadata is saved', () => {
      saveSyncMetadata(
        createMetadata({
          conflict: createConflict(),
        })
      )

      const resolvedMetadata = createMetadata({
        serverVersion: 3,
        serverSnapshot: createState(8000),
        conflict: null,
      })

      saveSyncMetadata(resolvedMetadata)

      expect(loadSyncMetadata()).toEqual(resolvedMetadata)
    })

    it('preserves saved metadata independently of later state changes', () => {
      const metadata = createMetadata({
        serverSnapshot: createState(5000),
      })

      saveSyncMetadata(metadata)

      metadata.serverSnapshot.trip.budget = 9999

      expect(loadSyncMetadata().serverSnapshot.trip.budget).toBe(5000)
    })

    it('preserves day and activity version metadata', () => {
      const serverSnapshot = createState()

      serverSnapshot.trip.days[1].version = 4
      serverSnapshot.trip.days[1].activities[0].version = 5

      saveSyncMetadata(createMetadata({ serverSnapshot }))

      const restored = loadSyncMetadata()

      expect(restored.serverSnapshot.trip.days[1].version).toBe(4)

      expect(restored.serverSnapshot.trip.days[1].activities[0].version).toBe(5)
    })

    it('preserves the local trip and offline mutation queue storage entries', () => {
      const localTrip = JSON.stringify(createState(6000))
      const mutationQueue = JSON.stringify([{ id: 'pending-1' }])

      localStorage.setItem('tripwise-app-state', localTrip)

      localStorage.setItem('tripwise-mutation-queue', mutationQueue)

      saveSyncMetadata(
        createMetadata({
          conflict: createConflict(),
        })
      )

      expect(localStorage.getItem('tripwise-app-state')).toBe(localTrip)

      expect(localStorage.getItem('tripwise-mutation-queue')).toBe(mutationQueue)
    })
  })
})
