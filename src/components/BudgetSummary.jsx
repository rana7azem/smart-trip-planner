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
    <section
      aria-label="Trip budget summary"
      className="mt-5 min-w-0 space-y-3 sm:mt-6 sm:space-y-4"
    >
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {/* Total Trip Budget */}
        <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors sm:p-5 dark:border-slate-700 dark:bg-slate-800">
          <p className="text-sm text-slate-600 dark:text-slate-300">Total Trip Budget</p>

          <p className="mt-2 break-words text-2xl font-bold tabular-nums text-teal-700 sm:text-3xl dark:text-teal-400">
            {formatMoney(budget, currency)}
          </p>

          <button
            type="button"
            aria-expanded={isEditing}
            aria-controls={isEditing ? 'budget-editor' : undefined}
            onClick={() => {
              setBudgetInput(String(budget))
              setError('')
              setIsEditing(true)
            }}
            className="mt-3 min-h-11 w-full rounded-lg bg-teal-50 px-3 py-2 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-100 sm:w-auto dark:bg-teal-900 dark:text-teal-200 dark:hover:bg-teal-800"
          >
            Edit Budget
          </button>

          {isEditing && (
            <form id="budget-editor" onSubmit={handleSaveBudget} className="mt-3 min-w-0 space-y-3">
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
                aria-invalid={Boolean(error)}
                aria-describedby={
                  [
                    currency !== 'EGP' ? 'budget-currency-hint' : null,
                    error ? 'budget-input-error' : null,
                  ]
                    .filter(Boolean)
                    .join(' ') || undefined
                }
                value={budgetInput}
                onChange={(event) => {
                  setBudgetInput(event.target.value)

                  if (error) {
                    setError('')
                  }
                }}
                className="min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 transition-colors dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />

              {currency !== 'EGP' && (
                <p
                  id="budget-currency-hint"
                  className="break-words text-xs text-slate-500 dark:text-slate-400"
                >
                  Enter your budget in EGP. The displayed amount will be converted to {currency}.
                </p>
              )}

              {error && (
                <p
                  id="budget-input-error"
                  role="alert"
                  className="text-sm text-red-700 dark:text-red-400"
                >
                  {error}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="min-h-11 flex-1 rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 sm:flex-none dark:bg-teal-700 dark:hover:bg-teal-600"
                >
                  Save
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false)
                    setError('')
                  }}
                  className="min-h-11 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 sm:flex-none dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Estimated Cost */}
        <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors sm:p-5 dark:border-slate-700 dark:bg-slate-800">
          <p className="text-sm text-slate-600 dark:text-slate-300">Estimated Cost</p>

          <p className="mt-2 break-words text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl dark:text-slate-100">
            {formatMoney(totals.cost, currency)}
          </p>
        </div>

        {/* Remaining Budget */}
        <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors sm:col-span-2 sm:p-5 lg:col-span-1 dark:border-slate-700 dark:bg-slate-800">
          <p className="text-sm text-slate-600 dark:text-slate-300">Remaining Budget</p>

          <p
            className={`mt-2 break-words text-2xl font-bold tabular-nums sm:text-3xl ${
              isOverBudget ? 'text-red-700 dark:text-red-400' : 'text-teal-700 dark:text-teal-400'
            }`}
          >
            {formatMoney(remaining, currency)}
          </p>
        </div>
      </div>

      {/* Budget Usage */}
      <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors sm:p-5 dark:border-slate-700 dark:bg-slate-800">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600 dark:text-slate-300">
          <span>Budget Used</span>

          <span className="font-medium tabular-nums">
            {budget === 0 && totals.cost > 0 ? 'No budget available' : `${percentage}%`}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Budget usage"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={barWidth}
          aria-valuetext={
            budget === 0 && totals.cost > 0
              ? 'No budget available. Trip budget exceeded.'
              : `${percentage}% of budget used${isOverBudget ? '. Trip budget exceeded.' : ''}`
          }
          className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
        >
          <div
            style={{ width: `${barWidth}%` }}
            className={`h-full rounded-full transition-all motion-reduce:transition-none ${
              isOverBudget ? 'bg-red-600 dark:bg-red-500' : 'bg-teal-600 dark:bg-teal-500'
            }`}
          />
        </div>

        {isOverBudget && (
          <p
            role="alert"
            className="mt-3 break-words text-sm font-medium text-red-700 sm:text-base dark:text-red-400"
          >
            Warning: Trip budget exceeded!
          </p>
        )}

        <div className="mt-4 flex flex-col gap-2 text-sm text-slate-600 sm:flex-row sm:flex-wrap sm:gap-6 dark:text-slate-300">
          <span>Total Activities: {totals.count}</span>

          <span>Total Duration: {formatDuration(totals.duration)}</span>
        </div>
      </div>
    </section>
  )
}
