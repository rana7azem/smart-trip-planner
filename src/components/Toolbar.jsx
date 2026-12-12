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
    <section aria-labelledby="itinerary-heading" className="mb-5 min-w-0 space-y-4 sm:mb-6">
      {/* Itinerary heading and add day button */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h2
            id="itinerary-heading"
            className="break-words text-xl font-bold text-slate-900 sm:text-2xl dark:text-slate-100"
          >
            Your Itinerary
          </h2>

          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Plan your days and organize your travel activities.
          </p>
        </div>

        <button
          type="button"
          aria-expanded={isAdding}
          aria-controls={isAdding ? 'add-day-form' : undefined}
          onClick={() => setIsAdding(true)}
          className="min-h-11 w-full shrink-0 rounded-lg bg-teal-700 px-4 py-2 font-medium text-white transition-colors hover:bg-teal-800 sm:w-auto dark:bg-teal-700 dark:hover:bg-teal-600"
        >
          + Add Day
        </button>
      </div>

      {/* Add day form */}
      {isAdding && (
        <div
          id="add-day-form"
          className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 transition-colors sm:max-w-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <h3 className="mb-3 font-semibold text-slate-900 dark:text-slate-100">Create New Day</h3>

          <InlineEditor
            value=""
            label="New day name"
            onSave={handleAddDay}
            onCancel={() => setIsAdding(false)}
          />
        </div>
      )}

      {/* Search and filters */}
      <div className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition-colors sm:p-4 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="w-full min-w-0 sm:flex-1">
            <label
              htmlFor="activity-search"
              className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Search Activities
            </label>

            <input
              id="activity-search"
              type="search"
              placeholder="Search by title or notes..."
              value={query}
              onChange={(event) => onSearchChange?.(event.target.value)}
              className="min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-teal-600 sm:px-4 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:outline-teal-400"
            />
          </div>

          <button
            type="button"
            onClick={onClearFilters}
            className="min-h-11 w-full shrink-0 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 sm:w-auto dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Clear Filters
          </button>
        </div>

        {/* Category filters */}
        <fieldset className="min-w-0">
          <legend className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
            Filter by Category
          </legend>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={tags.length === 0}
              onClick={onClearTags}
              className={`min-h-11 rounded-full border px-3 py-2 text-sm font-medium transition-colors sm:px-4 ${
                tags.length === 0
                  ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-700'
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
                className={`min-h-11 max-w-full break-words rounded-full border px-3 py-2 text-sm font-medium transition-colors sm:px-4 ${
                  tags.includes(tag)
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-700'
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
