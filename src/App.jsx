import Header from './components/Header'
import Toolbar from './components/Toolbar'
import ItineraryBoard from './components/ItineraryBoard'
import { useTrip } from './context/TripContext'

function App() {
  const { state } = useTrip()

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />

      <main className="mx-auto max-w-7xl p-6">
        <section className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-teal-700">
            Your Travel Workspace
          </p>

          <h1 className="mb-2 text-4xl font-bold text-slate-900">{state.trip.title}</h1>

          <p className="text-slate-600">Organize your itinerary and make every moment count.</p>

          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-600">Total Trip Budget</p>

            <p className="mt-2 text-3xl font-bold text-teal-700">
              {state.trip.budget} {state.trip.currency}
            </p>
          </div>
        </section>

        <Toolbar />

        <ItineraryBoard />
      </main>
    </div>
  )
}

export default App
