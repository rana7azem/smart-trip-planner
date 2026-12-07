import { isValidStoredState } from './storage'

const QUEUE_STORAGE_KEY = 'tripwise-mutation-queue'

export function loadMutationQueue() {
  try {
    const storedQueue = localStorage.getItem(QUEUE_STORAGE_KEY)

    if (!storedQueue) {
      return []
    }

    const queue = JSON.parse(storedQueue)

    if (!Array.isArray(queue)) {
      return []
    }

    return queue.filter(
      (mutation) =>
        mutation &&
        typeof mutation.id === 'string' &&
        typeof mutation.createdAt === 'string' &&
        isValidStoredState(mutation.state)
    )
  } catch (error) {
    console.error('Failed to load mutation queue:', error)

    return []
  }
}

export function saveMutationQueue(queue) {
  try {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue))

    return true
  } catch (error) {
    console.error('Failed to save mutation queue:', error)

    return false
  }
}

export function createMutation(state) {
  return {
    id: crypto.randomUUID(),
    state: structuredClone(state),
    createdAt: new Date().toISOString(),
  }
}

export function enqueueMutation(queue, state) {
  const lastMutation = queue[queue.length - 1]

  if (lastMutation && JSON.stringify(lastMutation.state) === JSON.stringify(state)) {
    return queue
  }

  return [...queue, createMutation(state)]
}

export function removeMutation(queue, mutationId) {
  return queue.filter((mutation) => mutation.id !== mutationId)
}

export function clearMutationQueue() {
  return saveMutationQueue([])
}

export function getNextMutation(queue) {
  return queue[0] || null
}
