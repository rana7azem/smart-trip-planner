import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import Header from '../../components/Header'
import { useTrip } from '../../context/TripContext'
import SyncStatus from '../../components/SyncStatus'

vi.mock('../../context/TripContext', () => ({
  useTrip: vi.fn(),
}))

vi.mock('../../components/ThemeToggle', () => ({
  default: () => <button type="button">Theme Toggle</button>,
}))

vi.mock('../../components/CurrencySelector', () => ({
  default: () => (
    <select aria-label="Display Currency">
      <option value="EGP">EGP</option>
      <option value="USD">USD</option>
      <option value="EUR">EUR</option>
    </select>
  ),
}))

vi.mock('../../components/ConnectionStatus', () => ({
  default: () => <span data-testid="connection-status">Connection Status</span>,
}))

vi.mock('../../components/SyncStatus', () => ({
  default: vi.fn(({ status, error, pendingCount, onRetry }) => (
    <div data-testid="sync-status">
      <span>{status}</span>
      <span>Pending: {pendingCount}</span>

      {error && <p>{error}</p>}

      <button type="button" onClick={onRetry}>
        Retry Sync
      </button>
    </div>
  )),
}))

function renderHeader(overrides = {}) {
  const user = userEvent.setup()
  const retrySync = vi.fn()

  const contextValue = {
    syncStatus: 'synced',
    syncError: null,
    pendingCount: 0,
    retrySync,
    ...overrides,
  }

  vi.mocked(useTrip).mockReturnValue(contextValue)

  const result = render(<Header />)

  return {
    ...result,
    user,
    retrySync,
    contextValue,
    header: screen.getByRole('banner'),
  }
}

function getSyncProps() {
  return vi.mocked(SyncStatus).mock.calls.at(-1)[0]
}

