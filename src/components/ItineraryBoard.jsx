import { useTrip } from '../context/TripContext'
import DayColumn from './DayColumn'

export default function ItineraryBoard() {
  const { state } = useTrip()

  const activeDays = state.trip.days.filter((day) => !day.archived)

  return (
    <section aria-label="Trip itinerary" className="flex items-start gap-5 overflow-x-auto pb-6">
      {activeDays.map((day) => (
        <DayColumn key={day.id} day={day} />
      ))}
    </section>
  )
}
