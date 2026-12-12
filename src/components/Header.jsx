import ConnectionStatus from './ConnectionStatus'
import SyncStatus from './SyncStatus'
import ThemeToggle from './ThemeToggle'
import CurrencySelector from './CurrencySelector'
import { useTrip } from '../context/TripContext'

export default function Header() {
  const { syncStatus, syncError, pendingCount, retrySync } = useTrip()

  return (
    <header className="border-b border-slate-200 bg-white px-4 py-4 transition-colors sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Brand */}
        <div className="flex min-w-0 shrink-0 items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-xl text-white sm:h-12 sm:w-12 sm:text-2xl"
          >
            ✈
          </div>

          <div className="min-w-0">
            <p className="text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">Tripwise</p>

            <p className="text-xs text-slate-600 sm:text-sm dark:text-slate-400">
              Your journey, your plan.
            </p>
          </div>
        </div>

        {/* Settings and synchronization controls */}
        <div className="flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:w-auto lg:justify-end">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <ThemeToggle />

            <CurrencySelector />
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
            <ConnectionStatus />

            <SyncStatus
              status={syncStatus}
              error={syncError}
              pendingCount={pendingCount}
              onRetry={retrySync}
            />
          </div>
        </div>
      </div>
    </header>
  )
}