describe('Header component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Rendering and branding', () => {
    it('renders a semantic header element', () => {
      const { header } = renderHeader()

      expect(header.tagName).toBe('HEADER')
    })

    it('provides a banner landmark', () => {
      renderHeader()

      expect(screen.getByRole('banner')).toBeInTheDocument()
    })

    it('renders the Tripwise brand name', () => {
      renderHeader()

      expect(screen.getByText('Tripwise')).toBeInTheDocument()
    })

    it('renders the application tagline', () => {
      renderHeader()

      expect(screen.getByText('Your journey, your plan.')).toBeInTheDocument()
    })

    it('renders the airplane brand icon', () => {
      renderHeader()

      expect(screen.getByText('✈')).toBeInTheDocument()
    })

    it('hides the decorative airplane icon from assistive technology', () => {
      renderHeader()

      expect(screen.getByText('✈')).toHaveAttribute('aria-hidden', 'true')
    })

    it('renders the brand content inside the header', () => {
      const { header } = renderHeader()

      expect(within(header).getByText('Tripwise')).toBeInTheDocument()

      expect(within(header).getByText('Your journey, your plan.')).toBeInTheDocument()
    })

    it('renders exactly one banner landmark', () => {
      renderHeader()

      expect(screen.getAllByRole('banner')).toHaveLength(1)
    })
  })

  describe('Child component integration', () => {
    it('renders the theme toggle component', () => {
      renderHeader()

      expect(
        screen.getByRole('button', {
          name: 'Theme Toggle',
        })
      ).toBeInTheDocument()
    })

    it('renders the currency selector component', () => {
      renderHeader()

      expect(
        screen.getByRole('combobox', {
          name: 'Display Currency',
        })
      ).toBeInTheDocument()
    })

    it('renders the connection status component', () => {
      renderHeader()

      expect(screen.getByTestId('connection-status')).toBeInTheDocument()
    })

    it('renders the synchronization status component', () => {
      renderHeader()

      expect(screen.getByTestId('sync-status')).toBeInTheDocument()
    })

    it('renders all four child components inside the header', () => {
      const { header } = renderHeader()

      expect(
        within(header).getByRole('button', {
          name: 'Theme Toggle',
        })
      ).toBeInTheDocument()

      expect(
        within(header).getByRole('combobox', {
          name: 'Display Currency',
        })
      ).toBeInTheDocument()

      expect(within(header).getByTestId('connection-status')).toBeInTheDocument()

      expect(within(header).getByTestId('sync-status')).toBeInTheDocument()
    })
  })

  describe('Synchronization properties', () => {
    it('passes synchronization status to SyncStatus', () => {
      renderHeader({
        syncStatus: 'synced',
      })

      expect(getSyncProps().status).toBe('synced')
    })

    it.each(['synced', 'syncing', 'pending', 'offline', 'error', 'conflict'])(
      'forwards the synchronization status "%s"',
      (syncStatus) => {
        renderHeader({ syncStatus })

        expect(getSyncProps().status).toBe(syncStatus)
      }
    )

    it('passes a null synchronization error', () => {
      renderHeader({
        syncError: null,
      })

      expect(getSyncProps().error).toBeNull()
    })

    it('passes synchronization error messages', () => {
      renderHeader({
        syncStatus: 'error',
        syncError: 'Unable to synchronize trip data.',
      })

      expect(getSyncProps().error).toBe('Unable to synchronize trip data.')
    })

    it.each([0, 1, 5, 50])('passes a pending mutation count of %i', (pendingCount) => {
      renderHeader({ pendingCount })

      expect(getSyncProps().pendingCount).toBe(pendingCount)
    })

    it('passes the retry function to SyncStatus', () => {
      const { retrySync } = renderHeader()

      expect(getSyncProps().onRetry).toBe(retrySync)
    })

    it('passes all synchronization properties together', () => {
      const { retrySync } = renderHeader({
        syncStatus: 'error',
        syncError: 'Network request failed.',
        pendingCount: 3,
      })

      expect(getSyncProps()).toEqual({
        status: 'error',
        error: 'Network request failed.',
        pendingCount: 3,
        onRetry: retrySync,
      })
    })

    it('does not request synchronization during mounting', () => {
      const { retrySync } = renderHeader()

      expect(retrySync).not.toHaveBeenCalled()
    })
  })

  describe('Retry synchronization', () => {
    it('connects the child retry action to the trip context', async () => {
      const { user, retrySync } = renderHeader({
        syncStatus: 'error',
      })

      await user.click(
        screen.getByRole('button', {
          name: 'Retry Sync',
        })
      )

      expect(retrySync).toHaveBeenCalledTimes(1)
    })

    it('calls the retry function once per click', async () => {
      const { user, retrySync } = renderHeader({
        syncStatus: 'error',
      })

      const button = screen.getByRole('button', {
        name: 'Retry Sync',
      })

      await user.click(button)
      await user.click(button)

      expect(retrySync).toHaveBeenCalledTimes(2)
    })

    it('uses the latest retry function after context changes', async () => {
      const { rerender, user, retrySync, contextValue } = renderHeader()

      const newRetrySync = vi.fn()

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        retrySync: newRetrySync,
      })

      rerender(<Header />)

      await user.click(
        screen.getByRole('button', {
          name: 'Retry Sync',
        })
      )

      expect(newRetrySync).toHaveBeenCalledTimes(1)
      expect(retrySync).not.toHaveBeenCalled()
    })
  })

  describe('Synchronization context updates', () => {
    it('forwards updated synchronization status', () => {
      const { rerender, contextValue } = renderHeader()

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        syncStatus: 'syncing',
      })

      rerender(<Header />)

      expect(getSyncProps().status).toBe('syncing')
    })

    it('forwards updated pending mutation counts', () => {
      const { rerender, contextValue } = renderHeader({
        pendingCount: 0,
      })

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        pendingCount: 5,
      })

      rerender(<Header />)

      expect(getSyncProps().pendingCount).toBe(5)
    })

    it('forwards new synchronization errors', () => {
      const { rerender, contextValue } = renderHeader()

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        syncStatus: 'error',
        syncError: 'Connection failed.',
      })

      rerender(<Header />)

      expect(getSyncProps().error).toBe('Connection failed.')
    })

    it('clears the previous error after successful synchronization', () => {
      const { rerender, contextValue } = renderHeader({
        syncStatus: 'error',
        syncError: 'Previous error',
        pendingCount: 2,
      })

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        syncStatus: 'synced',
        syncError: null,
        pendingCount: 0,
      })

      rerender(<Header />)

      expect(getSyncProps().status).toBe('synced')
      expect(getSyncProps().error).toBeNull()
      expect(getSyncProps().pendingCount).toBe(0)
    })

    it('preserves the brand when synchronization state changes', () => {
      const { rerender, contextValue } = renderHeader()

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        syncStatus: 'offline',
        pendingCount: 3,
      })

      rerender(<Header />)

      expect(screen.getByText('Tripwise')).toBeInTheDocument()

      expect(screen.getByText('Your journey, your plan.')).toBeInTheDocument()
    })

    it('preserves the child controls during context updates', () => {
      const { rerender, contextValue } = renderHeader()

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        syncStatus: 'syncing',
      })

      rerender(<Header />)

      expect(
        screen.getByRole('button', {
          name: 'Theme Toggle',
        })
      ).toBeInTheDocument()

      expect(
        screen.getByRole('combobox', {
          name: 'Display Currency',
        })
      ).toBeInTheDocument()

      expect(screen.getByTestId('connection-status')).toBeInTheDocument()
    })

    it('does not automatically invoke retry during context updates', () => {
      const { rerender, contextValue, retrySync } = renderHeader()

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        syncStatus: 'error',
        syncError: 'Network error',
      })

      rerender(<Header />)

      expect(retrySync).not.toHaveBeenCalled()
    })
  })
})
