export default function ActivityCard({ activity }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap gap-2">
        {activity.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-full bg-teal-100 px-3 py-1 text-xs font-medium text-teal-800"
          >
            {tag}
          </span>
        ))}
      </div>

      <h3 className="mb-2 font-semibold text-slate-900">{activity.title}</h3>

      <p className="mb-4 text-sm text-slate-600">{activity.notes}</p>

      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-600">{activity.duration} min</span>

        <span className="font-semibold text-teal-700">{activity.cost} EGP</span>
      </div>
    </article>
  )
}
