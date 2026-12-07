import { useMemo, useState } from 'react'
import { useTrip } from '../context/TripContext'
import { useSettings } from '../context/SettingsContext'
import { calculateTripTotals, formatMoney, formatDuration } from '../utils/helpers'

export default function BudgetSummary() {
  const { state, dispatch } = useTrip()
  const { currency } = useSettings()

  const [isEditing, setIsEditing] = useState(false)
  const [budgetInput, setBudgetInput] = useState('')
  const [error, setError] = useState('')

  const { budget, days } = state.trip

  const totals = useMemo(() => calculateTripTotals(days), [days])

  const remaining = budget - totals.cost
  const isOverBudget = remaining < 0

  const percentage = budget > 0 ? Math.round((totals.cost / budget) * 100) : 0

  const barWidth = budget === 0 && totals.cost > 0 ? 100 : Math.min(percentage, 100)

  function handleSaveBudget(event) {
    event.preventDefault()

    const newBudget = Number(budgetInput)

    if (budgetInput.trim() === '' || !Number.isFinite(newBudget) || newBudget < 0) {
      setError('Enter a valid non-negative budget.')
      return
    }

    dispatch({
      type: 'SET_BUDGET',
      payload: newBudget,
    })

    setError('')
    setIsEditing(false)
  }

  return (
    <section aria-label="Trip budget summary" className="mt-6 space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-800">
          <p className="text-sm text-slate-600 dark:text-slate-300">Total Trip Budget</p>

          <p className="mt-2 text-3xl font-bold text-teal-700 dark:text-teal-400">
            {formatMoney(budget, currency)}
          </p>

          <button
            type="button"
            onClick={() => {
              setBudgetInput(String(budget))
              setError('')
              setIsEditing(true)
            }}
            className="mt-3 rounded-lg bg-teal-50 px-3 py-1.5 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-100 dark:bg-teal-900 dark:text-teal-200 dark:hover:bg-teal-800"
          >
            Edit Budget
          </button>

          {isEditing && (
            <form onSubmit={handleSaveBudget} className="mt-3 space-y-2">
              <label
                htmlFor="trip-budget-input"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Budget (EGP)
              </label>

              <input
                id="trip-budget-input"
                autoFocus
                type="number"
                min="0"
                step="0.01"
                aria-label="Trip budget in EGP"
                value={budgetInput}
                onChange={(event) => setBudgetInput(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 transition-colors dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />

              {currency !== 'EGP' && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Enter your budget in EGP. The displayed amount will be converted to {currency}.
                </p>
              )}

              {error && (
                <p role="alert" className="text-sm text-red-700 dark:text-red-400">
                  {error}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-3 py-2 text-sm text-white transition-colors hover:bg-teal-800 dark:bg-teal-700 dark:hover:bg-teal-600"
                >
                  Save
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false)
                    setError('')
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-800">
          <p className="text-sm text-slate-600 dark:text-slate-300">Estimated Cost</p>

          <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
            {formatMoney(totals.cost, currency)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-800">
          <p className="text-sm text-slate-600 dark:text-slate-300">Remaining Budget</p>

          <p
            className={`mt-2 text-3xl font-bold ${
              isOverBudget ? 'text-red-700 dark:text-red-400' : 'text-teal-700 dark:text-teal-400'
            }`}
          >
            {formatMoney(remaining, currency)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-800">
        <div className="mb-2 flex justify-between text-sm text-slate-600 dark:text-slate-300">
          <span>Budget Used</span>

          <span>{budget === 0 && totals.cost > 0 ? 'No budget available' : `${percentage}%`}</span>
        </div>

        <div
          role="progressbar"
          aria-label="Budget usage"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={barWidth}
          className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
        >
          <div
            style={{ width: `${barWidth}%` }}
            className={`h-full rounded-full transition-all ${
              isOverBudget ? 'bg-red-600 dark:bg-red-500' : 'bg-teal-600 dark:bg-teal-500'
            }`}
          />
        </div>

        {isOverBudget && (
          <p role="alert" className="mt-3 font-medium text-red-700 dark:text-red-400">
            Warning: Trip budget exceeded!
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-6 text-sm text-slate-600 dark:text-slate-300">
          <span>Total Activities: {totals.count}</span>

          <span>Total Duration: {formatDuration(totals.duration)}</span>
        </div>
      </div>
    </section>
  )
}
