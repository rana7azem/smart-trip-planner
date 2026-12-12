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
    <section aria-label="Trip itinerary" className="w-full min-w-0">
      {/* Activity count and history controls */}
      <div className="mb-4 flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="break-words text-sm text-slate-600 dark:text-slate-300"
        >
          Showing {visibleCount} of {totalActivities} activities
        </p>

        <UndoRedoControls />
      </div>

      {/* Horizontal scrolling guidance */}
      <p
        id="itinerary-scroll-hint"
        className="mb-3 hidden text-xs text-slate-600 sm:block dark:text-slate-400"
      >
        Scroll horizontally to explore all itinerary days.
      </p>

      {/* Responsive itinerary board */}
      <div
        role="region"
        aria-label="Itinerary day columns"
        aria-describedby="itinerary-scroll-hint"
        tabIndex={0}
        className="flex w-full min-w-0 max-w-full flex-col items-stretch gap-4 rounded-xl pb-4 focus-visible:outline-2 focus-visible:outline-teal-600 sm:flex-row sm:items-start sm:gap-5 sm:overflow-x-auto sm:px-1 sm:pb-6 dark:focus-visible:outline-teal-400"
      >
        {filteredDays.map(({ day, visibleActivities }) => (
          <DayColumn key={day.id} day={day} visibleActivities={visibleActivities} />
        ))}
      </div>
    </section>
  )
}

export default memo(ItineraryBoard)
