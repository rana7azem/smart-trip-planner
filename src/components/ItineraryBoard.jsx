import { useMemo } from 'react'
import { useTrip } from '../context/TripContext'
import { filterActivities } from '../utils/filterActivities'
import DayColumn from './DayColumn'
import UndoRedoControls from './UndoRedoControls'

export default function ItineraryBoard({ query = '', tags = [] }) {
  const { state } = useTrip()

  // Get all non-archived days
  const activeDays = useMemo(
    () => state.trip.days.filter((day) => !day.archived),
    [state.trip.days]
  )

  // Apply search and category filters
  const filteredDays = useMemo(
    () =>
      activeDays.map((day) => ({
        day,
        visibleActivities: filterActivities(day.activities, query, tags),
      })),
    [activeDays, query, tags]
  )

  // Count all activities
  const totalActivities = activeDays.reduce((total, day) => total + day.activities.length, 0)

  // Count matching activities
  const visibleCount = filteredDays.reduce(
    (total, item) => total + item.visibleActivities.length,
    0
  )

  return (
    <section aria-label="Trip itinerary">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-slate-600 dark:text-slate-300">
          Showing {visibleCount} of {totalActivities} activities
        </p>

        <UndoRedoControls />
      </div>

      <div className="flex items-start gap-5 overflow-x-auto pb-6">
        {filteredDays.map(({ day, visibleActivities }) => (
          <DayColumn key={day.id} day={day} visibleActivities={visibleActivities} />
        ))}
      </div>
    </section>
  )
}
