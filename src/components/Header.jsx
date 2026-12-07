import ConnectionStatus from './ConnectionStatus'

export default function Header() {
  return (
    <header className="border-b border-slate-200 bg-white px-6 py-4">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-700 text-2xl text-white">
            ✈
          </div>

          <div>
            <p className="text-2xl font-bold text-slate-900">Tripwise</p>

            <p className="text-sm text-slate-600">Your journey, your plan.</p>
          </div>
        </div>

        <ConnectionStatus />
      </div>
    </header>
  )
}
