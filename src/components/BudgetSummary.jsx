import { useMemo, useState } from 'react'
import { useTrip } from '../context/TripContext'
import { calculateTripTotals, formatMoney, formatDuration } from '../utils/helpers'

export default function BudgetSummary() {
  const { state, dispatch } = useTrip()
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
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-600">Total Trip Budget</p>

          <p className="mt-2 text-3xl font-bold text-teal-700">{formatMoney(budget)}</p>

          <button
            type="button"
            onClick={() => {
              setBudgetInput(String(budget))
              setError('')
              setIsEditing(true)
            }}
            className="mt-3 rounded-lg bg-teal-50 px-3 py-1.5 text-sm font-medium text-teal-800 hover:bg-teal-100"
          >
            Edit Budget
          </button>

          {isEditing && (
            <form onSubmit={handleSaveBudget} className="mt-3 space-y-2">
              <input
                autoFocus
                type="number"
                min="0"
                step="0.01"
                aria-label="Trip budget in EGP"
                value={budgetInput}
                onChange={(event) => setBudgetInput(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />

              {error && (
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-3 py-2 text-sm text-white"
                >
                  Save
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false)
                    setError('')
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-600">Estimated Cost</p>

          <p className="mt-2 text-3xl font-bold text-slate-900">{formatMoney(totals.cost)}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-600">Remaining Budget</p>

          <p
            className={`mt-2 text-3xl font-bold ${isOverBudget ? 'text-red-700' : 'text-teal-700'}`}
          >
            {formatMoney(remaining)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-2 flex justify-between text-sm text-slate-600">
          <span>Budget Used</span>

          <span>{budget === 0 && totals.cost > 0 ? 'No budget available' : `${percentage}%`}</span>
        </div>

        <div
          role="progressbar"
          aria-label="Budget usage"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={barWidth}
          className="h-3 overflow-hidden rounded-full bg-slate-200"
        >
          <div
            style={{ width: `${barWidth}%` }}
            className={`h-full rounded-full transition-all ${
              isOverBudget ? 'bg-red-600' : 'bg-teal-600'
            }`}
          />
        </div>

        {isOverBudget && (
          <p role="alert" className="mt-3 font-medium text-red-700">
            Warning: Trip budget exceeded!
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-6 text-sm text-slate-600">
          <span>Total Activities: {totals.count}</span>

          <span>Total Duration: {formatDuration(totals.duration)}</span>
        </div>
      </div>
    </section>
  )
}
