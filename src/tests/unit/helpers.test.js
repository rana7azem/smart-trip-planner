import { describe, expect, it } from 'vitest'

import {
  calculateDayTotals,
  calculateTripTotals,
  formatDuration,
  convertCurrency,
  formatMoney,
} from '../../utils/helpers'

import { initialState } from '../../context/initialState'

describe('Helper functions', () => {
  // CALCULATE DAY TOTALS

  describe('calculateDayTotals', () => {
    it('calculates the total cost, duration and activity count', () => {
      const activities = [
        { cost: 350, duration: 60 },
        { cost: 1500, duration: 30 },
      ]

      expect(calculateDayTotals(activities)).toEqual({
        cost: 1850,
        duration: 90,
        count: 2,
      })
    })

    it('returns zero totals for an empty activity list', () => {
      expect(calculateDayTotals([])).toEqual({
        cost: 0,
        duration: 0,
        count: 0,
      })
    })

    it('calculates totals for a single activity', () => {
      expect(calculateDayTotals([{ cost: 600, duration: 90 }])).toEqual({
        cost: 600,
        duration: 90,
        count: 1,
      })
    })

    it('supports activities with zero cost', () => {
      expect(calculateDayTotals([{ cost: 0, duration: 30 }])).toEqual({
        cost: 0,
        duration: 30,
        count: 1,
      })
    })

    it('supports decimal activity costs', () => {
      const activities = [
        { cost: 100.25, duration: 30 },
        { cost: 200.5, duration: 60 },
      ]

      expect(calculateDayTotals(activities)).toEqual({
        cost: 300.75,
        duration: 90,
        count: 2,
      })
    })

    it('does not mutate the original activities', () => {
      const activities = structuredClone(initialState.trip.days[1].activities)

      const original = structuredClone(activities)

      calculateDayTotals(activities)

      expect(activities).toEqual(original)
    })
  })

  // CALCULATE TRIP TOTALS

  describe('calculateTripTotals', () => {
    it('calculates totals across all active days', () => {
      expect(calculateTripTotals(initialState.trip.days)).toEqual({
        cost: 3400,
        duration: 420,
        count: 5,
      })
    })

    it('includes activities from Unscheduled Ideas', () => {
      const unscheduledDay = initialState.trip.days[0]

      expect(calculateTripTotals([unscheduledDay])).toEqual({
        cost: 600,
        duration: 90,
        count: 1,
      })
    })

    it('excludes archived days from trip totals', () => {
      const days = structuredClone(initialState.trip.days)

      days[1].archived = true

      expect(calculateTripTotals(days)).toEqual({
        cost: 1550,
        duration: 330,
        count: 3,
      })
    })

    it('returns zero totals when there are no days', () => {
      expect(calculateTripTotals([])).toEqual({
        cost: 0,
        duration: 0,
        count: 0,
      })
    })

    it('returns zero totals when all days are archived', () => {
      const days = initialState.trip.days.map((day) => ({
        ...day,
        archived: true,
      }))

      expect(calculateTripTotals(days)).toEqual({
        cost: 0,
        duration: 0,
        count: 0,
      })
    })

    it('handles active days without activities', () => {
      expect(
        calculateTripTotals([
          {
            id: 'empty-day',
            archived: false,
            activities: [],
          },
        ])
      ).toEqual({
        cost: 0,
        duration: 0,
        count: 0,
      })
    })

    it('does not mutate the original trip days', () => {
      const days = structuredClone(initialState.trip.days)
      const original = structuredClone(days)

      calculateTripTotals(days)

      expect(days).toEqual(original)
    })
  })

  // FORMAT DURATION

  describe('formatDuration', () => {
    it.each([
      [0, '0 min'],
      [1, '1 min'],
      [30, '30 min'],
      [59, '59 min'],
      [60, '1 hr'],
      [61, '1 hr 1 min'],
      [90, '1 hr 30 min'],
      [120, '2 hr'],
      [150, '2 hr 30 min'],
      [720, '12 hr'],
      [721, '12 hr 1 min'],
      [1440, '24 hr'],
    ])('formats %i minutes as "%s"', (minutes, expected) => {
      expect(formatDuration(minutes)).toBe(expected)
    })
  })

  // CONVERT CURRENCY

  describe('convertCurrency', () => {
    it('uses EGP as the default currency', () => {
      expect(convertCurrency(5000)).toBe(5000)
    })

    it('preserves amounts displayed in EGP', () => {
      expect(convertCurrency(5000, 'EGP')).toBe(5000)
    })

    it('converts EGP to USD using the fixed mock rate', () => {
      expect(convertCurrency(5000, 'USD')).toBe(100)
    })

    it('converts EGP to EUR using the fixed mock rate', () => {
      expect(convertCurrency(5500, 'EUR')).toBe(100)
    })

    it('supports zero currency amounts', () => {
      expect(convertCurrency(0, 'USD')).toBe(0)
    })

    it('supports decimal currency values', () => {
      expect(convertCurrency(125, 'USD')).toBe(2.5)
    })

    it('supports negative amounts for exceeded budgets', () => {
      expect(convertCurrency(-500, 'USD')).toBe(-10)
    })

    it('falls back to EGP for unsupported currencies', () => {
      expect(convertCurrency(5000, 'GBP')).toBe(5000)
    })

    it('rejects inherited object properties as currency names', () => {
      expect(convertCurrency(5000, 'toString')).toBe(5000)
    })
  })

  // FORMAT MONEY

  describe('formatMoney', () => {
    it('formats EGP amounts with thousands separators', () => {
      expect(formatMoney(5000, 'EGP')).toBe('5,000 EGP')
    })

    it('uses EGP when no currency is provided', () => {
      expect(formatMoney(2500)).toBe('2,500 EGP')
    })

    it('formats converted USD amounts', () => {
      expect(formatMoney(5000, 'USD')).toBe('100 USD')
    })

    it('formats converted EUR amounts', () => {
      expect(formatMoney(5500, 'EUR')).toBe('100 EUR')
    })

    it('formats zero amounts', () => {
      expect(formatMoney(0, 'EGP')).toBe('0 EGP')
    })

    it('formats decimal amounts', () => {
      expect(formatMoney(1250.5, 'EGP')).toBe('1,250.5 EGP')
    })

    it('rounds displayed amounts to two decimal places', () => {
      expect(formatMoney(100.126, 'EGP')).toBe('100.13 EGP')
    })

    it('rounds converted currency amounts correctly', () => {
      expect(formatMoney(1000, 'EUR')).toBe('18.18 EUR')
    })

    it('formats negative amounts correctly', () => {
      expect(formatMoney(-1500, 'EGP')).toBe('-1,500 EGP')
    })

    it('falls back to EGP for unsupported currencies', () => {
      expect(formatMoney(5000, 'GBP')).toBe('5,000 EGP')
    })

    it('handles inherited object properties safely', () => {
      expect(formatMoney(5000, 'constructor')).toBe('5,000 EGP')
    })
  })
})
