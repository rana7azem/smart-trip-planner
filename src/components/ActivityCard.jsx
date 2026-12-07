export default function ActivityCard({ activity, onView, onEdit, onDelete }) {
  const tagStyles = {
    Transit: 'bg-blue-100 text-blue-800',
    Food: 'bg-amber-100 text-amber-800',
    Hotel: 'bg-purple-100 text-purple-800',
    Sightseeing: 'bg-teal-100 text-teal-800',
  }

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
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

      <h3 className="mb-2 font-semibold text-slate-900">{activity.title}</h3>

      <p className="mb-4 text-sm text-slate-600">{activity.notes || 'No notes provided.'}</p>

      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-600">{activity.duration} min</span>

        <span className="font-semibold text-teal-700">{activity.cost.toLocaleString()} EGP</span>
      </div>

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
    </article>
  )
}
