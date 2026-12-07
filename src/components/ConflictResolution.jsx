import { useSettings } from '../context/SettingsContext'
import { calculateDayTotals, formatMoney } from '../utils/helpers'

function getTripSummary(state) {
  const activeDays = state.trip.days.filter((day) => !day.archived)

  const activityCount = activeDays.reduce((total, day) => total + day.activities.length, 0)

  const estimatedCost = activeDays.reduce(
    (total, day) => total + calculateDayTotals(day.activities).cost,
    0
  )

  return {
    title: state.trip.title,
    budget: state.trip.budget,
    dayCount: activeDays.filter((day) => day.id !== 'day-0').length,
    activityCount,
    estimatedCost,
  }
}

function VersionCard({ title, state, version, className }) {
  const { currency } = useSettings()

  const summary = getTripSummary(state)

  return (
    <div className={`rounded-xl border p-4 ${className}`}>
      <h3 className="mb-3 font-bold text-slate-900 dark:text-slate-100">{title}</h3>

      <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
        Version {version ?? 'Unknown'}
      </p>

      <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
        <p className="font-medium text-slate-900 dark:text-slate-100">{summary.title}</p>

        <div className="flex justify-between gap-2">
          <span>Budget</span>

          <strong className="text-slate-900 dark:text-slate-100">
            {formatMoney(summary.budget, currency)}
          </strong>
        </div>

        <div className="flex justify-between gap-2">
          <span>Estimated Cost</span>

          <strong className="text-slate-900 dark:text-slate-100">
            {formatMoney(summary.estimatedCost, currency)}
          </strong>
        </div>

        <div className="flex justify-between gap-2">
          <span>Days</span>

          <strong className="text-slate-900 dark:text-slate-100">{summary.dayCount}</strong>
        </div>

        <div className="flex justify-between gap-2">
          <span>Activities</span>

          <strong className="text-slate-900 dark:text-slate-100">{summary.activityCount}</strong>
        </div>
      </div>
    </div>
  )
}

export default function ConflictResolution({
  localState,
  serverState,
  localVersion,
  serverVersion,
  onKeepLocal,
  onUseServer,
  isResolving = false,
}) {
  if (!localState || !serverState) {
    return null
  }

  return (
    <section
      aria-labelledby="conflict-title"
      className="mb-6 rounded-2xl border border-orange-300 bg-orange-50 p-5 dark:border-orange-800 dark:bg-orange-950/40"
    >
      <h2 id="conflict-title" className="text-xl font-bold text-orange-900 dark:text-orange-300">
        ⚠ Version Conflict Detected
      </h2>

      <p role="alert" className="mt-2 text-sm text-orange-800 dark:text-orange-200">
        The server contains a newer version of your trip. Choose which version you want to keep.
      </p>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <VersionCard
          title="Your Local Version"
          state={localState}
          version={localVersion}
          className="border-teal-200 bg-white dark:border-teal-800 dark:bg-slate-800"
        />

        <VersionCard
          title="Server Version"
          state={serverState}
          version={serverVersion}
          className="border-blue-200 bg-white dark:border-blue-800 dark:bg-slate-800"
        />
      </div>

      <p className="mt-4 text-sm text-orange-800 dark:text-orange-200">
        Keeping your local version will replace the server version. Using the server version will
        discard your unsynchronized local changes.
      </p>

      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={onUseServer}
          disabled={isResolving}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          Use Server Version
        </button>

        <button
          type="button"
          onClick={onKeepLocal}
          disabled={isResolving}
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
        >
          {isResolving ? 'Resolving...' : 'Keep Local Changes'}
        </button>
      </div>
    </section>
  )
}
