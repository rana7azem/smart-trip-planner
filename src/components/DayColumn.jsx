
import { memo, lazy, Suspense, useCallback, useMemo, useState } from 'react'
import { useTrip } from '../context/TripContext'
import { useSettings } from '../context/SettingsContext'
import ActivityCard from './ActivityCard'
import InlineEditor from './InlineEditor'
import ConfirmDialog from './ConfirmDialog'
import VirtualizedActivityList from './VirtualizedActivityList'

import { calculateDayTotals, formatMoney, formatDuration } from '../utils/helpers'
import { allowActivityDrop, getDraggedActivity, calculateDropIndex } from '../utils/dragAndDrop'

// Lazy load ActivityDetailModal
const ActivityDetailModal = lazy(() => import('./ActivityDetailModal'))

const ActivityItem = memo(function ActivityItem({
  activity,
  dayId,
  activityIndex,
  activityCount,
  previousDayId,
  nextDayId,
  onView,
  onEdit,
  onDelete,
  onMove,
  onDrop,
}) {
  const handleView = useCallback(() => {
    onView(activity)
  }, [onView, activity])

  const handleEdit = useCallback(() => {
    onEdit(activity)
  }, [onEdit, activity])

  const handleDelete = useCallback(() => {
    onDelete(activity)
  }, [onDelete, activity])

  const handleMoveUp = useCallback(() => {
    onMove(activity.id, dayId, dayId, activityIndex - 1)
  }, [onMove, activity.id, dayId, activityIndex])

  const handleMoveDown = useCallback(() => {
    onMove(activity.id, dayId, dayId, activityIndex + 1)
  }, [onMove, activity.id, dayId, activityIndex])

  const handleMoveLeft = useCallback(() => {
    if (!previousDayId) return

    onMove(activity.id, dayId, previousDayId)
  }, [onMove, activity.id, dayId, previousDayId])

  const handleMoveRight = useCallback(() => {
    if (!nextDayId) return

    onMove(activity.id, dayId, nextDayId)
  }, [onMove, activity.id, dayId, nextDayId])

  const handleDrop = useCallback(
    (event) => {
      onDrop(event, activity.id)
    },
    [onDrop, activity.id]
  )

  return (
    <div
      className="activity-drop-target w-full min-w-0"
      onDragOver={allowActivityDrop}
      onDrop={handleDrop}
    >
      <ActivityCard
        activity={activity}
        dayId={dayId}
        onView={handleView}
        onEdit={handleEdit}
        onDelete={handleDelete}
        canMoveUp={activityIndex > 0}
        canMoveDown={activityIndex < activityCount - 1}
        canMoveLeft={Boolean(previousDayId)}
        canMoveRight={Boolean(nextDayId)}
        onMoveUp={handleMoveUp}
        onMoveDown={handleMoveDown}
        onMoveLeft={handleMoveLeft}
        onMoveRight={handleMoveRight}
      />
    </div>
  )
})

