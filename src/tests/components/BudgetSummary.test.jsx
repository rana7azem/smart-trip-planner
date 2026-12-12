import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import BudgetSummary from '../../components/BudgetSummary'
import { useTrip } from '../../context/TripContext'
import { useSettings } from '../../context/SettingsContext'
import { initialState } from '../../context/initialState'

vi.mock('../../context/TripContext', () => ({
  useTrip: vi.fn(),
}))

vi.mock('../../context/SettingsContext', () => ({
  useSettings: vi.fn(),
}))

function renderBudget({ budget = 5000, days, currency = 'EGP' } = {}) {
  const user = userEvent.setup()
  const dispatch = vi.fn()

  const state = structuredClone(initialState)

  state.trip.budget = budget

  if (days !== undefined) {
    state.trip.days = days
  }

  vi.mocked(useTrip).mockReturnValue({
    state,
    dispatch,
  })

  vi.mocked(useSettings).mockReturnValue({
    currency,
  })

  const result = render(<BudgetSummary />)

  return {
    ...result,
    user,
    state,
    dispatch,
    editButton: screen.getByRole('button', {
      name: 'Edit Budget',
    }),
    progressBar: screen.getByRole('progressbar', {
      name: 'Budget usage',
    }),
  }
}

async function openEditor(result) {
  await result.user.click(result.editButton)

  return {
    input: screen.getByRole('spinbutton', {
      name: 'Trip budget in EGP',
    }),
    saveButton: screen.getByRole('button', {
      name: 'Save',
      exact: true,
    }),
    cancelButton: screen.getByRole('button', {
      name: 'Cancel',
    }),
  }
}

function expectSummaryAmount(label, amount) {
  const labelElement = screen.getByText(label, {
    exact: true,
  })

  expect(labelElement.nextElementSibling).toHaveTextContent(amount)
}

