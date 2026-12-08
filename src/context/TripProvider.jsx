import { useEffect, useMemo, useReducer, useRef, useState, useCallback } from 'react'
import { TripContext } from './TripContext'
import { initialState } from './initialState'
import { historyReducer, createHistoryState } from './historyReducer'
import { loadState, saveState, isValidStoredState } from '../utils/storage'
import { loadSyncMetadata, saveSyncMetadata } from '../utils/syncStorage'
import {
  loadMutationQueue,
  saveMutationQueue,
  enqueueMutation,
  removeMutation,
  getNextMutation,
} from '../utils/mutationQueue'
import { fetchTrip, updateTrip } from '../services/tripApi'
import useOnlineStatus from '../hooks/useOnlineStatus'
import useBackgroundSync from '../hooks/useBackgroundSync'

function initializeHistory(defaultState) {
  return createHistoryState(loadState(defaultState))
}

function isSameState(first, second) {
  if (first === second) {
    return true
  }

  return JSON.stringify(first) === JSON.stringify(second)
}

function isValidResponse(response) {
  return (
    response &&
    isValidStoredState(response.state) &&
    Number.isInteger(response.version) &&
    response.version >= 1
  )
}

function getConflictData(error) {
  const data = error.data

  if (
    error.status !== 409 ||
    !isValidStoredState(data?.serverState) ||
    !Number.isInteger(data?.serverVersion) ||
    data.serverVersion < 1
  ) {
    return null
  }

  return {
    serverState: data.serverState,
    serverVersion: data.serverVersion,
  }
}

function initializeClient(defaultState) {
  return {
    history: initializeHistory(defaultState),
    mutationQueue: loadMutationQueue(),
  }
}

function clientReducer(client, action) {
  if (action.type === 'UPDATE_MUTATION_QUEUE') {
    return {
      ...client,
      mutationQueue: action.payload.update(client.mutationQueue),
    }
  }

  const nextHistory = historyReducer(client.history, action)

  if (nextHistory === client.history) {
    return client
  }

  const shouldQueue =
    action.type !== 'REPLACE_STATE' &&
    action.type !== 'ROLLBACK_HISTORY' &&
    (!action.meta?.isOnline || client.mutationQueue.length > 0) &&
    !isSameState(client.history.present, nextHistory.present)

  return {
    history: nextHistory,
    mutationQueue: shouldQueue
      ? [
          ...client.mutationQueue,
          {
            id: action.meta.mutationId,
            state: nextHistory.present,
            createdAt: action.meta.createdAt,
          },
        ]
      : client.mutationQueue,
  }
}

