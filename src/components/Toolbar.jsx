import { useState } from 'react'
import { useTrip } from '../context/TripContext'
import InlineEditor from './InlineEditor'

export default function Toolbar() {
  const { dispatch } = useTrip()
  const [isAdding, setIsAdding] = useState(false)

  function handleAddDay(title) {
    const newDay = {
      id: crypto.randomUUID(),
      title,
      archived: false,
      version: 1,
      lastModifiedAt: new Date().toISOString(),
      activities: [],
    }

    dispatch({
      type: 'ADD_DAY',
      payload: newDay,
    })

    setIsAdding(false)
  }

  return (
    <section className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Your Itinerary</h2>

          <p className="mt-1 text-sm text-slate-600">
            Plan your days and organize your travel activities.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800"
        >
          + Add Day
        </button>
      </div>

      {isAdding && (
        <div className="mt-4 max-w-sm rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="mb-3 font-semibold text-slate-900">Create New Day</h3>

          <InlineEditor
            value=""
            label="New day name"
            onSave={handleAddDay}
            onCancel={() => setIsAdding(false)}
          />
        </div>
      )}
    </section>
  )
}
