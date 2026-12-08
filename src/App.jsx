import { lazy, Suspense } from 'react'

import Header from './components/Header'
import Toolbar from './components/Toolbar'
import ItineraryBoard from './components/ItineraryBoard'
import BudgetSummary from './components/BudgetSummary'
import ComponentErrorBoundary from './components/ComponentErrorBoundary'

import { useTrip } from './context/TripContext'
import useUrlFilters from './hooks/useUrlFilters'
import useUndoRedoShortcuts from './hooks/useUndoRedoShortcuts'

const ConflictResolution = lazy(() => import('./components/ConflictResolution'))

function ConflictLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-6 flex items-center gap-3 rounded-2xl border border-orange-300 bg-orange-50 p-5 dark:border-orange-800 dark:bg-orange-950/40"
    >
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-orange-600 border-t-transparent motion-reduce:animate-none dark:border-orange-400 dark:border-t-transparent"
      />

      <p className="text-sm font-medium text-orange-900 dark:text-orange-300">
        Loading conflict resolution...
      </p>
    </div>
  )
}

function ConflictErrorFallback({ isOnline }) {
  return (
    <section
      aria-label="Conflict resolution error"
      className="mb-6 rounded-2xl border border-red-300 bg-red-50 p-5 dark:border-red-800 dark:bg-red-950/40"
    >
      <h2 className="text-lg font-bold text-red-800 dark:text-red-300">
        Unable to load conflict resolution
      </h2>

      <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
        Your trip data remains saved locally. The conflict still needs to be resolved before
        synchronization can continue.
      </p>

      <p className="mt-2 text-sm text-red-700 dark:text-red-300">
        {isOnline
          ? 'Reload the application to try loading the conflict resolution panel again.'
          : 'Reconnect to the internet before reloading the application.'}
      </p>

      <button
        type="button"
        disabled={!isOnline}
        onClick={() => window.location.reload()}
        className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-red-600 dark:hover:bg-red-500"
      >
        Reload Application
      </button>
    </section>
  )
}

function App() {
  const {
    state,
    serverVersion,
    conflict,
    isResolving,
    isOnline,
    keepLocalChanges,
    useServerVersion,
  } = useTrip()

  const { query, tags, setQuery, toggleTag, clearTags, clearFilters } = useUrlFilters()

  useUndoRedoShortcuts()

  return (
    <div className="min-h-screen bg-slate-50 transition-colors dark:bg-slate-900">
      <Header />

      <main className="mx-auto max-w-7xl p-6">
        {conflict && (
          <ComponentErrorBoundary
            key={conflict.serverVersion}
            fallback={<ConflictErrorFallback isOnline={isOnline} />}
          >
            <Suspense fallback={<ConflictLoadingFallback />}>
              <ConflictResolution
                localState={state}
                serverState={conflict.serverState}
                localVersion={serverVersion}
                serverVersion={conflict.serverVersion}
                onKeepLocal={keepLocalChanges}
                onUseServer={useServerVersion}
                isResolving={isResolving || !isOnline}
              />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        <section className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
            Your Travel Workspace
          </p>

          <h1 className="mb-2 text-4xl font-bold text-slate-900 dark:text-slate-100">
            {state.trip.title}
          </h1>

          <p className="text-slate-600 dark:text-slate-400">
            Organize your itinerary and make every moment count.
          </p>

          <BudgetSummary />
        </section>

        <Toolbar
          query={query}
          tags={tags}
          onSearchChange={setQuery}
          onToggleTag={toggleTag}
          onClearTags={clearTags}
          onClearFilters={clearFilters}
        />

        <ItineraryBoard query={query} tags={tags} />
      </main>
    </div>
  )
}

export default App
