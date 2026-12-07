import { useMemo, useState } from 'react'
import { useTrip } from '../context/TripContext'
import { useSettings } from '../context/SettingsContext'
import ActivityCard from './ActivityCard'
import InlineEditor from './InlineEditor'
import ConfirmDialog from './ConfirmDialog'
import ActivityDetailModal from './ActivityDetailModal'

import { calculateDayTotals, formatMoney, formatDuration } from '../utils/helpers'

import { allowActivityDrop, getDraggedActivity, calculateDropIndex } from '../utils/dragAndDrop'

export default function DayColumn({ day, visibleActivities = day.activities }) {
  const { state, dispatch } = useTrip()
  const { currency } = useSettings()

  const [isEditing, setIsEditing] = useState(false)
  const [showArchiveDialog, setShowArchiveDialog] = useState(false)
  const [activityModal, setActivityModal] = useState(null)
  const [activityToDelete, setActivityToDelete] = useState(null)

  const isUnscheduled = day.id === 'day-0'
  const totals = useMemo(() => calculateDayTotals(day.activities), [day.activities])

  const isOverpacked = !isUnscheduled && totals.duration > 720

  const activeDays = state.trip.days.filter((item) => !item.archived)

  const dayIndex = activeDays.findIndex((item) => item.id === day.id)

  const previousDay = activeDays[dayIndex - 1]
  const nextDay = activeDays[dayIndex + 1]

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

  function moveActivity(activityId, sourceDayId, targetDayId, targetIndex) {
    dispatch({
      type: 'MOVE_ACTIVITY',
      payload: {
        activityId,
        sourceDayId,
        targetDayId,
        targetIndex,
        lastModifiedAt: new Date().toISOString(),
      },
    })
  }

  function handleColumnDrop(event) {
    event.preventDefault()
    event.stopPropagation()

    const dragged = getDraggedActivity(event)

    if (!dragged) return

    moveActivity(dragged.activityId, dragged.sourceDayId, day.id)
  }

  function handleActivityDrop(event, targetActivityId) {
    event.preventDefault()
    event.stopPropagation()

    const dragged = getDraggedActivity(event)

    if (!dragged) return

    if (dragged.activityId === targetActivityId) return

    const rect = event.currentTarget.getBoundingClientRect()

    const insertAfter = event.clientY > rect.top + rect.height / 2

    const targetIndex = calculateDropIndex(
      day.activities,
      dragged.activityId,
      targetActivityId,
      insertAfter
    )

    moveActivity(dragged.activityId, dragged.sourceDayId, day.id, targetIndex)
  }

  return (
    <section
      className="day-column w-80 shrink-0 rounded-2xl border border-slate-200 bg-slate-100 p-4 transition-colors dark:border-slate-700 dark:bg-slate-800"
      onDragOver={allowActivityDrop}
      onDrop={handleColumnDrop}
      aria-label={day.title}
    >
      <div className="mb-4">
        {isEditing ? (
          <InlineEditor
            value={day.title}
            label="Day name"
            onSave={handleRename}
            onCancel={() => setIsEditing(false)}
          />
        ) : (
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{day.title}</h2>
        )}

        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {day.activities.length} {day.activities.length === 1 ? 'activity' : 'activities'}
          {visibleActivities.length !== day.activities.length &&
            ` · ${visibleActivities.length} matching`}
        </p>

        <div className="mt-3 space-y-2 rounded-lg bg-white p-3 transition-colors dark:bg-slate-900">
          <div className="flex justify-between text-sm">
            <span className="text-slate-600 dark:text-slate-300">Total Duration</span>

            <span className="font-medium text-slate-900 dark:text-slate-100">
              {formatDuration(totals.duration)}
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-slate-600 dark:text-slate-300">Total Cost</span>

            <span className="font-semibold text-teal-700 dark:text-teal-400">
              {formatMoney(totals.cost, currency)}
            </span>
          </div>
        </div>

        {isOverpacked && (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-red-100 p-3 text-sm font-semibold text-red-800 dark:bg-red-950 dark:text-red-300"
          >
            ⚠ Overpacked Day — More than 12 hours.
          </p>
        )}

        {!isUnscheduled && !isEditing && (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              aria-label={`Rename ${day.title}`}
              onClick={() => setIsEditing(true)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 transition-colors hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Rename
            </button>

            <button
              type="button"
              aria-label={`Archive ${day.title}`}
              onClick={() => setShowArchiveDialog(true)}
              className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm text-red-700 transition-colors hover:bg-red-50 dark:border-red-900 dark:bg-red-950 dark:text-red-300 dark:hover:bg-red-900"
            >
              Archive
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {visibleActivities.map((activity) => {
          const activityIndex = day.activities.findIndex((item) => item.id === activity.id)

          return (
            <div
              key={activity.id}
              className="activity-drop-target"
              onDragOver={allowActivityDrop}
              onDrop={(event) => handleActivityDrop(event, activity.id)}
            >
              <ActivityCard
                activity={activity}
                dayId={day.id}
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
                canMoveUp={activityIndex > 0}
                canMoveDown={activityIndex < day.activities.length - 1}
                canMoveLeft={Boolean(previousDay)}
                canMoveRight={Boolean(nextDay)}
                onMoveUp={() => moveActivity(activity.id, day.id, day.id, activityIndex - 1)}
                onMoveDown={() => moveActivity(activity.id, day.id, day.id, activityIndex + 1)}
                onMoveLeft={() => {
                  if (!previousDay) return

                  moveActivity(activity.id, day.id, previousDay.id)
                }}
                onMoveRight={() => {
                  if (!nextDay) return

                  moveActivity(activity.id, day.id, nextDay.id)
                }}
              />
            </div>
          )
        })}

        {visibleActivities.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-400 p-6 text-center text-sm text-slate-600 dark:border-slate-600 dark:bg-slate-900/50 dark:text-slate-300">
            {day.activities.length === 0 ? (
              <>
                <p>No activities yet.</p>

                <p className="mt-1 text-xs">Drop an activity here.</p>
              </>
            ) : (
              <>
                <p className="font-medium">No matching activities.</p>

                <p className="mt-1 text-xs">Try changing your search or filters.</p>
              </>
            )}
          </div>
        )}

        <button
          type="button"
          aria-label={`Add activity to ${day.title}`}
          onClick={() => setActivityModal({ mode: 'add' })}
          className="w-full rounded-xl border border-dashed border-teal-600 py-3 text-sm font-medium text-teal-700 transition-colors hover:bg-teal-50 dark:border-teal-500 dark:text-teal-400 dark:hover:bg-teal-900/40"
        >
          + Add Activity
        </button>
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

      {activityModal && (
        <ActivityDetailModal
          mode={activityModal.mode}
          activity={activityModal.activity}
          onSave={handleSaveActivity}
          onClose={() => setActivityModal(null)}
        />
      )}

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
