import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

import ConnectionStatus from '../../components/ConnectionStatus'
import useOnlineStatus from '../../hooks/useOnlineStatus'

vi.mock('../../hooks/useOnlineStatus', () => ({
  default: vi.fn(),
}))

function renderConnection(isOnline = true) {
  vi.mocked(useOnlineStatus).mockReturnValue(isOnline)

  const result = render(<ConnectionStatus />)

  return {
    ...result,
    status: screen.getByRole('status'),
  }
}

describe('ConnectionStatus component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Online state', () => {
    it('renders the Online status', () => {
      renderConnection(true)

      expect(screen.getByText('Online')).toBeInTheDocument()
    })

    it('does not render the Offline status', () => {
      renderConnection(true)

      expect(
        screen.queryByText('Offline', {
          exact: true,
        })
      ).not.toBeInTheDocument()
    })

    it('does not display the offline instructions', () => {
      renderConnection(true)

      expect(screen.queryByText(/You are offline/i)).not.toBeInTheDocument()
    })

    it('applies the online status color', () => {
      renderConnection(true)

      expect(screen.getByText('Online')).toHaveClass('bg-green-100')
    })

    it('renders a green connection indicator', () => {
      const { status } = renderConnection(true)

      expect(status.querySelector('[aria-hidden="true"]')).toHaveClass('bg-green-600')
    })
  })

  describe('Offline state', () => {
    it('renders the Offline status', () => {
      renderConnection(false)

      expect(screen.getByText('Offline')).toBeInTheDocument()
    })

    it('does not render the Online status', () => {
      renderConnection(false)

      expect(
        screen.queryByText('Online', {
          exact: true,
        })
      ).not.toBeInTheDocument()
    })

    it('explains that local planning remains available', () => {
      renderConnection(false)

      expect(
        screen.getByText('You are offline. You can continue planning your trip locally.')
      ).toBeInTheDocument()
    })

    it('applies the offline status color', () => {
      renderConnection(false)

      expect(screen.getByText('Offline')).toHaveClass('bg-amber-100')
    })

    it('renders an amber connection indicator', () => {
      const { status } = renderConnection(false)

      expect(status.querySelector('[aria-hidden="true"]')).toHaveClass('bg-amber-600')
    })
  })

  describe('Accessibility', () => {
    it.each([true, false])('provides a status live region when online=%s', (isOnline) => {
      const { status } = renderConnection(isOnline)

      expect(status).toHaveAttribute('role', 'status')
      expect(status).toHaveAttribute('aria-live', 'polite')
      expect(status).toHaveAttribute('aria-atomic', 'true')
    })

    it('hides the decorative status indicator', () => {
      const { status } = renderConnection()

      expect(status.querySelector('[aria-hidden="true"]')).toBeInTheDocument()
    })

    it('does not introduce unnecessary interactive controls', () => {
      renderConnection()

      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })
  })

  describe('Connection state updates', () => {
    it('updates from online to offline', () => {
      const { rerender } = renderConnection(true)

      vi.mocked(useOnlineStatus).mockReturnValue(false)

      rerender(<ConnectionStatus />)

      expect(screen.getByText('Offline')).toBeInTheDocument()

      expect(screen.queryByText('Online')).not.toBeInTheDocument()

      expect(screen.getByText(/You are offline/i)).toBeInTheDocument()
    })

    it('updates from offline to online', () => {
      const { rerender } = renderConnection(false)

      vi.mocked(useOnlineStatus).mockReturnValue(true)

      rerender(<ConnectionStatus />)

      expect(screen.getByText('Online')).toBeInTheDocument()

      expect(screen.queryByText(/You are offline/i)).not.toBeInTheDocument()
    })

    it('preserves the same status region during connection updates', () => {
      const { rerender, status } = renderConnection(true)

      vi.mocked(useOnlineStatus).mockReturnValue(false)

      rerender(<ConnectionStatus />)

      expect(screen.getByRole('status')).toBe(status)
    })

    it('supports repeated connection changes', () => {
      const { rerender } = renderConnection(true)

      for (let index = 0; index < 3; index += 1) {
        vi.mocked(useOnlineStatus).mockReturnValue(false)

        rerender(<ConnectionStatus />)

        expect(screen.getByText('Offline')).toBeInTheDocument()

        vi.mocked(useOnlineStatus).mockReturnValue(true)

        rerender(<ConnectionStatus />)

        expect(screen.getByText('Online')).toBeInTheDocument()
      }
    })
  })
})
