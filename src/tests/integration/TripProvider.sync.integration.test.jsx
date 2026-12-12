
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import TripProvider from '../../context/TripProvider'
import { useTrip } from '../../context/TripContext'
import SettingsProvider from '../../context/SettingsProvider'

import {
  resetServerState,
  setNetworkDelay,
} from '../../mocks/mockDatabase'

import {
  fetchTrip,
  simulateConflict,
  simulateFailure,
} from '../../services/tripApi'

import { loadMutationQueue } from '../../utils/mutationQueue'

// Test component exposing TripProvider functionality.
function SyncTestHarness() {
  const {
    state,
    dispatch,
    syncStatus,
    syncError,
    mutationQueue,
    conflict,
    serverVersion,
    keepLocalChanges,
    useServerVersion,
    retrySync,
  } = useTrip()

  return (
    <div>
      <output data-testid="budget">
        {state.trip.budget}
      </output>

      <output data-testid="server-version">
        {serverVersion ?? 'null'}
      </output>

      <output data-testid="sync-status">
        {syncStatus}
      </output>

      <output data-testid="queue-count">
        {mutationQueue.length}
      </output>

      <output data-testid="conflict-status">
        {conflict ? 'Conflict detected' : 'No conflict'}
      </output>

      <output data-testid="sync-error">
        {syncError}
      </output>

      <button
        onClick={() =>
          dispatch({
            type: 'SET_BUDGET',
            payload: 7000,
          })
        }
      >
        Set local budget
      </button>

      {conflict && (
        <>
          <button onClick={keepLocalChanges}>
            Keep local changes
          </button>

          <button onClick={useServerVersion}>
            Use server version
          </button>
        </>
      )}

      {syncStatus === 'error' && (
        <button onClick={retrySync}>
          Retry sync
        </button>
      )}
    </div>
  )
}

function renderSyncApp() {
  return render(
    <SettingsProvider>
      <TripProvider>
        <SyncTestHarness />
      </TripProvider>
    </SettingsProvider>
  )
}

// Simulate browser connectivity changes.
function setOnlineStatus(online) {
  Object.defineProperty(navigator, 'onLine', {
    configurable: true,
    value: online,
  })

  act(() => {
    window.dispatchEvent(
      new Event(online ? 'online' : 'offline')
    )
  })
}

async function waitForInitialSync() {
  await waitFor(() => {
    expect(screen.getByTestId('sync-status'))
      .toHaveTextContent('synced')
  })
}

async function createOfflineConflict(user) {
  renderSyncApp()

  await waitForInitialSync()

  setOnlineStatus(false)

  await user.click(
    screen.getByRole('button', {
      name: 'Set local budget',
    })
  )

  await waitFor(() => {
    expect(screen.getByTestId('queue-count'))
      .toHaveTextContent('1')
  })

  // Simulate another client changing the server.
  await simulateConflict()

  setOnlineStatus(true)

  await waitFor(() => {
    expect(screen.getByTestId('conflict-status'))
      .toHaveTextContent('Conflict detected')
  })
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()

  resetServerState()
  setNetworkDelay(0)

  Object.defineProperty(navigator, 'onLine', {
    configurable: true,
    value: true,
  })
})

