import { useState } from 'react'
import { useTrip } from '../context/TripContext'
import { ACTIVITY_TAGS } from '../utils/validators'
import InlineEditor from './InlineEditor'

export default function Toolbar({
  query = '',
  tags = [],
  onSearchChange,
  onToggleTag,
  onClearTags,
  onClearFilters,
}) {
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
    <section className="mb-6 space-y-4">
      {/* Itinerary heading and add day button */}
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

      {/* Add day form */}
      {isAdding && (
        <div className="max-w-sm rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="mb-3 font-semibold text-slate-900">Create New Day</h3>

          <InlineEditor
            value=""
            label="New day name"
            onSave={handleAddDay}
            onCancel={() => setIsAdding(false)}
          />
        </div>
      )}

      {/* Search and filters */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="activity-search"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Search Activities
            </label>

            <input
              id="activity-search"
              type="search"
              placeholder="Search by title or notes..."
              value={query}
              onChange={(event) => onSearchChange?.(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 focus:outline-2 focus:outline-teal-600"
            />
          </div>

          <button
            type="button"
            onClick={onClearFilters}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Clear Filters
          </button>
        </div>

        {/* Category filters */}
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-700">Filter by Category</legend>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={tags.length === 0}
              onClick={onClearTags}
              className={`rounded-full border px-4 py-2 text-sm font-medium ${
                tags.length === 0
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              All
            </button>

            {ACTIVITY_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                aria-pressed={tags.includes(tag)}
                onClick={() => onToggleTag?.(tag)}
                className={`rounded-full border px-4 py-2 text-sm font-medium ${
                  tags.includes(tag)
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
    </section>
  )
}
