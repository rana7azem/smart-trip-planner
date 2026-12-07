import { useState } from 'react'
import { startActivityDrag } from '../utils/dragAndDrop'

const tagStyles = {
  Transit: 'bg-blue-100 text-blue-800',
  Food: 'bg-amber-100 text-amber-800',
  Hotel: 'bg-purple-100 text-purple-800',
  Sightseeing: 'bg-teal-100 text-teal-800',
}

export default function ActivityCard({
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
  const [isDragging, setIsDragging] = useState(false)

  function handleDragStart(event) {
    startActivityDrag(event, activity.id, dayId)
    setIsDragging(true)
  }

  function handleDragEnd() {
    setIsDragging(false)
  }

  const moveButtonClass =
    'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-30'

  return (
    <article
      className={`rounded-xl border bg-white p-4 shadow-sm transition-opacity ${
        isDragging ? 'border-teal-600 opacity-50' : 'border-slate-200'
      }`}
    >
      {/* Drag handle */}
      <div
        draggable={Boolean(dayId)}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        className="mb-3 flex cursor-grab items-center justify-between rounded-lg bg-slate-50 px-3 py-2 active:cursor-grabbing"
      >
        <span className="text-xs font-medium text-slate-600">Drag to move</span>

        <span aria-hidden="true" className="text-lg font-bold text-slate-500">
          ⋮⋮
        </span>
      </div>

      {/* Category tags */}
      <div className="mb-3 flex flex-wrap gap-2">
        {activity.tags.map((tag) => (
          <span
            key={tag}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              tagStyles[tag] ?? 'bg-slate-100 text-slate-700'
            }`}
          >
            {tag}
          </span>
        ))}
      </div>

      {/* Activity information */}
      <h3 className="mb-2 break-words font-semibold text-slate-900">{activity.title}</h3>

      <p className="mb-4 break-words text-sm text-slate-600">
        {activity.notes || 'No notes provided.'}
      </p>

      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-slate-600">{activity.duration} min</span>

        <span className="font-semibold text-teal-700">{activity.cost.toLocaleString()} EGP</span>
      </div>

      {/* Activity CRUD actions */}
      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-3">
        <button
          type="button"
          aria-label={`View ${activity.title}`}
          onClick={onView}
          className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
        >
          View
        </button>

        <button
          type="button"
          aria-label={`Edit ${activity.title}`}
          onClick={onEdit}
          className="rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100"
        >
          Edit
        </button>

        <button
          type="button"
          aria-label={`Delete ${activity.title}`}
          onClick={onDelete}
          className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
        >
          Delete
        </button>
      </div>

      {/* Accessible movement controls */}
      <div
        role="group"
        aria-label={`Move ${activity.title}`}
        className="mt-3 border-t border-slate-200 pt-3"
      >
        <p className="mb-2 text-xs font-medium text-slate-600">Move Activity</p>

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
