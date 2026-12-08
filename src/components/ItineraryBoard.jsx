import { memo, useMemo } from 'react'
import { useTrip } from '../context/TripContext'
import { filterActivities } from '../utils/filterActivities'
import DayColumn from './DayColumn'
import UndoRedoControls from './UndoRedoControls'

const EMPTY_TAGS = []

function ItineraryBoard({ query = '', tags = EMPTY_TAGS }) {
  const { state } = useTrip()

  // Get all non-archived days
  const activeDays = useMemo(
    () => state.trip.days.filter((day) => !day.archived),
    [state.trip.days]
  )

  // Check whether search or category filters are active
  const hasActiveFilters = query.trim() !== '' || tags.length > 0

  // Apply filters only when necessary
  const filteredDays = useMemo(
    () =>
      activeDays.map((day) => ({
        day,
        visibleActivities: hasActiveFilters
          ? filterActivities(day.activities, query, tags)
          : day.activities,
      })),
    [activeDays, query, tags, hasActiveFilters]
  )

  // Memoize the total number of activities
  const totalActivities = useMemo(
    () => activeDays.reduce((total, day) => total + day.activities.length, 0),
    [activeDays]
  )

  // Memoize the number of matching activities
  const visibleCount = useMemo(() => {
    if (!hasActiveFilters) {
      return totalActivities
    }

    return filteredDays.reduce((total, item) => total + item.visibleActivities.length, 0)
  }, [filteredDays, hasActiveFilters, totalActivities])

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

export default memo(ItineraryBoard)
