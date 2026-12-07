
function App() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <div className="w-full max-w-lg rounded-2xl bg-white p-10 text-center shadow-lg">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-teal-600">
          Smart Trip Planner
        </p>

        <h1 className="mb-4 text-4xl font-bold text-slate-900">
          Tripwise
        </h1>

        <p className="mb-6 text-slate-500">
          Plan your journey, organize activities,
          and manage your travel budget.
        </p>

        <button
          type="button"
          className="rounded-lg bg-teal-700 px-6 py-3 font-medium text-white hover:bg-teal-800"
        >
          Get Started
        </button>
      </div>
    </main>
  )
}

export default App
