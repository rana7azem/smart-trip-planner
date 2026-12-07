import { useTrip } from './context/TripContext'

function App() {
  const { state, dispatch } = useTrip()

  function increaseBudget() {
    dispatch({
      type: 'SET_BUDGET',
      payload: state.trip.budget + 500,
    })
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <div className="w-full max-w-lg rounded-2xl bg-white p-10 text-center shadow-lg">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-teal-600">
          Smart Trip Planner
        </p>

        <h1 className="mb-4 text-4xl font-bold text-slate-900">{state.trip.title}</h1>

        <p className="mb-2 text-slate-500">Total columns: {state.trip.days.length}</p>

        <p className="mb-6 text-xl font-bold text-teal-700">
          Budget: {state.trip.budget} {state.trip.currency}
        </p>

        <button
          type="button"
          onClick={increaseBudget}
          className="rounded-lg bg-teal-700 px-6 py-3 font-medium text-white hover:bg-teal-800"
        >
          Increase Budget
        </button>
      </div>
    </main>
  )
}

export default App