function DayColumn({ day, visibleActivities = day.activities }) {
  const { state, dispatch } = useTrip()
  const { currency } = useSettings()

  const [isEditing, setIsEditing] = useState(false)
  const [showArchiveDialog, setShowArchiveDialog] = useState(false)
  const [activityModal, setActivityModal] = useState(null)
  const [activityToDelete, setActivityToDelete] = useState(null)

  const isUnscheduled = day.id === 'day-0'

  const totals = useMemo(() => calculateDayTotals(day.activities), [day.activities])

  const isOverpacked = !isUnscheduled && totals.duration > 720

  const activeDays = useMemo(
    () => state.trip.days.filter((item) => !item.archived),
    [state.trip.days]
  )

  const dayIndex = useMemo(
    () => activeDays.findIndex((item) => item.id === day.id),
    [activeDays, day.id]
  )

  const previousDayId = activeDays[dayIndex - 1]?.id
  const nextDayId = activeDays[dayIndex + 1]?.id

  const activityIndexMap = useMemo(
    () => new Map(day.activities.map((activity, index) => [activity.id, index])),
    [day.activities]
  )

  const handleRename = useCallback(
    (title) => {
      dispatch({
        type: 'RENAME_DAY',
        payload: {
          id: day.id,
          title,
          lastModifiedAt: new Date().toISOString(),
        },
      })

      setIsEditing(false)
    },
    [dispatch, day.id]
  )

  const handleArchive = useCallback(() => {
    dispatch({
      type: 'ARCHIVE_DAY',
      payload: {
        id: day.id,
        lastModifiedAt: new Date().toISOString(),
      },
    })

    setShowArchiveDialog(false)
  }, [dispatch, day.id])

  const handleSaveActivity = useCallback(
    (values) => {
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
    },
    [dispatch, day.id, activityModal]
  )

  const handleDeleteActivity = useCallback(() => {
    dispatch({
      type: 'DELETE_ACTIVITY',
      payload: {
        dayId: day.id,
        activityId: activityToDelete.id,
        lastModifiedAt: new Date().toISOString(),
      },
    })

    setActivityToDelete(null)
  }, [dispatch, day.id, activityToDelete])

  const handleViewActivity = useCallback((activity) => {
    setActivityModal({
      mode: 'view',
      activity,
    })
  }, [])

  const handleEditActivity = useCallback((activity) => {
    setActivityModal({
      mode: 'edit',
      activity,
    })
  }, [])

  const handleRequestDelete = useCallback((activity) => {
    setActivityToDelete(activity)
  }, [])

  const moveActivity = useCallback(
    (activityId, sourceDayId, targetDayId, targetIndex) => {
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
    },
    [dispatch]
  )

  const handleColumnDrop = useCallback(
    (event) => {
      event.preventDefault()
      event.stopPropagation()

      const dragged = getDraggedActivity(event)

      if (!dragged) return

      moveActivity(dragged.activityId, dragged.sourceDayId, day.id)
    },
    [moveActivity, day.id]
  )

  const handleActivityDrop = useCallback(
    (event, targetActivityId) => {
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
    },
    [day.activities, day.id, moveActivity]
  )

  // Stable renderer shared by normal and virtualized activity lists.
  const renderActivity = useCallback(
    (activity) => (
      <ActivityItem
        activity={activity}
        dayId={day.id}
        activityIndex={activityIndexMap.get(activity.id)}
        activityCount={day.activities.length}
        previousDayId={previousDayId}
        nextDayId={nextDayId}
        onView={handleViewActivity}
        onEdit={handleEditActivity}
        onDelete={handleRequestDelete}
        onMove={moveActivity}
        onDrop={handleActivityDrop}
      />
    ),
    [
      day.id,
      day.activities.length,
      activityIndexMap,
      previousDayId,
      nextDayId,
      handleViewActivity,
      handleEditActivity,
      handleRequestDelete,
      moveActivity,
      handleActivityDrop,
    ]
  )

  return (
    <section
      className="day-column w-full min-w-0 shrink-0 rounded-2xl border border-slate-200 bg-slate-100 p-3 transition-colors sm:w-80 sm:p-4 dark:border-slate-700 dark:bg-slate-800"
      onDragOver={allowActivityDrop}
      onDrop={handleColumnDrop}
      aria-label={day.title}
    >
      <div className="mb-4 min-w-0">
        {isEditing ? (
          <InlineEditor
            value={day.title}
            label="Day name"
            onSave={handleRename}
            onCancel={() => setIsEditing(false)}
          />
        ) : (
          <h2 className="break-words text-lg font-bold text-slate-900 dark:text-slate-100">
            {day.title}
          </h2>
        )}

        <p className="mt-1 break-words text-sm text-slate-600 dark:text-slate-400">
          {day.activities.length} {day.activities.length === 1 ? 'activity' : 'activities'}
          {visibleActivities.length !== day.activities.length &&
            ` · ${visibleActivities.length} matching`}
        </p>

        {/* Day totals */}
        <div className="mt-3 min-w-0 space-y-2 rounded-lg bg-white p-3 transition-colors dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 text-sm">
            <span className="text-slate-600 dark:text-slate-300">Total Duration</span>

            <span className="min-w-0 break-words text-right font-medium tabular-nums text-slate-900 dark:text-slate-100">
              {formatDuration(totals.duration)}
            </span>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 text-sm">
            <span className="text-slate-600 dark:text-slate-300">Total Cost</span>

            <span className="min-w-0 break-words text-right font-semibold tabular-nums text-teal-700 dark:text-teal-400">
              {formatMoney(totals.cost, currency)}
            </span>
          </div>
        </div>

        {/* Overpacked day warning */}
        {isOverpacked && (
          <p
            role="alert"
            className="mt-3 break-words rounded-lg bg-red-100 p-3 text-sm font-semibold text-red-800 dark:bg-red-950 dark:text-red-300"
          >
            ⚠ Overpacked Day — More than 12 hours.
          </p>
        )}

        {/* Day management controls */}
        {!isUnscheduled && !isEditing && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-label={`Rename ${day.title}`}
              onClick={() => setIsEditing(true)}
              className="min-h-11 min-w-0 break-words rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Rename
            </button>

            <button
              type="button"
              aria-label={`Archive ${day.title}`}
              onClick={() => setShowArchiveDialog(true)}
              className="min-h-11 min-w-0 break-words rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 dark:border-red-900 dark:bg-red-950 dark:text-red-300 dark:hover:bg-red-900"
            >
              Archive
            </button>
          </div>
        )}
      </div>

      <div className="min-w-0 space-y-3">
        {/* Virtualization is enabled automatically for large activity lists. */}
        {visibleActivities.length > 0 && (
          <VirtualizedActivityList
            activities={visibleActivities}
            renderActivity={renderActivity}
            dayTitle={day.title}
          />
        )}

        {/* Empty and filtered states */}
        {visibleActivities.length === 0 && (
          <div className="min-w-0 break-words rounded-xl border border-dashed border-slate-400 p-4 text-center text-sm text-slate-600 sm:p-6 dark:border-slate-600 dark:bg-slate-900/50 dark:text-slate-300">
            {day.activities.length === 0 ? (
              <>
                <p>No activities yet.</p>

                <p className="mt-1 text-xs">Drop an activity here or use Add Activity.</p>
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
          className="min-h-11 w-full rounded-xl border border-dashed border-teal-600 px-3 py-3 text-sm font-medium text-teal-700 transition-colors hover:bg-teal-50 dark:border-teal-500 dark:text-teal-400 dark:hover:bg-teal-900/40"
        >
          + Add Activity
        </button>
      </div>

      {/* Essential dialogs are eagerly loaded to support offline operations. */}

      {showArchiveDialog && (
        <ConfirmDialog
          title="Archive Day"
          message={`Are you sure you want to archive "${day.title}"? Its activities will be preserved.`}
          confirmLabel="Archive"
          onConfirm={handleArchive}
          onCancel={() => setShowArchiveDialog(false)}
        />
      )}

      {/* Lazy-loaded activity details modal */}
      {activityModal && (
        <Suspense
          fallback={
            <div
              role="status"
              aria-live="polite"
              className="p-4 text-sm text-slate-600 dark:text-slate-300"
            >
              Loading activity details...
            </div>
          }
        >
          <ActivityDetailModal
            mode={activityModal.mode}
            activity={activityModal.activity}
            onSave={handleSaveActivity}
            onClose={() => setActivityModal(null)}
          />
        </Suspense>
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

export default memo(DayColumn)
