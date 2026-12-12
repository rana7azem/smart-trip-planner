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
    <div className={`min-w-0 rounded-xl border p-3 sm:p-4 ${className}`}>
      <h3 className="mb-3 break-words text-base font-bold text-slate-900 dark:text-slate-100">
        {title}
      </h3>

      <p className="mb-3 break-words text-xs text-slate-500 dark:text-slate-400">
        Version {version ?? 'Unknown'}
      </p>

      <p className="mb-3 break-words font-medium text-slate-900 dark:text-slate-100">
        {summary.title}
      </p>

      <dl className="min-w-0 space-y-3 text-sm text-slate-700 dark:text-slate-300">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <dt>Budget</dt>

          <dd className="min-w-0 break-words text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatMoney(summary.budget, currency)}
          </dd>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <dt>Estimated Cost</dt>

          <dd className="min-w-0 break-words text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatMoney(summary.estimatedCost, currency)}
          </dd>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-2">
          <dt>Days</dt>

          <dd className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {summary.dayCount}
          </dd>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-2">
          <dt>Activities</dt>

          <dd className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {summary.activityCount}
          </dd>
        </div>
      </dl>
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
      aria-describedby="conflict-description conflict-warning"
      className="mb-5 w-full min-w-0 rounded-2xl border border-orange-300 bg-orange-50 p-4 sm:mb-6 sm:p-5 dark:border-orange-800 dark:bg-orange-950/40"
    >
      {/* Conflict heading */}
      <div className="flex min-w-0 items-start gap-3">
        <div
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-xl text-orange-800 dark:bg-orange-900 dark:text-orange-300"
        >
          ⚠
        </div>

        <div className="min-w-0">
          <h2
            id="conflict-title"
            className="break-words text-lg font-bold text-orange-900 sm:text-xl dark:text-orange-300"
          >
            Version Conflict Detected
          </h2>

          <p
            id="conflict-description"
            role="alert"
            className="mt-2 break-words text-sm leading-relaxed text-orange-800 dark:text-orange-200"
          >
            The server contains a newer version of your trip. Choose which version you want to keep.
          </p>
        </div>
      </div>

      {/* Responsive version comparison */}
      <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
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

      {/* Explain the consequences of each choice */}
      <div className="mt-4 rounded-xl border border-orange-200 bg-orange-100/50 p-3 sm:p-4 dark:border-orange-800 dark:bg-orange-950/50">
        <p
          id="conflict-warning"
          className="break-words text-sm leading-relaxed text-orange-800 dark:text-orange-200"
        >
          Keeping your local version will replace the server version. Using the server version will
          discard your unsynchronized local changes.
        </p>
      </div>

      {/* Conflict resolution actions */}
      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end sm:gap-3">
        <button
          type="button"
          onClick={onUseServer}
          disabled={isResolving}
          aria-describedby="conflict-warning"
          className="min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          Use Server Version
        </button>

        <button
          type="button"
          onClick={onKeepLocal}
          disabled={isResolving}
          aria-describedby="conflict-warning"
          className="min-h-11 w-full min-w-0 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
        >
          {isResolving ? 'Resolving...' : 'Keep Local Changes'}
        </button>
      </div>
    </section>
  )
}
