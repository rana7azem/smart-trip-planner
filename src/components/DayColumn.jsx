import ActivityCard from './ActivityCard'

export default function DayColumn({ day }) {
  return (
    <section className="w-80 shrink-0 rounded-2xl border border-slate-200 bg-slate-100 p-4">
      <div className="mb-4">
        <h2 className="text-lg font-bold text-slate-900">{day.title}</h2>

        <p className="text-sm text-slate-600">{day.activities.length} activities</p>
      </div>

      <div className="space-y-3">
        {day.activities.map((activity) => (
          <ActivityCard key={activity.id} activity={activity} />
        ))}

        {day.activities.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-400 p-6 text-center text-sm text-slate-600">
            No activities yet.
          </p>
        )}
      </div>
    </section>
  )
}
