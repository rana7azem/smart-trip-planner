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
      className="mb-6 flex items-center gap-3 rounded-2xl border border-orange-300 bg-orange-50 p-4 sm:p-5 dark:border-orange-800 dark:bg-orange-950/40"
    >
      <span
        aria-hidden="true"
        className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-orange-600 border-t-transparent motion-reduce:animate-none dark:border-orange-400 dark:border-t-transparent"
      />

      <p className="min-w-0 break-words text-sm font-medium text-orange-900 dark:text-orange-300">
        Loading conflict resolution...
      </p>
    </div>
  )
}

function ConflictErrorFallback({ isOnline }) {
  return (
    <section
      aria-label="Conflict resolution error"
      className="mb-6 min-w-0 rounded-2xl border border-red-300 bg-red-50 p-4 sm:p-5 dark:border-red-800 dark:bg-red-950/40"
    >
      <h2 className="break-words text-base font-bold text-red-800 sm:text-lg dark:text-red-300">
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
        className="mt-4 min-h-11 w-full rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto dark:bg-red-600 dark:hover:bg-red-500"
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
    <div className="min-h-screen min-w-0 bg-slate-50 transition-colors dark:bg-slate-900">
      {/* Accessibility: Skip navigation link */}
      <a
        href="#main-content"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main-content')?.focus()
        }}
        className="sr-only rounded-lg bg-teal-700 px-4 py-3 font-semibold text-white shadow-lg focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
      >
        Skip to main content
      </a>

      <Header />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full min-w-0 max-w-7xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8"
      >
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

        <section className="mb-6 min-w-0 sm:mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-teal-700 sm:text-sm dark:text-teal-400">
            Your Travel Workspace
          </p>

          <h1 className="mb-2 break-words text-3xl font-bold text-slate-900 sm:text-4xl dark:text-slate-100">
            {state.trip.title}
          </h1>

          <p className="text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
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
