import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  loadMutationQueue,
  saveMutationQueue,
  createMutation,
  enqueueMutation,
  removeMutation,
  clearMutationQueue,
  getNextMutation,
} from '../../utils/mutationQueue'

import { initialState } from '../../context/initialState'

const QUEUE_STORAGE_KEY = 'tripwise-mutation-queue'

function createState(budget = 5000) {
  const state = structuredClone(initialState)

  state.trip.budget = budget

  return state
}

function createTestMutation(id = 'mutation-1', budget = 5000) {
  return {
    id,
    state: createState(budget),
    createdAt: '2026-12-12T12:00:00.000Z',
  }
}

describe('Mutation queue utilities', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  // LOAD MUTATION QUEUE

  describe('loadMutationQueue', () => {
    it('returns an empty queue when no stored queue exists', () => {
      expect(loadMutationQueue()).toEqual([])
    })

    it('loads a valid stored mutation queue', () => {
      const queue = [createTestMutation()]

      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue))

      expect(loadMutationQueue()).toEqual(queue)
    })

    it('preserves the order of stored mutations', () => {
      const queue = [
        createTestMutation('mutation-1', 5000),
        createTestMutation('mutation-2', 6000),
        createTestMutation('mutation-3', 7000),
      ]

      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue))

      expect(loadMutationQueue()).toEqual(queue)
    })

    it.each([
      ['object', '{}'],
      ['null', 'null'],
      ['number', '123'],
      ['boolean', 'true'],
      ['string', '"invalid queue"'],
    ])('returns an empty queue for a stored %s', (_, value) => {
      localStorage.setItem(QUEUE_STORAGE_KEY, value)

      expect(loadMutationQueue()).toEqual([])
    })

    it('handles malformed JSON safely', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      localStorage.setItem(QUEUE_STORAGE_KEY, '{invalid-json')

      expect(loadMutationQueue()).toEqual([])
      expect(consoleSpy).toHaveBeenCalled()
    })

    it('filters invalid mutations while preserving valid mutations', () => {
      const validMutation = createTestMutation()

      const queue = [
        null,
        {},
        validMutation,
        {
          ...createTestMutation(),
          id: 123,
        },
        {
          ...createTestMutation(),
          createdAt: null,
        },
        {
          ...createTestMutation(),
          state: null,
        },
      ]

      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue))

      expect(loadMutationQueue()).toEqual([validMutation])
    })

    it('rejects mutations without an ID', () => {
      const mutation = createTestMutation()

      delete mutation.id

      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify([mutation]))

      expect(loadMutationQueue()).toEqual([])
    })

    it('rejects mutations without a creation timestamp', () => {
      const mutation = createTestMutation()

      delete mutation.createdAt

      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify([mutation]))

      expect(loadMutationQueue()).toEqual([])
    })

    it('rejects mutations containing an invalid trip state', () => {
      const mutation = {
        ...createTestMutation(),
        state: {},
      }

      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify([mutation]))

      expect(loadMutationQueue()).toEqual([])
    })

    it('handles localStorage read failures', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Storage unavailable')
      })

      expect(loadMutationQueue()).toEqual([])
      expect(consoleSpy).toHaveBeenCalled()
    })
  })

  // SAVE MUTATION QUEUE

  describe('saveMutationQueue', () => {
    it('successfully saves a mutation queue', () => {
      const queue = [createTestMutation()]

      expect(saveMutationQueue(queue)).toBe(true)

      expect(JSON.parse(localStorage.getItem(QUEUE_STORAGE_KEY))).toEqual(queue)
    })

    it('successfully saves an empty queue', () => {
      expect(saveMutationQueue([])).toBe(true)

      expect(localStorage.getItem(QUEUE_STORAGE_KEY)).toBe('[]')
    })

    it('replaces a previously stored queue', () => {
      saveMutationQueue([createTestMutation('mutation-1')])

      const replacementQueue = [createTestMutation('mutation-2')]

      saveMutationQueue(replacementQueue)

      expect(loadMutationQueue()).toEqual(replacementQueue)
    })

    it('preserves all mutation data during serialization', () => {
      const queue = [createTestMutation('mutation-1', 5000), createTestMutation('mutation-2', 7000)]

      saveMutationQueue(queue)

      expect(loadMutationQueue()).toEqual(queue)
    })

    it('does not mutate the original queue', () => {
      const queue = [createTestMutation()]
      const original = structuredClone(queue)

      saveMutationQueue(queue)

      expect(queue).toEqual(original)
    })

    it('returns false when localStorage cannot save data', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Storage quota exceeded')
      })

      expect(saveMutationQueue([createTestMutation()])).toBe(false)

      expect(consoleSpy).toHaveBeenCalled()
    })

    it('handles JSON serialization failures safely', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      const queue = []

      queue.push(queue)

      expect(saveMutationQueue(queue)).toBe(false)
      expect(consoleSpy).toHaveBeenCalled()
    })
  })

  // CREATE MUTATION

  describe('createMutation', () => {
    it('creates a mutation with a valid UUID', () => {
      const mutation = createMutation(createState())

      expect(mutation.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
    })

    it('generates unique IDs for separate mutations', () => {
      const state = createState()

      const firstMutation = createMutation(state)
      const secondMutation = createMutation(state)

      expect(firstMutation.id).not.toBe(secondMutation.id)
    })

    it('stores the complete trip state', () => {
      const state = createState(7000)

      const mutation = createMutation(state)

      expect(mutation.state).toEqual(state)
    })

    it('creates a valid ISO timestamp', () => {
      const mutation = createMutation(createState())

      expect(new Date(mutation.createdAt).toISOString()).toBe(mutation.createdAt)
    })

    it('uses the current timestamp when creating mutations', () => {
      const timestamp = '2026-12-12T12:00:00.000Z'

      vi.useFakeTimers()

      try {
        vi.setSystemTime(new Date(timestamp))

        const mutation = createMutation(createState())

        expect(mutation.createdAt).toBe(timestamp)
      } finally {
        vi.useRealTimers()
      }
    })

    it('creates an independent copy of the trip state', () => {
      const state = createState()

      const mutation = createMutation(state)

      expect(mutation.state).not.toBe(state)
      expect(mutation.state.trip).not.toBe(state.trip)

      expect(mutation.state.trip.days).not.toBe(state.trip.days)
    })

    it('protects queued state from later external mutations', () => {
      const state = createState(5000)

      const mutation = createMutation(state)

      state.trip.budget = 9000

      state.trip.days[0].activities[0].title = 'Changed activity'

      expect(mutation.state.trip.budget).toBe(5000)

      expect(mutation.state.trip.days[0].activities[0].title).toBe('Nile Cruise')
    })

    it('preserves the original state when creating mutations', () => {
      const state = createState()
      const original = structuredClone(state)

      createMutation(state)

      expect(state).toEqual(original)
    })
  })

  // ENQUEUE MUTATION

  describe('enqueueMutation', () => {
    it('adds a mutation to an empty queue', () => {
      const state = createState()

      const result = enqueueMutation([], state)

      expect(result).toHaveLength(1)
      expect(result[0].state).toEqual(state)
    })

    it('appends new mutations to the end of the queue', () => {
      const queue = [createTestMutation('mutation-1', 5000)]

      const result = enqueueMutation(queue, createState(7000))

      expect(result).toHaveLength(2)
      expect(result[0]).toBe(queue[0])
      expect(result[1].state.trip.budget).toBe(7000)
    })

    it('preserves mutation insertion order', () => {
      let queue = []

      queue = enqueueMutation(queue, createState(5000))
      queue = enqueueMutation(queue, createState(6000))
      queue = enqueueMutation(queue, createState(7000))

      expect(queue.map((mutation) => mutation.state.trip.budget)).toEqual([5000, 6000, 7000])
    })

    it('prevents consecutive duplicate mutations', () => {
      const state = createState()

      const queue = enqueueMutation([], state)

      const result = enqueueMutation(queue, state)

      expect(result).toBe(queue)
      expect(result).toHaveLength(1)
    })

    it('detects duplicate states with different object references', () => {
      const queue = enqueueMutation([], createState())

      const result = enqueueMutation(queue, createState())

      expect(result).toBe(queue)
      expect(result).toHaveLength(1)
    })

    it('allows a previously queued state after another change', () => {
      let queue = []

      queue = enqueueMutation(queue, createState(5000))
      queue = enqueueMutation(queue, createState(6000))
      queue = enqueueMutation(queue, createState(5000))

      expect(queue).toHaveLength(3)

      expect(queue.map((mutation) => mutation.state.trip.budget)).toEqual([5000, 6000, 5000])
    })

    it('detects changes inside nested activities', () => {
      const state = createState()

      const queue = enqueueMutation([], state)

      const updatedState = structuredClone(state)

      updatedState.trip.days[0].activities[0].cost = 900

      const result = enqueueMutation(queue, updatedState)

      expect(result).toHaveLength(2)

      expect(result[1].state.trip.days[0].activities[0].cost).toBe(900)
    })

    it('does not mutate the original queue', () => {
      const queue = [createTestMutation()]
      const original = structuredClone(queue)

      const result = enqueueMutation(queue, createState(7000))

      expect(queue).toEqual(original)
      expect(result).not.toBe(queue)
      expect(queue).toHaveLength(1)
    })

    it('stores a snapshot independent of the provided state', () => {
      const state = createState(5000)

      const queue = enqueueMutation([], state)

      state.trip.budget = 10000

      expect(queue[0].state.trip.budget).toBe(5000)
    })
  })

  // REMOVE MUTATION

  describe('removeMutation', () => {
    it('removes a mutation using its ID', () => {
      const queue = [createTestMutation('mutation-1'), createTestMutation('mutation-2')]

      const result = removeMutation(queue, 'mutation-1')

      expect(result).toHaveLength(1)
      expect(result[0].id).toBe('mutation-2')
    })

    it('removes a mutation from the middle of the queue', () => {
      const queue = [
        createTestMutation('mutation-1'),
        createTestMutation('mutation-2'),
        createTestMutation('mutation-3'),
      ]

      const result = removeMutation(queue, 'mutation-2')

      expect(result.map((mutation) => mutation.id)).toEqual(['mutation-1', 'mutation-3'])
    })

    it('removes the last remaining mutation', () => {
      const queue = [createTestMutation()]

      expect(removeMutation(queue, 'mutation-1')).toEqual([])
    })

    it('preserves the queue when the mutation ID is invalid', () => {
      const queue = [createTestMutation()]

      expect(removeMutation(queue, 'invalid-mutation')).toEqual(queue)
    })

    it('handles an empty mutation queue', () => {
      expect(removeMutation([], 'mutation-1')).toEqual([])
    })

    it('removes all mutations matching the same ID', () => {
      const queue = [
        createTestMutation('mutation-1'),
        createTestMutation('mutation-2'),
        createTestMutation('mutation-1'),
      ]

      const result = removeMutation(queue, 'mutation-1')

      expect(result.map((mutation) => mutation.id)).toEqual(['mutation-2'])
    })

    it('does not mutate the original queue', () => {
      const queue = [createTestMutation('mutation-1'), createTestMutation('mutation-2')]

      const original = structuredClone(queue)

      removeMutation(queue, 'mutation-1')

      expect(queue).toEqual(original)
    })
  })

  // CLEAR MUTATION QUEUE

  describe('clearMutationQueue', () => {
    it('clears all stored mutations', () => {
      saveMutationQueue([createTestMutation('mutation-1'), createTestMutation('mutation-2')])

      expect(clearMutationQueue()).toBe(true)
      expect(loadMutationQueue()).toEqual([])
    })

    it('stores an empty array after clearing the queue', () => {
      clearMutationQueue()

      expect(localStorage.getItem(QUEUE_STORAGE_KEY)).toBe('[]')
    })

    it('supports clearing an already empty queue', () => {
      expect(clearMutationQueue()).toBe(true)
      expect(loadMutationQueue()).toEqual([])
    })

    it('preserves unrelated localStorage data', () => {
      localStorage.setItem('unrelated-key', 'preserved-value')

      saveMutationQueue([createTestMutation()])
      clearMutationQueue()

      expect(localStorage.getItem('unrelated-key')).toBe('preserved-value')
    })

    it('returns false when clearing the stored queue fails', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Storage unavailable')
      })

      expect(clearMutationQueue()).toBe(false)
      expect(consoleSpy).toHaveBeenCalled()
    })
  })

  // GET NEXT MUTATION

  describe('getNextMutation', () => {
    it('returns the first mutation using FIFO ordering', () => {
      const queue = [createTestMutation('mutation-1'), createTestMutation('mutation-2')]

      expect(getNextMutation(queue)).toBe(queue[0])
    })

    it('returns null for an empty queue', () => {
      expect(getNextMutation([])).toBeNull()
    })

    it('returns the next mutation after removing the first one', () => {
      const queue = [createTestMutation('mutation-1'), createTestMutation('mutation-2')]

      const updatedQueue = removeMutation(queue, 'mutation-1')

      expect(getNextMutation(updatedQueue).id).toBe('mutation-2')
    })

    it('does not remove or modify the next mutation', () => {
      const queue = [createTestMutation('mutation-1'), createTestMutation('mutation-2')]

      const original = structuredClone(queue)

      getNextMutation(queue)

      expect(queue).toEqual(original)
      expect(queue).toHaveLength(2)
    })
  })

  // MUTATION QUEUE WORKFLOW

  describe('Mutation queue persistence workflow', () => {
    it('preserves pending changes through saving and loading', () => {
      let queue = []

      queue = enqueueMutation(queue, createState(6000))
      queue = enqueueMutation(queue, createState(7000))

      expect(saveMutationQueue(queue)).toBe(true)

      const restoredQueue = loadMutationQueue()

      expect(restoredQueue).toEqual(queue)
      expect(restoredQueue).toHaveLength(2)
    })

    it('processes queued mutations in FIFO order', () => {
      let queue = []

      queue = enqueueMutation(queue, createState(6000))
      queue = enqueueMutation(queue, createState(7000))
      queue = enqueueMutation(queue, createState(8000))

      const firstMutation = getNextMutation(queue)

      expect(firstMutation.state.trip.budget).toBe(6000)

      queue = removeMutation(queue, firstMutation.id)

      const secondMutation = getNextMutation(queue)

      expect(secondMutation.state.trip.budget).toBe(7000)

      queue = removeMutation(queue, secondMutation.id)

      const thirdMutation = getNextMutation(queue)

      expect(thirdMutation.state.trip.budget).toBe(8000)

      queue = removeMutation(queue, thirdMutation.id)

      expect(getNextMutation(queue)).toBeNull()
      expect(queue).toEqual([])
    })

    it('persists the remaining mutations after removing a processed mutation', () => {
      let queue = []

      queue = enqueueMutation(queue, createState(6000))
      queue = enqueueMutation(queue, createState(7000))

      saveMutationQueue(queue)

      const restoredQueue = loadMutationQueue()

      const firstMutation = getNextMutation(restoredQueue)

      const remainingQueue = removeMutation(restoredQueue, firstMutation.id)

      saveMutationQueue(remainingQueue)

      const finalQueue = loadMutationQueue()

      expect(finalQueue).toHaveLength(1)
      expect(finalQueue[0].state.trip.budget).toBe(7000)
    })
  })
})