describe('BudgetSummary component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Rendering and initial calculations', () => {
    it('renders the budget summary region', () => {
      renderBudget()

      expect(
        screen.getByRole('region', {
          name: 'Trip budget summary',
        })
      ).toBeInTheDocument()
    })

    it('renders the total trip budget', () => {
      renderBudget()

      expectSummaryAmount('Total Trip Budget', '5,000 EGP')
    })

    it('renders the total estimated cost', () => {
      renderBudget()

      expectSummaryAmount('Estimated Cost', '3,400 EGP')
    })

    it('renders the remaining budget', () => {
      renderBudget()

      expectSummaryAmount('Remaining Budget', '1,600 EGP')
    })

    it('renders the total activity count', () => {
      renderBudget()

      expect(screen.getByText('Total Activities: 5')).toBeInTheDocument()
    })

    it('renders the total activity duration', () => {
      renderBudget()

      expect(screen.getByText('Total Duration: 7 hr')).toBeInTheDocument()
    })

    it('renders the budget usage percentage', () => {
      renderBudget()

      expect(screen.getByText('68%')).toBeInTheDocument()
    })

    it('renders the Edit Budget button', () => {
      const { editButton } = renderBudget()

      expect(editButton).toBeEnabled()
    })

    it('starts with the budget editor hidden', () => {
      renderBudget()

      expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
    })

    it('does not dispatch an action during rendering', () => {
      const { dispatch } = renderBudget()

      expect(dispatch).not.toHaveBeenCalled()
    })
  })

  describe('Budget calculations', () => {
    it.each([
      [5000, '1,600 EGP', '68%'],
      [10000, '6,600 EGP', '34%'],
      [4000, '600 EGP', '85%'],
      [3400, '0 EGP', '100%'],
      [2000, '-1,400 EGP', '170%'],
      [1000, '-2,400 EGP', '340%'],
    ])('calculates the remaining budget and usage for %s EGP', (budget, remaining, percentage) => {
      renderBudget({ budget })

      expectSummaryAmount('Remaining Budget', remaining)

      expect(screen.getByText(percentage)).toBeInTheDocument()
    })

    it('rounds the usage percentage to a whole number', () => {
      renderBudget({
        budget: 6000,
      })

      expect(screen.getByText('57%')).toBeInTheDocument()
    })

    it('supports decimal budget amounts', () => {
      renderBudget({
        budget: 5000.75,
      })

      expectSummaryAmount('Total Trip Budget', '5,000.75 EGP')
      expectSummaryAmount('Remaining Budget', '1,600.75 EGP')
    })

    it('supports very large budgets', () => {
      renderBudget({
        budget: 1000000,
      })

      expectSummaryAmount('Total Trip Budget', '1,000,000 EGP')
      expectSummaryAmount('Remaining Budget', '996,600 EGP')
    })
  })

  describe('Archived days and activity totals', () => {
    it('excludes archived days from activity totals', () => {
      const days = structuredClone(initialState.trip.days)

      days[1].archived = true

      renderBudget({ days })

      expectSummaryAmount('Estimated Cost', '1,550 EGP')
      expectSummaryAmount('Remaining Budget', '3,450 EGP')

      expect(screen.getByText('Total Activities: 3')).toBeInTheDocument()
    })

    it('excludes archived days from total duration', () => {
      const days = structuredClone(initialState.trip.days)

      days[1].archived = true

      renderBudget({ days })

      expect(screen.getByText('Total Duration: 5 hr 30 min')).toBeInTheDocument()
    })

    it('includes activities from Unscheduled Ideas', () => {
      renderBudget({
        days: [structuredClone(initialState.trip.days[0])],
      })

      expectSummaryAmount('Estimated Cost', '600 EGP')

      expect(screen.getByText('Total Activities: 1')).toBeInTheDocument()

      expect(screen.getByText('Total Duration: 1 hr 30 min')).toBeInTheDocument()
    })

    it('handles an empty trip', () => {
      renderBudget({
        days: [],
      })

      expectSummaryAmount('Estimated Cost', '0 EGP')
      expectSummaryAmount('Remaining Budget', '5,000 EGP')

      expect(screen.getByText('Total Activities: 0')).toBeInTheDocument()

      expect(screen.getByText('Total Duration: 0 min')).toBeInTheDocument()

      expect(screen.getByText('0%')).toBeInTheDocument()
    })

    it('handles days without activities', () => {
      const days = structuredClone(initialState.trip.days).map((day) => ({
        ...day,
        activities: [],
      }))

      renderBudget({ days })

      expectSummaryAmount('Estimated Cost', '0 EGP')

      expect(screen.getByText('Total Activities: 0')).toBeInTheDocument()
    })

    it('handles zero-cost activities', () => {
      const days = [
        {
          ...structuredClone(initialState.trip.days[0]),
          activities: [
            {
              ...initialState.trip.days[0].activities[0],
              cost: 0,
            },
          ],
        },
      ]

      renderBudget({ days })

      expectSummaryAmount('Estimated Cost', '0 EGP')

      expect(screen.getByText('Total Activities: 1')).toBeInTheDocument()
    })
  })

  describe('Over-budget warnings', () => {
    it('does not show a warning when the trip is under budget', () => {
      renderBudget()

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('does not show a warning when the budget is exactly used', () => {
      renderBudget({
        budget: 3400,
      })

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('shows a warning when the budget is exceeded', () => {
      renderBudget({
        budget: 2000,
      })

      expect(screen.getByRole('alert')).toHaveTextContent('Warning: Trip budget exceeded!')
    })

    it('applies the over-budget color to the remaining amount', () => {
      renderBudget({
        budget: 2000,
      })

      expect(screen.getByText('-1,400 EGP')).toHaveClass('text-red-700')
    })

    it('applies the normal color to a positive remaining balance', () => {
      renderBudget()

      expect(screen.getByText('1,600 EGP')).toHaveClass('text-teal-700')
    })

    it('applies the warning color to the progress indicator', () => {
      const { progressBar } = renderBudget({
        budget: 2000,
      })

      expect(progressBar.firstElementChild).toHaveClass('bg-red-600')
    })

    it('applies the normal color to the progress indicator', () => {
      const { progressBar } = renderBudget()

      expect(progressBar.firstElementChild).toHaveClass('bg-teal-600')
    })
  })

  describe('Progress bar and accessibility', () => {
    it('renders an accessible progress bar', () => {
      const { progressBar } = renderBudget()

      expect(progressBar).toHaveAccessibleName('Budget usage')
    })

    it('defines the progress bar minimum and maximum values', () => {
      const { progressBar } = renderBudget()

      expect(progressBar).toHaveAttribute('aria-valuemin', '0')
      expect(progressBar).toHaveAttribute('aria-valuemax', '100')
    })

    it('provides the current budget usage value', () => {
      const { progressBar } = renderBudget()

      expect(progressBar).toHaveAttribute('aria-valuenow', '68')
    })

    it('provides descriptive budget usage text', () => {
      const { progressBar } = renderBudget()

      expect(progressBar).toHaveAttribute('aria-valuetext', '68% of budget used')
    })

    it('sets the progress indicator width correctly', () => {
      const { progressBar } = renderBudget()

      expect(progressBar.firstElementChild).toHaveStyle({
        width: '68%',
      })
    })

    it('caps the progress bar at 100% when over budget', () => {
      const { progressBar } = renderBudget({
        budget: 2000,
      })

      expect(progressBar).toHaveAttribute('aria-valuenow', '100')

      expect(progressBar.firstElementChild).toHaveStyle({
        width: '100%',
      })

      expect(screen.getByText('170%')).toBeInTheDocument()
    })

    it('provides an accessible warning when over budget', () => {
      const { progressBar } = renderBudget({
        budget: 2000,
      })

      expect(progressBar).toHaveAttribute(
        'aria-valuetext',
        '170% of budget used. Trip budget exceeded.'
      )
    })

    it('supports reduced-motion styling', () => {
      const { progressBar } = renderBudget()

      expect(progressBar.firstElementChild).toHaveClass('motion-reduce:transition-none')
    })
  })

  describe('Zero budget edge cases', () => {
    it('shows No budget available when the budget is zero and cost is positive', () => {
      renderBudget({
        budget: 0,
      })

      expect(screen.getByText('No budget available')).toBeInTheDocument()
    })

    it('shows the negative remaining balance when budget is zero', () => {
      renderBudget({
        budget: 0,
      })

      expectSummaryAmount('Remaining Budget', '-3,400 EGP')
    })

    it('shows an over-budget warning when budget is zero', () => {
      renderBudget({
        budget: 0,
      })

      expect(screen.getByRole('alert')).toHaveTextContent('Warning: Trip budget exceeded!')
    })

    it('fills the progress bar when budget is zero and costs exist', () => {
      const { progressBar } = renderBudget({
        budget: 0,
      })

      expect(progressBar).toHaveAttribute('aria-valuenow', '100')

      expect(progressBar.firstElementChild).toHaveStyle({
        width: '100%',
      })
    })

    it('provides accessible text when budget is unavailable', () => {
      const { progressBar } = renderBudget({
        budget: 0,
      })

      expect(progressBar).toHaveAttribute(
        'aria-valuetext',
        'No budget available. Trip budget exceeded.'
      )
    })

    it('shows zero usage when both budget and cost are zero', () => {
      const { progressBar } = renderBudget({
        budget: 0,
        days: [],
      })

      expect(screen.getByText('0%')).toBeInTheDocument()
      expect(progressBar).toHaveAttribute('aria-valuenow', '0')

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('does not display Infinity or NaN for a zero budget', () => {
      renderBudget({
        budget: 0,
      })

      expect(screen.queryByText(/Infinity|NaN/)).not.toBeInTheDocument()
    })
  })

  describe('Currency handling', () => {
    it.each([
      ['EGP', '5,000 EGP', '3,400 EGP', '1,600 EGP'],
      ['USD', '100 USD', '68 USD', '32 USD'],
      ['EUR', '90.91 EUR', '61.82 EUR', '29.09 EUR'],
    ])('displays all budget amounts in %s', (currency, budget, cost, remaining) => {
      renderBudget({ currency })

      expectSummaryAmount('Total Trip Budget', budget)
      expectSummaryAmount('Estimated Cost', cost)
      expectSummaryAmount('Remaining Budget', remaining)
    })

    it('preserves the usage percentage when currency changes', () => {
      renderBudget({
        currency: 'USD',
      })

      expect(screen.getByText('68%')).toBeInTheDocument()
    })

    it('falls back to EGP for unsupported currencies', () => {
      renderBudget({
        currency: 'GBP',
      })

      expectSummaryAmount('Total Trip Budget', '5,000 EGP')
    })

    it('displays a converted negative remaining balance', () => {
      renderBudget({
        budget: 2000,
        currency: 'USD',
      })

      expectSummaryAmount('Remaining Budget', '-28 USD')
    })

    it('preserves the original state amounts in EGP', () => {
      const { state } = renderBudget({
        currency: 'USD',
      })

      expect(state.trip.budget).toBe(5000)
      expect(state.trip.days[0].activities[0].cost).toBe(600)
    })
  })

  describe('Opening the budget editor', () => {
    it('shows the editor when Edit Budget is clicked', async () => {
      const result = renderBudget()
      const { input } = await openEditor(result)

      expect(input).toBeInTheDocument()
    })

    it('loads the current budget into the editor', async () => {
      const result = renderBudget()
      const { input } = await openEditor(result)

      expect(input).toHaveValue(5000)
    })

    it('automatically focuses the budget input', async () => {
      const result = renderBudget()
      const { input } = await openEditor(result)

      expect(input).toHaveFocus()
    })

    it('sets aria-expanded to false when the editor is closed', () => {
      const { editButton } = renderBudget()

      expect(editButton).toHaveAttribute('aria-expanded', 'false')
    })

    it('sets aria-expanded to true when the editor opens', async () => {
      const result = renderBudget()

      await openEditor(result)

      expect(result.editButton).toHaveAttribute('aria-expanded', 'true')
    })

    it('associates Edit Budget with the editor form', async () => {
      const result = renderBudget()
      const { input } = await openEditor(result)

      expect(result.editButton).toHaveAttribute('aria-controls', 'budget-editor')

      expect(input.closest('form')).toHaveAttribute('id', 'budget-editor')
    })

    it('renders Save and Cancel buttons', async () => {
      const result = renderBudget()

      const { saveButton, cancelButton } = await openEditor(result)

      expect(saveButton).toBeEnabled()
      expect(cancelButton).toBeEnabled()
    })

    it('defines the budget input numeric constraints', async () => {
      const result = renderBudget()
      const { input } = await openEditor(result)

      expect(input).toHaveAttribute('type', 'number')
      expect(input).toHaveAttribute('min', '0')
      expect(input).toHaveAttribute('step', '0.01')
    })

    it('does not dispatch an action when opening the editor', async () => {
      const result = renderBudget()

      await openEditor(result)

      expect(result.dispatch).not.toHaveBeenCalled()
    })
  })

  describe('Saving the budget', () => {
    it.each([0, 1, 7000, 125.75, 100000])('saves a valid budget of %s EGP', async (budget) => {
      const result = renderBudget()

      const { input, saveButton } = await openEditor(result)

      fireEvent.change(input, {
        target: {
          value: String(budget),
        },
      })

      await result.user.click(saveButton)

      expect(result.dispatch).toHaveBeenCalledTimes(1)

      expect(result.dispatch).toHaveBeenCalledWith({
        type: 'SET_BUDGET',
        payload: budget,
      })
    })

    it('dispatches the budget as a number instead of a string', async () => {
      const result = renderBudget()
      const { input, saveButton } = await openEditor(result)

      fireEvent.change(input, {
        target: {
          value: '7500',
        },
      })

      await result.user.click(saveButton)

      const action = result.dispatch.mock.calls[0][0]

      expect(typeof action.payload).toBe('number')
    })

    it('closes the editor after saving a valid budget', async () => {
      const result = renderBudget()
      const { saveButton } = await openEditor(result)

      await result.user.click(saveButton)

      expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()

      expect(result.editButton).toHaveAttribute('aria-expanded', 'false')
    })

    it('clears aria-controls after closing the editor', async () => {
      const result = renderBudget()
      const { saveButton } = await openEditor(result)

      await result.user.click(saveButton)

      expect(result.editButton).not.toHaveAttribute('aria-controls')
    })

    it('supports saving the budget with Enter', async () => {
      const result = renderBudget()
      const { input } = await openEditor(result)

      await result.user.clear(input)
      await result.user.type(input, '8000')
      await result.user.keyboard('{Enter}')

      expect(result.dispatch).toHaveBeenCalledWith({
        type: 'SET_BUDGET',
        payload: 8000,
      })
    })

    it('does not dispatch while the user is editing', async () => {
      const result = renderBudget()
      const { input } = await openEditor(result)

      await result.user.clear(input)
      await result.user.type(input, '6000')

      expect(result.dispatch).not.toHaveBeenCalled()
    })

    it('does not directly mutate the existing trip state', async () => {
      const result = renderBudget()

      const original = structuredClone(result.state)

      const { input, saveButton } = await openEditor(result)

      fireEvent.change(input, {
        target: {
          value: '9000',
        },
      })

      await result.user.click(saveButton)

      expect(result.state).toEqual(original)
    })
  })

  describe('Budget validation', () => {
    it.each(['', '-1', '-500'])('rejects an invalid budget value of "%s"', async (value) => {
      const result = renderBudget()
      const { input } = await openEditor(result)

      fireEvent.change(input, {
        target: { value },
      })

      fireEvent.submit(input.closest('form'))

      expect(screen.getByText('Enter a valid non-negative budget.')).toBeInTheDocument()

      expect(result.dispatch).not.toHaveBeenCalled()
    })

    it('rejects an empty budget through the Save button', async () => {
      const result = renderBudget()

      const { input, saveButton } = await openEditor(result)

      await result.user.clear(input)
      await result.user.click(saveButton)

      expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid non-negative budget.')

      expect(result.dispatch).not.toHaveBeenCalled()
    })

    it('keeps the editor open after invalid submission', async () => {
      const result = renderBudget()
      const { input, saveButton } = await openEditor(result)

      await result.user.clear(input)
      await result.user.click(saveButton)

      expect(input).toBeInTheDocument()
      expect(result.editButton).toHaveAttribute('aria-expanded', 'true')
    })

    it('sets aria-invalid when the budget is invalid', async () => {
      const result = renderBudget()
      const { input, saveButton } = await openEditor(result)

      await result.user.clear(input)
      await result.user.click(saveButton)

      expect(input).toHaveAttribute('aria-invalid', 'true')
    })

    it('associates the input with its validation error', async () => {
      const result = renderBudget()
      const { input, saveButton } = await openEditor(result)

      await result.user.clear(input)
      await result.user.click(saveButton)

      expect(input).toHaveAccessibleDescription('Enter a valid non-negative budget.')
    })

    it('starts without validation errors', async () => {
      const result = renderBudget()
      const { input } = await openEditor(result)

      expect(input).toHaveAttribute('aria-invalid', 'false')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('clears the validation error when the input changes', async () => {
      const result = renderBudget()
      const { input, saveButton } = await openEditor(result)

      await result.user.clear(input)
      await result.user.click(saveButton)

      expect(input).toHaveAttribute('aria-invalid', 'true')

      await result.user.type(input, '6000')

      expect(input).toHaveAttribute('aria-invalid', 'false')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('allows saving after correcting invalid input', async () => {
      const result = renderBudget()
      const { input, saveButton } = await openEditor(result)

      await result.user.clear(input)
      await result.user.click(saveButton)

      expect(result.dispatch).not.toHaveBeenCalled()

      await result.user.type(input, '6500')
      await result.user.click(saveButton)

      expect(result.dispatch).toHaveBeenCalledTimes(1)

      expect(result.dispatch).toHaveBeenCalledWith({
        type: 'SET_BUDGET',
        payload: 6500,
      })
    })
  })

  describe('Currency handling in the editor', () => {
    it.each(['EGP', 'USD', 'EUR'])(
      'edits the original EGP amount while displaying %s',
      async (currency) => {
        const result = renderBudget({ currency })
        const { input } = await openEditor(result)

        expect(input).toHaveValue(5000)

        expect(input).toHaveAccessibleName('Trip budget in EGP')
      }
    )

    it.each(['USD', 'EUR'])('shows the currency conversion hint for %s', async (currency) => {
      const result = renderBudget({ currency })
      const { input } = await openEditor(result)

      const hint = `Enter your budget in EGP. The displayed amount will be converted to ${currency}.`

      expect(screen.getByText(hint)).toBeInTheDocument()
      expect(input).toHaveAccessibleDescription(hint)
    })

    it('does not show a conversion hint for EGP', async () => {
      const result = renderBudget()

      await openEditor(result)

      expect(screen.queryByText(/The displayed amount will be converted/)).not.toBeInTheDocument()
    })

    it('saves the original EGP amount when displaying USD', async () => {
      const result = renderBudget({
        currency: 'USD',
      })

      const { input, saveButton } = await openEditor(result)

      fireEvent.change(input, {
        target: {
          value: '7500',
        },
      })

      await result.user.click(saveButton)

      expect(result.dispatch).toHaveBeenCalledWith({
        type: 'SET_BUDGET',
        payload: 7500,
      })
    })

    it('provides both currency instructions and validation feedback', async () => {
      const result = renderBudget({
        currency: 'USD',
      })

      const { input, saveButton } = await openEditor(result)

      await result.user.clear(input)
      await result.user.click(saveButton)

      expect(input).toHaveAccessibleDescription(
        'Enter your budget in EGP. The displayed amount will be converted to USD. Enter a valid non-negative budget.'
      )
    })
  })

  describe('Cancelling budget edits', () => {
    it('closes the editor when Cancel is clicked', async () => {
      const result = renderBudget()
      const { cancelButton } = await openEditor(result)

      await result.user.click(cancelButton)

      expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
    })

    it('does not dispatch an action when cancelling', async () => {
      const result = renderBudget()
      const { cancelButton } = await openEditor(result)

      await result.user.click(cancelButton)

      expect(result.dispatch).not.toHaveBeenCalled()
    })

    it('discards unsaved budget changes', async () => {
      const result = renderBudget()
      const { input, cancelButton } = await openEditor(result)

      fireEvent.change(input, {
        target: {
          value: '15000',
        },
      })

      await result.user.click(cancelButton)

      expectSummaryAmount('Total Trip Budget', '5,000 EGP')
      expect(result.dispatch).not.toHaveBeenCalled()
    })

    it('restores the current budget when reopening the editor', async () => {
      const result = renderBudget()
      const { input, cancelButton } = await openEditor(result)

      fireEvent.change(input, {
        target: {
          value: '15000',
        },
      })

      await result.user.click(cancelButton)

      const reopenedEditor = await openEditor(result)

      expect(reopenedEditor.input).toHaveValue(5000)
    })

    it('clears validation errors when cancelling', async () => {
      const result = renderBudget()

      const { input, saveButton, cancelButton } = await openEditor(result)

      await result.user.clear(input)
      await result.user.click(saveButton)

      expect(screen.getByRole('alert')).toBeInTheDocument()

      await result.user.click(cancelButton)

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()

      const reopenedEditor = await openEditor(result)

      expect(reopenedEditor.input).toHaveAttribute('aria-invalid', 'false')
    })
  })

  describe('Keyboard interaction', () => {
    it('supports opening the budget editor with Enter', async () => {
      const { user, editButton } = renderBudget()

      editButton.focus()

      await user.keyboard('{Enter}')

      expect(screen.getByRole('spinbutton')).toBeInTheDocument()
    })

    it('supports opening the budget editor with Space', async () => {
      const { user, editButton } = renderBudget()

      editButton.focus()

      await user.keyboard(' ')

      expect(screen.getByRole('spinbutton')).toBeInTheDocument()
    })

    it('supports Tab navigation from the input to Save', async () => {
      const result = renderBudget()

      const { input, saveButton } = await openEditor(result)

      input.focus()

      await result.user.tab()

      expect(saveButton).toHaveFocus()
    })

    it('supports Tab navigation from Save to Cancel', async () => {
      const result = renderBudget()

      const { saveButton, cancelButton } = await openEditor(result)

      saveButton.focus()

      await result.user.tab()

      expect(cancelButton).toHaveFocus()
    })

    it('supports reverse keyboard navigation', async () => {
      const result = renderBudget()

      const { saveButton, cancelButton } = await openEditor(result)

      cancelButton.focus()

      await result.user.tab({ shift: true })

      expect(saveButton).toHaveFocus()
    })
  })

  describe('Context updates and data integrity', () => {
    it('updates all calculations when the budget changes', () => {
      const { rerender, state, dispatch } = renderBudget()

      const nextState = {
        ...state,
        trip: {
          ...state.trip,
          budget: 7000,
        },
      }

      vi.mocked(useTrip).mockReturnValue({
        state: nextState,
        dispatch,
      })

      rerender(<BudgetSummary />)

      expectSummaryAmount('Total Trip Budget', '7,000 EGP')
      expectSummaryAmount('Estimated Cost', '3,400 EGP')
      expectSummaryAmount('Remaining Budget', '3,600 EGP')

      expect(screen.getByText('49%')).toBeInTheDocument()
    })

    it('updates totals when an activity is added', () => {
      const { rerender, state, dispatch } = renderBudget()

      const nextState = structuredClone(state)

      nextState.trip.days[0].activities.push({
        id: 'activity-new',
        title: 'Museum Visit',
        notes: '',
        duration: 60,
        cost: 500,
        tags: ['Sightseeing'],
        version: 1,
        lastModifiedAt: '2026-12-12T00:00:00.000Z',
      })

      vi.mocked(useTrip).mockReturnValue({
        state: nextState,
        dispatch,
      })

      rerender(<BudgetSummary />)

      expectSummaryAmount('Estimated Cost', '3,900 EGP')
      expectSummaryAmount('Remaining Budget', '1,100 EGP')

      expect(screen.getByText('Total Activities: 6')).toBeInTheDocument()

      expect(screen.getByText('Total Duration: 8 hr')).toBeInTheDocument()
    })

    it('updates totals when an activity is removed', () => {
      const { rerender, state, dispatch } = renderBudget()

      const nextState = structuredClone(state)

      nextState.trip.days[0].activities = []

      vi.mocked(useTrip).mockReturnValue({
        state: nextState,
        dispatch,
      })

      rerender(<BudgetSummary />)

      expectSummaryAmount('Estimated Cost', '2,800 EGP')
      expectSummaryAmount('Remaining Budget', '2,200 EGP')

      expect(screen.getByText('Total Activities: 4')).toBeInTheDocument()
    })

    it('updates display amounts when currency changes', () => {
      const { rerender } = renderBudget()

      vi.mocked(useSettings).mockReturnValue({
        currency: 'USD',
      })

      rerender(<BudgetSummary />)

      expectSummaryAmount('Total Trip Budget', '100 USD')
      expectSummaryAmount('Estimated Cost', '68 USD')
      expectSummaryAmount('Remaining Budget', '32 USD')
    })

    it('removes the over-budget warning when the budget increases', () => {
      const { rerender, state, dispatch } = renderBudget({
        budget: 2000,
      })

      expect(screen.getByRole('alert')).toBeInTheDocument()

      vi.mocked(useTrip).mockReturnValue({
        state: {
          ...state,
          trip: {
            ...state.trip,
            budget: 5000,
          },
        },
        dispatch,
      })

      rerender(<BudgetSummary />)

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('shows the warning when the budget decreases below the cost', () => {
      const { rerender, state, dispatch } = renderBudget()

      vi.mocked(useTrip).mockReturnValue({
        state: {
          ...state,
          trip: {
            ...state.trip,
            budget: 1000,
          },
        },
        dispatch,
      })

      rerender(<BudgetSummary />)

      expect(screen.getByRole('alert')).toHaveTextContent('Warning: Trip budget exceeded!')
    })

    it('does not dispatch actions when context values change', () => {
      const { rerender, dispatch } = renderBudget()

      vi.mocked(useSettings).mockReturnValue({
        currency: 'EUR',
      })

      rerender(<BudgetSummary />)

      expect(dispatch).not.toHaveBeenCalled()
    })
  })
})
