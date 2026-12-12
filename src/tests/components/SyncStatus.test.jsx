import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import SyncStatus from '../../components/SyncStatus'

const STATUS_CASES = [
  ['idle', 'Ready', '●', 'bg-slate-100'],
  ['loading', 'Loading trip...', '↻', 'bg-blue-100'],
  ['saving', 'Saving changes...', '↻', 'bg-blue-100'],
  ['synced', 'All changes synced', '✓', 'bg-green-100'],
  ['offline', 'Offline — Saved locally', '●', 'bg-amber-100'],
  ['error', 'Synchronization failed', '!', 'bg-red-100'],
  ['conflict', 'Version conflict detected', '⚠', 'bg-orange-100'],
]

function renderStatus(props = {}) {
  const user = userEvent.setup()
  const onRetry = vi.fn()

  const componentProps = {
    onRetry,
    ...props,
  }

  const result = render(<SyncStatus {...componentProps} />)

  return {
    ...result,
    user,
    onRetry,
    props: componentProps,
    statusRegion: screen.getByRole('status'),
  }
}

describe('SyncStatus component', () => {
  describe('Synchronization states', () => {
    it('defaults to the idle state', () => {
      renderStatus()

      expect(screen.getByText('Ready')).toBeInTheDocument()
    })

    it.each(STATUS_CASES)('renders the correct label for %s', (status, label) => {
      renderStatus({ status })

      expect(screen.getByText(label)).toBeInTheDocument()
    })

    it.each(STATUS_CASES)('renders the correct icon for %s', (status, _label, icon) => {
      const { statusRegion } = renderStatus({ status })

      expect(statusRegion.querySelector('[aria-hidden="true"]')).toHaveTextContent(icon)
    })

    it.each(STATUS_CASES)(
      'applies the correct status style for %s',
      (status, label, _icon, className) => {
        renderStatus({ status })

        expect(screen.getByText(label)).toHaveClass(className)
      }
    )

    it.each(['unknown', '', null, 'invalid'])(
      'falls back to Ready for an unknown status: %s',
      (status) => {
        renderStatus({ status })

        expect(screen.getByText('Ready')).toBeInTheDocument()
      }
    )
  })

  describe('Busy synchronization states', () => {
    it.each(['loading', 'saving'])('animates the icon during %s', (status) => {
      const { statusRegion } = renderStatus({ status })

      expect(statusRegion.querySelector('[aria-hidden="true"]')).toHaveClass('animate-spin')
    })

    it.each(['idle', 'synced', 'offline', 'error', 'conflict'])(
      'does not animate the icon during %s',
      (status) => {
        const { statusRegion } = renderStatus({ status })

        expect(statusRegion.querySelector('[aria-hidden="true"]')).not.toHaveClass('animate-spin')
      }
    )
  })

  describe('Pending mutation counts', () => {
    it('does not display a pending badge by default', () => {
      renderStatus()

      expect(screen.queryByText(/changes? pending/i)).not.toBeInTheDocument()
    })

    it('does not display a pending badge for zero mutations', () => {
      renderStatus({
        pendingCount: 0,
      })

      expect(screen.queryByText(/changes? pending/i)).not.toBeInTheDocument()
    })

    it('uses singular grammar for one pending change', () => {
      renderStatus({
        pendingCount: 1,
      })

      expect(screen.getByText('1 change pending')).toBeInTheDocument()
    })

    it.each([2, 5, 10, 50, 100])('displays %i pending changes', (pendingCount) => {
      renderStatus({ pendingCount })

      expect(screen.getByText(`${pendingCount} changes pending`)).toBeInTheDocument()
    })

    it('does not display a badge for a negative count', () => {
      renderStatus({
        pendingCount: -1,
      })

      expect(screen.queryByText(/changes? pending/i)).not.toBeInTheDocument()
    })

    it('renders pending changes during offline mode', () => {
      renderStatus({
        status: 'offline',
        pendingCount: 3,
      })

      expect(screen.getByText('Offline — Saved locally')).toBeInTheDocument()

      expect(screen.getByText('3 changes pending')).toBeInTheDocument()
    })
  })

  describe('Synchronization errors', () => {
    it('displays an error message when provided', () => {
      renderStatus({
        status: 'error',
        error: 'Network request failed.',
      })

      expect(screen.getByRole('alert')).toHaveTextContent('Network request failed.')
    })

    it.each(['', null, undefined])('does not render an error alert for %s', (error) => {
      renderStatus({ error })

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('displays the status and error message together', () => {
      renderStatus({
        status: 'error',
        error: 'Unable to save your trip.',
      })

      expect(screen.getByText('Synchronization failed')).toBeInTheDocument()

      expect(screen.getByRole('alert')).toHaveTextContent('Unable to save your trip.')
    })

    it('supports long error messages', () => {
      const error =
        'Synchronization failed because the network connection was interrupted. Please try again.'

      renderStatus({
        status: 'error',
        error,
      })

      expect(screen.getByRole('alert')).toHaveTextContent(error)
    })
  })

  describe('Retry synchronization', () => {
    it('renders Retry when an error and retry callback exist', () => {
      renderStatus({
        status: 'error',
      })

      expect(
        screen.getByRole('button', {
          name: 'Retry',
        })
      ).toBeEnabled()
    })

    it('does not render Retry without a callback', () => {
      renderStatus({
        status: 'error',
        onRetry: undefined,
      })

      expect(
        screen.queryByRole('button', {
          name: 'Retry',
        })
      ).not.toBeInTheDocument()
    })

    it.each(['idle', 'loading', 'saving', 'synced', 'offline', 'conflict'])(
      'does not render Retry during %s',
      (status) => {
        renderStatus({ status })

        expect(
          screen.queryByRole('button', {
            name: 'Retry',
          })
        ).not.toBeInTheDocument()
      }
    )

    it('calls onRetry when Retry is clicked', async () => {
      const { user, onRetry } = renderStatus({
        status: 'error',
      })

      await user.click(
        screen.getByRole('button', {
          name: 'Retry',
        })
      )

      expect(onRetry).toHaveBeenCalledTimes(1)
    })

    it('does not automatically call onRetry', () => {
      const { onRetry } = renderStatus({
        status: 'error',
      })

      expect(onRetry).not.toHaveBeenCalled()
    })

    it('calls onRetry once per click', async () => {
      const { user, onRetry } = renderStatus({
        status: 'error',
      })

      const retryButton = screen.getByRole('button', {
        name: 'Retry',
      })

      await user.click(retryButton)
      await user.click(retryButton)

      expect(onRetry).toHaveBeenCalledTimes(2)
    })

    it.each(['{Enter}', ' '])('supports Retry using keyboard input %s', async (key) => {
      const { user, onRetry } = renderStatus({
        status: 'error',
      })

      screen
        .getByRole('button', {
          name: 'Retry',
        })
        .focus()

      await user.keyboard(key)

      expect(onRetry).toHaveBeenCalledTimes(1)
    })

    it('uses a non-submit Retry button', () => {
      renderStatus({
        status: 'error',
      })

      expect(
        screen.getByRole('button', {
          name: 'Retry',
        })
      ).toHaveAttribute('type', 'button')
    })
  })

  describe('Accessibility', () => {
    it('provides a synchronization status live region', () => {
      const { statusRegion } = renderStatus()

      expect(statusRegion).toHaveAttribute('role', 'status')
      expect(statusRegion).toHaveAttribute('aria-live', 'polite')
      expect(statusRegion).toHaveAttribute('aria-atomic', 'true')
    })

    it.each(STATUS_CASES)('hides the decorative icon for %s', (status) => {
      const { statusRegion } = renderStatus({ status })

      expect(statusRegion.querySelector('[aria-hidden="true"]')).toBeInTheDocument()
    })

    it('includes pending changes within the live region', () => {
      const { statusRegion } = renderStatus({
        pendingCount: 3,
      })

      expect(statusRegion).toHaveTextContent('3 changes pending')
    })

    it('announces error messages through an alert role', () => {
      renderStatus({
        status: 'error',
        error: 'Connection lost.',
      })

      expect(screen.getByRole('alert')).toHaveTextContent('Connection lost.')
    })

    it('allows keyboard focus on the Retry button', async () => {
      const { user } = renderStatus({
        status: 'error',
      })

      await user.tab()

      expect(
        screen.getByRole('button', {
          name: 'Retry',
        })
      ).toHaveFocus()
    })
  })

  describe('Synchronization status updates', () => {
    it('updates from loading to synced', () => {
      const { rerender } = renderStatus({
        status: 'loading',
      })

      rerender(<SyncStatus status="synced" />)

      expect(screen.getByText('All changes synced')).toBeInTheDocument()

      expect(screen.queryByText('Loading trip...')).not.toBeInTheDocument()
    })

    it('updates from saving to synced', () => {
      const { rerender } = renderStatus({
        status: 'saving',
      })

      rerender(<SyncStatus status="synced" />)

      expect(screen.getByText('All changes synced')).toBeInTheDocument()
    })

    it('updates pending mutation counts', () => {
      const { rerender } = renderStatus({
        pendingCount: 5,
      })

      rerender(<SyncStatus pendingCount={1} />)

      expect(screen.getByText('1 change pending')).toBeInTheDocument()

      expect(screen.queryByText('5 changes pending')).not.toBeInTheDocument()
    })

    it('removes the pending badge when the queue becomes empty', () => {
      const { rerender } = renderStatus({
        pendingCount: 3,
      })

      rerender(<SyncStatus status="synced" pendingCount={0} />)

      expect(screen.queryByText(/changes? pending/i)).not.toBeInTheDocument()
    })

    it('removes errors and Retry after successful synchronization', () => {
      const { rerender, onRetry } = renderStatus({
        status: 'error',
        error: 'Network error.',
        pendingCount: 2,
      })

      rerender(<SyncStatus status="synced" error="" pendingCount={0} onRetry={onRetry} />)

      expect(screen.getByText('All changes synced')).toBeInTheDocument()

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()

      expect(
        screen.queryByRole('button', {
          name: 'Retry',
        })
      ).not.toBeInTheDocument()
    })

    it('displays conflict status when a version conflict occurs', () => {
      const { rerender } = renderStatus({
        status: 'saving',
      })

      rerender(<SyncStatus status="conflict" pendingCount={1} />)

      expect(screen.getByText('Version conflict detected')).toBeInTheDocument()
    })

    it('supports an offline-to-saving-to-synced sequence', () => {
      const { rerender } = renderStatus({
        status: 'offline',
        pendingCount: 3,
      })

      expect(screen.getByText('Offline — Saved locally')).toBeInTheDocument()

      rerender(<SyncStatus status="saving" pendingCount={3} />)

      expect(screen.getByText('Saving changes...')).toBeInTheDocument()

      rerender(<SyncStatus status="synced" pendingCount={0} />)

      expect(screen.getByText('All changes synced')).toBeInTheDocument()

      expect(screen.queryByText(/changes? pending/i)).not.toBeInTheDocument()
    })

    it('preserves the same live region during updates', () => {
      const { rerender, statusRegion } = renderStatus({
        status: 'loading',
      })

      rerender(<SyncStatus status="synced" />)

      expect(screen.getByRole('status')).toBe(statusRegion)
    })

    it('uses the latest retry callback after rerendering', async () => {
      const { rerender, user, onRetry } = renderStatus({
        status: 'error',
      })

      const newOnRetry = vi.fn()

      rerender(<SyncStatus status="error" onRetry={newOnRetry} />)

      await user.click(
        screen.getByRole('button', {
          name: 'Retry',
        })
      )

      expect(newOnRetry).toHaveBeenCalledTimes(1)
      expect(onRetry).not.toHaveBeenCalled()
    })
  })
})