describe('TripProvider Synchronization Integration Tests', () => {

  it('persists local changes and mutation queue while offline', async () => {
    const user = userEvent.setup()

    const { unmount } = renderSyncApp()

    await waitForInitialSync()

    setOnlineStatus(false)

    await user.click(
      screen.getByRole('button', {
        name: 'Set local budget',
      })
    )

    await waitFor(() => {
      expect(screen.getByTestId('budget'))
        .toHaveTextContent('7000')

      expect(loadMutationQueue()).toHaveLength(1)
    })

    unmount()

    // Reload the application while still offline.
    renderSyncApp()

    expect(screen.getByTestId('budget'))
      .toHaveTextContent('7000')

    expect(screen.getByTestId('queue-count'))
      .toHaveTextContent('1')
  })

  it('synchronizes pending changes after reconnecting', async () => {
    const user = userEvent.setup()

    renderSyncApp()

    await waitForInitialSync()

    setOnlineStatus(false)

    await user.click(
      screen.getByRole('button', {
        name: 'Set local budget',
      })
    )

    await waitFor(() => {
      expect(screen.getByTestId('queue-count'))
        .toHaveTextContent('1')
    })

    setOnlineStatus(true)

    await waitFor(() => {
      expect(screen.getByTestId('sync-status'))
        .toHaveTextContent('synced')

      expect(screen.getByTestId('queue-count'))
        .toHaveTextContent('0')
    })

    const response = await fetchTrip()

    expect(response.state.trip.budget).toBe(7000)
  })

  it('detects server version conflicts', async () => {
    const user = userEvent.setup()

    await createOfflineConflict(user)

    expect(screen.getByTestId('sync-status'))
      .toHaveTextContent('conflict')

    expect(screen.getByRole('button', {
      name: 'Keep local changes',
    })).toBeInTheDocument()

    expect(screen.getByRole('button', {
      name: 'Use server version',
    })).toBeInTheDocument()
  })

  it('resolves conflicts by keeping local changes', async () => {
    const user = userEvent.setup()

    await createOfflineConflict(user)

    await user.click(
      screen.getByRole('button', {
        name: 'Keep local changes',
      })
    )

    await waitFor(() => {
      expect(screen.getByTestId('conflict-status'))
        .toHaveTextContent('No conflict')

      expect(screen.getByTestId('sync-status'))
        .toHaveTextContent('synced')

      expect(screen.getByTestId('queue-count'))
        .toHaveTextContent('0')
    })

    const response = await fetchTrip()

    expect(response.state.trip.budget).toBe(7000)
  })

  it('resolves conflicts by accepting server changes', async () => {
    const user = userEvent.setup()

    await createOfflineConflict(user)

    await user.click(
      screen.getByRole('button', {
        name: 'Use server version',
      })
    )

    await waitFor(() => {
      expect(screen.getByTestId('conflict-status'))
        .toHaveTextContent('No conflict')

      expect(screen.getByTestId('budget'))
        .toHaveTextContent('5500')

      expect(screen.getByTestId('queue-count'))
        .toHaveTextContent('0')
    })

    const response = await fetchTrip()

    expect(response.state.trip.budget).toBe(5500)
  })

  it('preserves pending changes after a failed sync and retries successfully', async () => {
    const user = userEvent.setup()

    renderSyncApp()

    await waitForInitialSync()

    setOnlineStatus(false)

    await user.click(
      screen.getByRole('button', {
        name: 'Set local budget',
      })
    )

    await waitFor(() => {
      expect(screen.getByTestId('queue-count'))
        .toHaveTextContent('1')
    })

    // Fail the first synchronization request.
    await simulateFailure()

    setOnlineStatus(true)

    await waitFor(() => {
      expect(screen.getByTestId('sync-status'))
        .toHaveTextContent('error')
    })

    expect(screen.getByTestId('budget'))
      .toHaveTextContent('7000')

    expect(screen.getByTestId('queue-count'))
      .toHaveTextContent('1')

    await user.click(
      screen.getByRole('button', {
        name: 'Retry sync',
      })
    )

    await waitFor(() => {
      expect(screen.getByTestId('sync-status'))
        .toHaveTextContent('synced')

      expect(screen.getByTestId('queue-count'))
        .toHaveTextContent('0')
    })

    const response = await fetchTrip()

    expect(response.state.trip.budget).toBe(7000)
  })

  it('detects external server changes through background polling', async () => {
    const intervalCallbacks = new Map()
    let nextIntervalId = 0

    // Capture every interval registered by the component.
    // Do not filter by delay.
    vi.spyOn(window, 'setInterval').mockImplementation((callback, delay) => {
      const id = ++nextIntervalId

      intervalCallbacks.set(id, {
        callback,
        delay: Number(delay),
      })

      return id
    })

    vi.spyOn(window, 'clearInterval').mockImplementation((id) => {
      intervalCallbacks.delete(id)
    })

    renderSyncApp()

    await waitForInitialSync()

    // Wait until background polling registers its interval.
    await waitFor(() => {
      expect(intervalCallbacks.size).toBeGreaterThan(0)
    })

    // Verify initial client version.
    expect(screen.getByTestId('server-version'))
      .toHaveTextContent('1')

    // Simulate an external server update.
    await simulateConflict()

    // Verify the server was actually updated.
    const externalResponse = await fetchTrip()

    expect(externalResponse.state.trip.budget).toBe(5500)
    expect(externalResponse.version).toBe(2)

    // Client should still contain the previous state.
    expect(screen.getByTestId('budget'))
      .toHaveTextContent('5000')

    expect(screen.getByTestId('server-version'))
      .toHaveTextContent('1')

    // Get the registered background polling callback.
    const pollEntry = [...intervalCallbacks.values()].at(-1)

    expect(pollEntry).toBeDefined()
    expect(pollEntry.callback).toBeTypeOf('function')

    // Trigger background synchronization manually.
    await act(async () => {
      await pollEntry.callback()
    })

    // Verify that the client receives the external changes.
    await waitFor(() => {
      expect(screen.getByTestId('budget'))
        .toHaveTextContent('5500')

      expect(screen.getByTestId('server-version'))
        .toHaveTextContent('2')

      expect(screen.getByTestId('sync-status'))
        .toHaveTextContent('synced')

      expect(screen.getByTestId('conflict-status'))
        .toHaveTextContent('No conflict')
    })
  })
})
