import ConnectionStatus from './ConnectionStatus'
import SyncStatus from './SyncStatus'
import ThemeToggle from './ThemeToggle'
import CurrencySelector from './CurrencySelector'
import { useTrip } from '../context/TripContext'

export default function Header() {
  const { syncStatus, syncError, pendingCount, retrySync } = useTrip()

  return (
    <header className="border-b border-slate-200 bg-white px-6 py-4 transition-colors dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-2xl text-white">
            ✈
          </div>

          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">Tripwise</p>

            <p className="text-sm text-slate-600 dark:text-slate-400">Your journey, your plan.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ThemeToggle />

          <CurrencySelector />

          <ConnectionStatus />

          <SyncStatus
            status={syncStatus}
            error={syncError}
            pendingCount={pendingCount}
            onRetry={retrySync}
          />
        </div>
      </div>
    </header>
  )
}
