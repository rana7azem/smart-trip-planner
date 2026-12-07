import { useMemo, useState } from 'react'
import { useTrip } from '../context/TripContext'
import ActivityCard from './ActivityCard'
import InlineEditor from './InlineEditor'
import ConfirmDialog from './ConfirmDialog'
import ActivityDetailModal from './ActivityDetailModal'
import { calculateDayTotals, formatMoney, formatDuration } from '../utils/helpers'

export default function DayColumn({ day, visibleActivities = day.activities }) {
  const { dispatch } = useTrip()

  const [isEditing, setIsEditing] = useState(false)
  const [showArchiveDialog, setShowArchiveDialog] = useState(false)
  const [activityModal, setActivityModal] = useState(null)
  const [activityToDelete, setActivityToDelete] = useState(null)

  const isUnscheduled = day.id === 'day-0'

  // Calculate totals using all original activities
  const totals = useMemo(() => calculateDayTotals(day.activities), [day.activities])

  const isOverpacked = !isUnscheduled && totals.duration > 720

  // Rename a day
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

  // Archive a day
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

  // Add or update an activity
  function handleSaveActivity(values) {
    const lastModifiedAt = new Date().toISOString()

    if (activityModal.mode === 'add') {
      dispatch({
        type: 'ADD_ACTIVITY',
        payload: {
          dayId: day.id,
          activity: {
            ...values,
            id: crypto.randomUUID(),
            version: 1,
            lastModifiedAt,
          },
        },
      })
    } else if (activityModal.mode === 'edit') {
      dispatch({
        type: 'UPDATE_ACTIVITY',
        payload: {
          dayId: day.id,
          activityId: activityModal.activity.id,
          updates: values,
          lastModifiedAt,
        },
      })
    }

    setActivityModal(null)
  }

  // Delete an activity
  function handleDeleteActivity() {
    dispatch({
      type: 'DELETE_ACTIVITY',
      payload: {
        dayId: day.id,
        activityId: activityToDelete.id,
        lastModifiedAt: new Date().toISOString(),
      },
    })

    setActivityToDelete(null)
  }

  return (
    <section className="w-80 shrink-0 rounded-2xl border border-slate-200 bg-slate-100 p-4">
      <div className="mb-4">
        {/* Day title */}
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

        {/* Total and matching activity counts */}
        <p className="mt-1 text-sm text-slate-600">
          {day.activities.length} {day.activities.length === 1 ? 'activity' : 'activities'}
          {visibleActivities.length !== day.activities.length &&
            ` · ${visibleActivities.length} matching`}
        </p>

        {/* Day totals */}
        <div className="mt-3 space-y-2 rounded-lg bg-white p-3">
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Total Duration</span>

            <span className="font-medium text-slate-900">{formatDuration(totals.duration)}</span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Total Cost</span>

            <span className="font-semibold text-teal-700">{formatMoney(totals.cost)}</span>
          </div>
        </div>

        {/* Overpacked day warning */}
        {isOverpacked && (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-red-100 p-3 text-sm font-semibold text-red-800"
          >
            ⚠ Overpacked Day — More than 12 hours.
          </p>
        )}

        {/* Day management buttons */}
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

      {/* Display matching activities only */}
      <div className="space-y-3">
        {visibleActivities.map((activity) => (
          <ActivityCard
            key={activity.id}
            activity={activity}
            onView={() =>
              setActivityModal({
                mode: 'view',
                activity,
              })
            }
            onEdit={() =>
              setActivityModal({
                mode: 'edit',
                activity,
              })
            }
            onDelete={() => setActivityToDelete(activity)}
          />
        ))}

        {/* Empty and no-results states */}
        {visibleActivities.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-400 p-6 text-center text-sm text-slate-600">
            {day.activities.length === 0 ? (
              <p>No activities yet.</p>
            ) : (
              <>
                <p className="font-medium">No matching activities.</p>

                <p className="mt-1 text-xs">Try changing your search or filters.</p>
              </>
            )}
          </div>
        )}

        {/* Add activity button */}
        <button
          type="button"
          aria-label={`Add activity to ${day.title}`}
          onClick={() => setActivityModal({ mode: 'add' })}
          className="w-full rounded-xl border border-dashed border-teal-600 py-3 text-sm font-medium text-teal-700 hover:bg-teal-50"
        >
          + Add Activity
        </button>
      </div>

      {/* Archive confirmation */}
      {showArchiveDialog && (
        <ConfirmDialog
          title="Archive Day"
          message={`Are you sure you want to archive "${day.title}"? Its activities will be preserved.`}
          confirmLabel="Archive"
          onConfirm={handleArchive}
          onCancel={() => setShowArchiveDialog(false)}
        />
      )}

      {/* Activity details modal */}
      {activityModal && (
        <ActivityDetailModal
          mode={activityModal.mode}
          activity={activityModal.activity}
          onSave={handleSaveActivity}
          onClose={() => setActivityModal(null)}
        />
      )}

      {/* Delete activity confirmation */}
      {activityToDelete && (
        <ConfirmDialog
          title="Delete Activity"
          message={`Are you sure you want to delete "${activityToDelete.title}"?`}
          confirmLabel="Delete"
          onConfirm={handleDeleteActivity}
          onCancel={() => setActivityToDelete(null)}
        />
      )}
    </section>
  )
}
