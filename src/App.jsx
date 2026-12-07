import Header from './components/Header'
import Toolbar from './components/Toolbar'
import ItineraryBoard from './components/ItineraryBoard'
import BudgetSummary from './components/BudgetSummary'
import ConflictResolution from './components/ConflictResolution'

import { useTrip } from './context/TripContext'
import useUrlFilters from './hooks/useUrlFilters'
import useUndoRedoShortcuts from './hooks/useUndoRedoShortcuts'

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
          <ConflictResolution
            localState={state}
            serverState={conflict.serverState}
            localVersion={serverVersion}
            serverVersion={conflict.serverVersion}
            onKeepLocal={keepLocalChanges}
            onUseServer={useServerVersion}
            isResolving={isResolving || !isOnline}
          />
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