export default function TripProvider({ children }) {
  const [client, dispatchClient] = useReducer(clientReducer, initialState, initializeClient)

  const { history, mutationQueue } = client

  const [storedMetadata] = useState(loadSyncMetadata)

  const [serverVersion, setServerVersion] = useState(storedMetadata?.serverVersion ?? null)

  const [serverSnapshot, setServerSnapshot] = useState(storedMetadata?.serverSnapshot ?? null)

  const [syncStatus, setSyncStatus] = useState('loading')
  const [syncError, setSyncError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  const [conflict, setConflict] = useState(storedMetadata?.conflict ?? null)

  const [isInitialized, setIsInitialized] = useState(false)
  const [isResolving, setIsResolving] = useState(false)
  const [isPolling, setIsPolling] = useState(false)

  const confirmedHistoryRef = useRef(null)
  const latestHistoryRef = useRef(history)
  const latestQueueRef = useRef(mutationQueue)
  const isSavingRef = useRef(false)
  const isPollingRef = useRef(false)

  const isOnline = useOnlineStatus()

  const state = history.present

  const canUndo = history.past.length > 0
  const canRedo = history.future.length > 0

  const hasPendingChanges = useMemo(
    () =>
      mutationQueue.length > 0 || (serverSnapshot !== null && !isSameState(state, serverSnapshot)),
    [mutationQueue.length, state, serverSnapshot]
  )

  const dispatch = useCallback((action) => {
    dispatchClient({
      ...action,
      meta: {
        ...action.meta,
        isOnline: navigator.onLine,
        mutationId: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      },
    })
  }, [])

  const setMutationQueue = useCallback((update) => {
    dispatchClient({
      type: 'UPDATE_MUTATION_QUEUE',
      payload: {
        update,
      },
    })
  }, [])

  useEffect(() => {
    latestHistoryRef.current = history
  }, [history])

  useEffect(() => {
    latestQueueRef.current = mutationQueue
  }, [mutationQueue])

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    saveMutationQueue(mutationQueue)
  }, [mutationQueue])

  // Persist synchronization metadata for safe recovery after reload.
  useEffect(() => {
    if (!isInitialized) {
      return
    }

    if (serverVersion === null || serverSnapshot === null) {
      return
    }

    saveSyncMetadata({
      serverVersion,
      serverSnapshot,
      conflict,
    })
  }, [isInitialized, serverVersion, serverSnapshot, conflict])

  // Initialize and verify persisted server metadata.
  useEffect(() => {
    if (!isOnline || isInitialized) {
      return
    }

    let cancelled = false

    async function initializeServer() {
      try {
        const response = await fetchTrip()

        if (cancelled) {
          return
        }

        if (!isValidResponse(response)) {
          throw new Error('Invalid server response.')
        }

        const currentHistory = latestHistoryRef.current
        const currentState = currentHistory.present
        const currentQueue = latestQueueRef.current

        const storedVersion = storedMetadata?.serverVersion
        const storedSnapshot = storedMetadata?.serverSnapshot
        const storedConflict = storedMetadata?.conflict

        const statesMatch = isSameState(currentState, response.state)

        const hasLocalChanges =
          currentQueue.length > 0 ||
          (storedSnapshot ? !isSameState(currentState, storedSnapshot) : !statesMatch)

        const serverChanged =
          storedVersion !== undefined &&
          (response.version !== storedVersion || !isSameState(response.state, storedSnapshot))

        if (
          !statesMatch &&
          (storedConflict || (serverChanged && hasLocalChanges) || !storedMetadata)
        ) {
          setServerVersion(storedVersion ?? response.version)

          setServerSnapshot(storedSnapshot ?? response.state)

          confirmedHistoryRef.current = createHistoryState(storedSnapshot ?? response.state)

          setConflict({
            serverState: response.state,
            serverVersion: response.version,
          })

          setSyncStatus('conflict')

          setSyncError('The server contains a different version of this trip.')

          setIsInitialized(true)

          return
        }

        setServerVersion(response.version)
        setServerSnapshot(response.state)
        setConflict(null)

        if (statesMatch) {
          confirmedHistoryRef.current = currentHistory

          // The latest local state is already present on the server.
          setMutationQueue(() => [])
        } else if (!hasLocalChanges) {
          confirmedHistoryRef.current = createHistoryState(response.state)

          dispatch({
            type: 'REPLACE_STATE',
            payload: {
              state: response.state,
            },
          })
        } else {
          confirmedHistoryRef.current = createHistoryState(storedSnapshot ?? response.state)
        }

        setSyncError('')
        setSyncStatus('idle')
        setIsInitialized(true)
      } catch (error) {
        if (cancelled) {
          return
        }

        if (!navigator.onLine) {
          return
        }

        setSyncStatus('error')

        setSyncError(error.message || 'Failed to connect to the server.')
      }
    }

    initializeServer()

    return () => {
      cancelled = true
    }
  }, [isOnline, retryCount, isInitialized, storedMetadata, dispatch, setMutationQueue])

  // Synchronize local changes with the server.
  useEffect(() => {
    if (
      !isInitialized ||
      !isOnline ||
      isSavingRef.current ||
      isPollingRef.current ||
      conflict ||
      isResolving
    ) {
      return
    }

    if (
      serverVersion === null ||
      serverSnapshot === null ||
      ['loading', 'saving', 'error', 'conflict'].includes(syncStatus)
    ) {
      return
    }

    if (!hasPendingChanges) {
      return
    }

    const attemptedHistory = history

    const nextMutation = getNextMutation(mutationQueue)

    const stateToSync = nextMutation ? nextMutation.state : attemptedHistory.present

    const rollbackHistory = confirmedHistoryRef.current || createHistoryState(serverSnapshot)

    let cancelled = false
    let started = false

    async function synchronizeChanges() {
      if (cancelled || isSavingRef.current || isPollingRef.current || !navigator.onLine) {
        return
      }

      started = true
      isSavingRef.current = true

      setSyncStatus('saving')
      setSyncError('')

      try {
        const response = await updateTrip(stateToSync, serverVersion)

        if (!isValidResponse(response)) {
          throw new Error('Invalid server response.')
        }

        setServerVersion(response.version)
        setServerSnapshot(response.state)

        if (isSameState(attemptedHistory.present, response.state)) {
          confirmedHistoryRef.current = {
            ...attemptedHistory,
            present: response.state,
          }
        } else {
          confirmedHistoryRef.current = createHistoryState(response.state)
        }

        if (nextMutation) {
          setMutationQueue((previousQueue) => removeMutation(previousQueue, nextMutation.id))
        }

        setSyncStatus('synced')
      } catch (error) {
        if (!navigator.onLine) {
          const pendingState = latestHistoryRef.current.present

          const pendingMutation = enqueueMutation([], pendingState)[0]

          setMutationQueue((previousQueue) => {
            const lastMutation = previousQueue[previousQueue.length - 1]

            if (lastMutation && isSameState(lastMutation.state, pendingState)) {
              return previousQueue
            }

            return [...previousQueue, pendingMutation]
          })

          setSyncStatus('idle')
          setSyncError('')

          return
        }

        const conflictData = getConflictData(error)

        if (conflictData) {
          setConflict(conflictData)
          setSyncStatus('conflict')

          setSyncError('The server contains a newer version of this trip.')

          return
        }

        if (nextMutation) {
          setSyncStatus('error')

          setSyncError('Failed to synchronize pending changes. They are still saved locally.')

          return
        }

        if (Number.isInteger(error.status) && latestHistoryRef.current === attemptedHistory) {
          dispatch({
            type: 'ROLLBACK_HISTORY',
            payload: {
              history: rollbackHistory,
            },
          })

          setSyncError('Failed to save changes. Previous data restored.')
        } else {
          setSyncError('Synchronization failed. Local changes were preserved. Please retry.')
        }

        setSyncStatus('error')
      } finally {
        isSavingRef.current = false
      }
    }

    const timerId = window.setTimeout(synchronizeChanges, 0)

    return () => {
      if (!started) {
        cancelled = true
        window.clearTimeout(timerId)
      }
    }
  }, [
    history,
    mutationQueue,
    isInitialized,
    isOnline,
    serverVersion,
    serverSnapshot,
    syncStatus,
    hasPendingChanges,
    conflict,
    isResolving,
    isPolling,
    dispatch,
    setMutationQueue,
  ])

  // Check for external server changes.
  const checkForServerChanges = useCallback(async () => {
    if (
      !isInitialized ||
      !isOnline ||
      !navigator.onLine ||
      isSavingRef.current ||
      isPollingRef.current ||
      isResolving ||
      conflict ||
      hasPendingChanges ||
      serverVersion === null ||
      serverSnapshot === null ||
      ['loading', 'saving', 'error', 'conflict'].includes(syncStatus)
    ) {
      return
    }

    const historyBeforeRequest = latestHistoryRef.current

    isPollingRef.current = true
    setIsPolling(true)

    try {
      const response = await fetchTrip()

      if (!isValidResponse(response)) {
        throw new Error('Invalid background synchronization response.')
      }

      if (!navigator.onLine || isSavingRef.current || response.version <= serverVersion) {
        return
      }

      const currentHistory = latestHistoryRef.current

      if (
        currentHistory !== historyBeforeRequest ||
        !isSameState(currentHistory.present, serverSnapshot)
      ) {
        if (!isSameState(currentHistory.present, serverSnapshot)) {
          setConflict({
            serverState: response.state,
            serverVersion: response.version,
          })

          setSyncStatus('conflict')

          setSyncError('The server contains a newer version of this trip.')
        }

        return
      }

      if (!isSameState(currentHistory.present, response.state)) {
        confirmedHistoryRef.current = createHistoryState(response.state)

        dispatch({
          type: 'REPLACE_STATE',
          payload: {
            state: response.state,
          },
        })
      } else {
        confirmedHistoryRef.current = currentHistory
      }

      setServerVersion(response.version)
      setServerSnapshot(response.state)
      setSyncError('')
      setSyncStatus('synced')
    } catch (error) {
      console.warn('Background sync failed:', error)
    } finally {
      isPollingRef.current = false
      setIsPolling(false)
    }
  }, [
    isInitialized,
    isOnline,
    isResolving,
    conflict,
    hasPendingChanges,
    serverVersion,
    serverSnapshot,
    syncStatus,
    dispatch,
  ])

  // Run background polling every 10 seconds.
  useBackgroundSync({
    enabled:
      isInitialized &&
      isOnline &&
      serverVersion !== null &&
      !conflict &&
      !isResolving &&
      !hasPendingChanges &&
      ['idle', 'synced'].includes(syncStatus),
    interval: 10000,
    onSync: checkForServerChanges,
  })

  // Resolve conflict by keeping local changes.
  const keepLocalChanges = useCallback(async () => {
    if (!isInitialized || !conflict || !isOnline || isSavingRef.current || isPollingRef.current) {
      return
    }

    const attemptedHistory = latestHistoryRef.current

    const queuedIds = new Set(mutationQueue.map((mutation) => mutation.id))

    isSavingRef.current = true

    setIsResolving(true)
    setSyncStatus('saving')
    setSyncError('')

    try {
      const response = await updateTrip(attemptedHistory.present, conflict.serverVersion)

      if (!isValidResponse(response)) {
        throw new Error('Invalid server response.')
      }

      setServerVersion(response.version)
      setServerSnapshot(response.state)

      confirmedHistoryRef.current = {
        ...attemptedHistory,
        present: response.state,
      }

      setMutationQueue((previousQueue) =>
        previousQueue.filter((mutation) => !queuedIds.has(mutation.id))
      )

      setConflict(null)
      setSyncStatus('synced')
    } catch (error) {
      const conflictData = getConflictData(error)

      if (conflictData) {
        setConflict(conflictData)

        setSyncError('The server changed again. Please review the latest version.')
      } else {
        setSyncError('Unable to resolve the conflict. Your local changes are preserved.')
      }

      setSyncStatus('conflict')
    } finally {
      isSavingRef.current = false
      setIsResolving(false)
    }
  }, [isInitialized, conflict, isOnline, mutationQueue, setMutationQueue])

  // Resolve conflict by accepting server data.
  const useServerVersion = useCallback(() => {
    if (!isInitialized || !conflict || !isOnline || isSavingRef.current || isPollingRef.current) {
      return
    }

    const selectedState = conflict.serverState

    confirmedHistoryRef.current = createHistoryState(selectedState)

    dispatch({
      type: 'REPLACE_STATE',
      payload: {
        state: selectedState,
      },
    })

    setServerVersion(conflict.serverVersion)
    setServerSnapshot(selectedState)

    setMutationQueue(() => [])

    setConflict(null)
    setSyncError('')
    setSyncStatus('synced')
  }, [isInitialized, conflict, isOnline, dispatch, setMutationQueue])

  const retrySync = useCallback(() => {
    setSyncError('')

    setSyncStatus(isInitialized ? 'idle' : 'loading')

    setRetryCount((previous) => previous + 1)
  }, [isInitialized])

  const pendingCount =
    mutationQueue.length > 0 ? mutationQueue.length : hasPendingChanges || conflict ? 1 : 0

  const currentSyncStatus = !isOnline
    ? 'offline'
    : isResolving
      ? 'saving'
      : !isInitialized
        ? syncStatus === 'error'
          ? 'error'
          : 'loading'
        : conflict
          ? 'conflict'
          : syncStatus === 'error' || syncStatus === 'loading'
            ? syncStatus
            : syncStatus === 'saving' || hasPendingChanges
              ? 'saving'
              : serverVersion !== null
                ? 'synced'
                : 'idle'

  const value = useMemo(
    () => ({
      state,
      dispatch,
      canUndo,
      canRedo,
      isOnline,
      serverVersion,
      mutationQueue,
      syncStatus: currentSyncStatus,
      syncError,
      pendingCount,
      conflict,
      isResolving,
      isPolling,
      keepLocalChanges,
      useServerVersion,
      retrySync,
    }),
    [
      state,
      dispatch,
      canUndo,
      canRedo,
      isOnline,
      serverVersion,
      mutationQueue,
      currentSyncStatus,
      syncError,
      pendingCount,
      conflict,
      isResolving,
      isPolling,
      keepLocalChanges,
      useServerVersion,
      retrySync,
    ]
  )

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>
}
