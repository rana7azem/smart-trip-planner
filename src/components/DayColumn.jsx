import { useState } from 'react'
import { useTrip } from '../context/TripContext'
import ActivityCard from './ActivityCard'
import InlineEditor from './InlineEditor'
import ConfirmDialog from './ConfirmDialog'

export default function DayColumn({ day }) {
  const { dispatch } = useTrip()

  const [isEditing, setIsEditing] = useState(false)
  const [showArchiveDialog, setShowArchiveDialog] = useState(false)

  const isUnscheduled = day.id === 'day-0'

  function handleRename(title) {
    dispatch({
      type: 'RENAME_DAY',
      payload: {
        id: day.id,
        title,
        lastModifiedAt: new Date().toISOString(),
      },
    })

    setIsEditing(false)
  }

  function handleArchive() {
    dispatch({
      type: 'ARCHIVE_DAY',
      payload: {
        id: day.id,
        lastModifiedAt: new Date().toISOString(),
      },
    })

    setShowArchiveDialog(false)
  }

  return (
    <section className="w-80 shrink-0 rounded-2xl border border-slate-200 bg-slate-100 p-4">
      <div className="mb-4">
        {isEditing ? (
          <InlineEditor
            value={day.title}
            label="Day name"
            onSave={handleRename}
            onCancel={() => setIsEditing(false)}
          />
        ) : (
          <h2 className="text-lg font-bold text-slate-900">{day.title}</h2>
        )}

        <p className="mt-1 text-sm text-slate-600">
          {day.activities.length} {day.activities.length === 1 ? 'activity' : 'activities'}
        </p>

        {!isUnscheduled && !isEditing && (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              aria-label={`Rename ${day.title}`}
              onClick={() => setIsEditing(true)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-200"
            >
              Rename
            </button>

            <button
              type="button"
              aria-label={`Archive ${day.title}`}
              onClick={() => setShowArchiveDialog(true)}
              className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm text-red-700 hover:bg-red-50"
            >
              Archive
            </button>
          </div>
        )}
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

      {showArchiveDialog && (
        <ConfirmDialog
          title="Archive Day"
          message={`Are you sure you want to archive "${day.title}"? Its activities will be preserved.`}
          confirmLabel="Archive"
          onConfirm={handleArchive}
          onCancel={() => setShowArchiveDialog(false)}
        />
      )}
    </section>
  )
}
