// Fixed mock exchange rates for currency display
// All original trip amounts are stored in EGP

const EXCHANGE_RATES = {
  EGP: 1,
  USD: 50,
  EUR: 55,
}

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

export function convertCurrency(amount, currency = 'EGP') {
  const rate = Object.hasOwn(EXCHANGE_RATES, currency)
    ? EXCHANGE_RATES[currency]
    : EXCHANGE_RATES.EGP

  return amount / rate
}

export function formatMoney(amount, currency = 'EGP') {
  const supportedCurrency = Object.hasOwn(EXCHANGE_RATES, currency) ? currency : 'EGP'

  const convertedAmount = convertCurrency(amount, supportedCurrency)

  return `${convertedAmount.toLocaleString('en-US', {
    maximumFractionDigits: 2,
  })} ${supportedCurrency}`
}
