export function calculateDayTotals(activities) {
  return activities.reduce(
    (totals, activity) => ({
      cost: totals.cost + activity.cost,
      duration: totals.duration + activity.duration,
      count: totals.count + 1,
    }),
    {
      cost: 0,
      duration: 0,
      count: 0,
    }
  )
}

export function calculateTripTotals(days) {
  return days
    .filter((day) => !day.archived)
    .reduce(
      (totals, day) => {
        const dayTotals = calculateDayTotals(day.activities)

        return {
          cost: totals.cost + dayTotals.cost,
          duration: totals.duration + dayTotals.duration,
          count: totals.count + dayTotals.count,
        }
      },
      {
        cost: 0,
        duration: 0,
        count: 0,
      }
    )
}

export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (hours === 0) {
    return `${remainingMinutes} min`
  }

  if (remainingMinutes === 0) {
    return `${hours} hr`
  }

  return `${hours} hr ${remainingMinutes} min`
}

export function formatMoney(amount, currency = 'EGP') {
  return `${amount.toLocaleString('en-US', {
    maximumFractionDigits: 2,
  })} ${currency}`
}
