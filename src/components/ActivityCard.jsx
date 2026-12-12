import { memo, useState } from 'react'
import { useSettings } from '../context/SettingsContext'
import { formatMoney } from '../utils/helpers'
import { startActivityDrag } from '../utils/dragAndDrop'

const tagStyles = {
  Transit: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  Food: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  Hotel: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300',
  Sightseeing: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300',
}

const moveButtonClass =
  'flex min-h-11 min-w-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-2 py-2 text-lg font-medium text-slate-700 transition-colors hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-30 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-teal-900 dark:focus-visible:outline-teal-400'

function ActivityCard({
  activity,
  dayId,
  onView,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  onMoveLeft,
  onMoveRight,
  canMoveUp = false,
  canMoveDown = false,
  canMoveLeft = false,
  canMoveRight = false,
}) {
  const { currency } = useSettings()

  const [isDragging, setIsDragging] = useState(false)

  function handleDragStart(event) {
    startActivityDrag(event, activity.id, dayId)
    setIsDragging(true)
  }

  function handleDragEnd() {
    setIsDragging(false)
  }

  return (
    <article
      className={`w-full min-w-0 rounded-xl border bg-white p-3 shadow-sm transition-[background-color,border-color,opacity] sm:p-4 dark:bg-slate-900 ${
        isDragging
          ? 'border-teal-600 opacity-50 dark:border-teal-400'
          : 'border-slate-200 dark:border-slate-700'
      }`}
    >
      {/* Drag handle */}
      <div
        draggable={Boolean(dayId)}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        className="drag-handle mb-3 flex min-h-11 min-w-0 cursor-grab items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 transition-colors active:cursor-grabbing dark:bg-slate-800"
      >
        <span className="min-w-0 break-words text-xs font-medium text-slate-600 dark:text-slate-300">
          Drag to move
        </span>

        <span
          aria-hidden="true"
          className="shrink-0 text-lg font-bold text-slate-500 dark:text-slate-400"
        >
          ⋮⋮
        </span>
      </div>

      {/* Category tags */}
      <div className="mb-3 flex min-w-0 flex-wrap gap-2">
        {activity.tags.map((tag) => (
          <span
            key={tag}
            className={`max-w-full break-words rounded-full px-3 py-1 text-xs font-medium ${
              tagStyles[tag] ?? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {tag}
          </span>
        ))}
      </div>

      {/* Activity information */}
      <h3 className="mb-2 break-words text-base font-semibold leading-snug text-slate-900 dark:text-slate-100">
        {activity.title}
      </h3>

      <p className="mb-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {activity.notes || 'No notes provided.'}
      </p>

      {/* Duration and cost */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="min-w-0 break-words text-sm tabular-nums text-slate-600 dark:text-slate-300">
          {activity.duration} min
        </span>

        <span className="min-w-0 break-words text-right font-semibold tabular-nums text-teal-700 dark:text-teal-400">
          {formatMoney(activity.cost, currency)}
        </span>
      </div>

      {/* Activity CRUD actions */}
      <div
        role="group"
        aria-label={`Actions for ${activity.title}`}
        className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-200 pt-3 dark:border-slate-700"
      >
        <button
          type="button"
          aria-label={`View ${activity.title}`}
          onClick={onView}
          className="min-h-11 min-w-0 break-words rounded-lg bg-slate-100 px-2 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          View
        </button>

        <button
          type="button"
          aria-label={`Edit ${activity.title}`}
          onClick={onEdit}
          className="min-h-11 min-w-0 break-words rounded-lg bg-teal-50 px-2 py-2 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-100 dark:bg-teal-900 dark:text-teal-200 dark:hover:bg-teal-800"
        >
          Edit
        </button>

        <button
          type="button"
          aria-label={`Delete ${activity.title}`}
          onClick={onDelete}
          className="min-h-11 min-w-0 break-words rounded-lg bg-red-50 px-2 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 dark:bg-red-950 dark:text-red-300 dark:hover:bg-red-900"
        >
          Delete
        </button>
      </div>

      {/* Accessible movement controls */}
      <div
        role="group"
        aria-label={`Move ${activity.title}`}
        className="mt-3 min-w-0 border-t border-slate-200 pt-3 dark:border-slate-700"
      >
        <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-300">Move Activity</p>

        <p className="mb-2 text-xs leading-relaxed text-slate-600 sm:hidden dark:text-slate-400">
          Use the arrows to reorder activities or move them between days.
        </p>

        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            aria-label={`Move ${activity.title} to previous day`}
            title="Previous day"
            disabled={!canMoveLeft}
            onClick={onMoveLeft}
            className={moveButtonClass}
          >
            ←
          </button>

          <button
            type="button"
            aria-label={`Move ${activity.title} up`}
            title="Move up"
            disabled={!canMoveUp}
            onClick={onMoveUp}
            className={moveButtonClass}
          >
            ↑
          </button>

          <button
            type="button"
            aria-label={`Move ${activity.title} down`}
            title="Move down"
            disabled={!canMoveDown}
            onClick={onMoveDown}
            className={moveButtonClass}
          >
            ↓
          </button>

          <button
            type="button"
            aria-label={`Move ${activity.title} to next day`}
            title="Next day"
            disabled={!canMoveRight}
            onClick={onMoveRight}
            className={moveButtonClass}
          >
            →
          </button>
        </div>
      </div>
    </article>
  )
}

export default memo(ActivityCard)
