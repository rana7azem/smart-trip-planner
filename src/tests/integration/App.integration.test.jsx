import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from '../../App'
import TripProvider from '../../context/TripProvider'
import SettingsProvider from '../../context/SettingsProvider'

import { resetServerState, setNetworkDelay } from '../../mocks/mockDatabase'

import { fetchTrip } from '../../services/tripApi'

function renderApplication() {
  return render(
    <SettingsProvider>
      <TripProvider>
        <App />
      </TripProvider>
    </SettingsProvider>
  )
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()

  resetServerState()
  setNetworkDelay(0)

  window.history.replaceState({}, '', '/')

  Object.defineProperty(navigator, 'onLine', {
    configurable: true,
    value: true,
  })
})

describe('Application Integration Tests', () => {
  it('loads trip data from the mock server', async () => {
    renderApplication()

    expect(
      await screen.findByRole('heading', {
        name: 'My Cairo Trip',
      })
    ).toBeInTheDocument()

    expect(await screen.findByText('Airport Transfer')).toBeInTheDocument()

    expect(await screen.findByText('Visit the Pyramids')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('All changes synced')).toBeInTheDocument()
    })
  })

  it('adds an activity and synchronizes it with the server', async () => {
    const user = userEvent.setup()

    renderApplication()

    await screen.findByRole('heading', {
      name: 'My Cairo Trip',
    })

    await waitFor(() => {
      expect(screen.getByText('All changes synced')).toBeInTheDocument()
    })

    await user.click(
      screen.getByRole('button', {
        name: 'Add activity to Day 1 - Arrival',
      })
    )

    await user.type(await screen.findByLabelText(/Activity Title/), 'Integration Test Activity')

    await user.type(
      screen.getByLabelText(/Notes \/ Description/),
      'Created during application integration testing.'
    )

    await user.type(screen.getByLabelText(/Duration \(minutes\)/), '45')

    await user.type(screen.getByLabelText(/Estimated Cost \(EGP\)/), '275')

    await user.click(
      screen.getByRole('checkbox', {
        name: 'Food',
      })
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Save Activity',
      })
    )

    expect(await screen.findByText('Integration Test Activity')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('All changes synced')).toBeInTheDocument()
    })

    await waitFor(async () => {
      const response = await fetchTrip()

      const arrivalDay = response.state.trip.days.find((day) => day.id === 'day-1')

      expect(
        arrivalDay.activities.some((activity) => activity.title === 'Integration Test Activity')
      ).toBe(true)
    })
  })

  it('synchronizes search filters with the browser URL', async () => {
    const user = userEvent.setup()

    renderApplication()

    await screen.findByText('Visit the Pyramids')

    const searchInput = screen.getByRole('searchbox', {
      name: 'Search Activities',
    })

    await user.type(searchInput, 'Pyramids')

    expect(screen.getByText('Visit the Pyramids')).toBeInTheDocument()

    expect(screen.queryByText('Airport Transfer')).not.toBeInTheDocument()

    await waitFor(() => {
      const params = new URLSearchParams(window.location.search)

      expect(params.get('q')).toBe('Pyramids')
    })
  })

  it('supports budget updates with undo and redo', async () => {
    const user = userEvent.setup()

    renderApplication()

    await screen.findByText('5,000 EGP')

    await user.click(
      screen.getByRole('button', {
        name: 'Edit Budget',
      })
    )

    const budgetInput = screen.getByRole('spinbutton', {
      name: 'Trip budget in EGP',
    })

    await user.clear(budgetInput)
    await user.type(budgetInput, '7500')

    await user.click(
      screen.getByRole('button', {
        name: 'Save',
        exact: true,
      })
    )

    expect(screen.getByText('7,500 EGP')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Undo last change',
      })
    )

    expect(screen.getByText('5,000 EGP')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Redo last change',
      })
    )

    expect(screen.getByText('7,500 EGP')).toBeInTheDocument()
  })
})
