import { beforeEach, describe, expect, it } from 'vitest'

import { filterActivities } from '../../utils/filterActivities'
import { initialState } from '../../context/initialState'

function getIds(activities) {
  return activities.map((activity) => activity.id)
}

describe('filterActivities', () => {
  let activities

  beforeEach(() => {
    activities = structuredClone(initialState.trip.days.flatMap((day) => day.activities))
  })

  // SEARCH FILTERING

  describe('Search filtering', () => {
    it('returns all activities when the search query is empty', () => {
      expect(filterActivities(activities, '', [])).toEqual(activities)
    })

    it('returns all activities for a whitespace-only query', () => {
      expect(filterActivities(activities, '   ', [])).toEqual(activities)
    })

    it('finds an activity by its exact title', () => {
      const result = filterActivities(activities, 'Nile Cruise', [])

      expect(getIds(result)).toEqual(['activity-1'])
    })

    it('supports partial title matching', () => {
      const result = filterActivities(activities, 'Pyramid', [])

      expect(getIds(result)).toEqual(['activity-4'])
    })

    it('searches inside activity notes', () => {
      const result = filterActivities(activities, 'sunset', [])

      expect(getIds(result)).toEqual(['activity-1'])
    })

    it('supports case-insensitive title searching', () => {
      const result = filterActivities(activities, 'NILE CRUISE', [])

      expect(getIds(result)).toEqual(['activity-1'])
    })

    it('supports case-insensitive notes searching', () => {
      const result = filterActivities(activities, 'EGYPTIAN', [])

      expect(getIds(result)).toEqual(['activity-5'])
    })

    it('removes leading and trailing query whitespace', () => {
      const result = filterActivities(activities, '   Nile Cruise   ', [])

      expect(getIds(result)).toEqual(['activity-1'])
    })

    it('returns multiple matching activities', () => {
      const result = filterActivities(activities, 'hotel', [])

      expect(getIds(result)).toEqual(['activity-2', 'activity-3'])
    })

    it('returns an empty array when no activity matches', () => {
      expect(filterActivities(activities, 'nonexistent activity', [])).toEqual([])
    })

    it('handles activities with empty notes', () => {
      activities[0].notes = ''

      const result = filterActivities(activities, 'Nile Cruise', [])

      expect(getIds(result)).toEqual(['activity-1'])
    })

    it('handles activities with null notes', () => {
      activities[0].notes = null

      const result = filterActivities(activities, 'Nile Cruise', [])

      expect(getIds(result)).toEqual(['activity-1'])
    })

    it('handles activities with undefined notes', () => {
      activities[0].notes = undefined

      const result = filterActivities(activities, 'Nile Cruise', [])

      expect(getIds(result)).toEqual(['activity-1'])
    })
  })

  // CATEGORY FILTERING

  describe('Category filtering', () => {
    it('returns all activities when no categories are selected', () => {
      expect(filterActivities(activities, '', [])).toHaveLength(5)
    })

    it.each([
      ['Transit', ['activity-2']],
      ['Food', ['activity-5']],
      ['Sightseeing', ['activity-1', 'activity-4']],
      ['Hotel', ['activity-3']],
    ])('filters activities by the %s category', (tag, expected) => {
      const result = filterActivities(activities, '', [tag])

      expect(getIds(result)).toEqual(expected)
    })

    it('uses OR logic when multiple categories are selected', () => {
      const result = filterActivities(activities, '', ['Transit', 'Hotel'])

      expect(getIds(result)).toEqual(['activity-2', 'activity-3'])
    })

    it('returns all matching activities across multiple categories', () => {
      const result = filterActivities(activities, '', ['Sightseeing', 'Food'])

      expect(getIds(result)).toEqual(['activity-1', 'activity-4', 'activity-5'])
    })

    it('returns all activities when all categories are selected', () => {
      const result = filterActivities(activities, '', ['Transit', 'Food', 'Sightseeing', 'Hotel'])

      expect(result).toEqual(activities)
    })

    it('does not duplicate activities matching multiple categories', () => {
      activities[0].tags = ['Sightseeing', 'Food']

      const result = filterActivities(activities, '', ['Sightseeing', 'Food'])

      expect(getIds(result)).toEqual(['activity-1', 'activity-4', 'activity-5'])

      expect(result).toHaveLength(3)
    })

    it('returns no results for unsupported categories', () => {
      expect(filterActivities(activities, '', ['Unknown'])).toEqual([])
    })

    it('handles duplicate selected tags without duplicating results', () => {
      const result = filterActivities(activities, '', ['Hotel', 'Hotel'])

      expect(getIds(result)).toEqual(['activity-3'])
    })

    it('handles activities without category tags', () => {
      activities[0].tags = []

      const result = filterActivities(activities, '', ['Sightseeing'])

      expect(getIds(result)).toEqual(['activity-4'])
    })
  })

  // COMBINED SEARCH AND CATEGORY FILTERING

  describe('Combined search and category filtering', () => {
    it('uses AND logic between search and category filters', () => {
      const result = filterActivities(activities, 'hotel', ['Hotel'])

      expect(getIds(result)).toEqual(['activity-3'])
    })

    it('excludes search matches that do not match the category', () => {
      const result = filterActivities(activities, 'hotel', ['Transit'])

      expect(getIds(result)).toEqual(['activity-2'])
    })

    it('excludes category matches that do not match the search', () => {
      const result = filterActivities(activities, 'Nile', ['Sightseeing'])

      expect(getIds(result)).toEqual(['activity-1'])
    })

    it('supports search combined with multiple categories', () => {
      const result = filterActivities(activities, 'hotel', ['Transit', 'Hotel'])

      expect(getIds(result)).toEqual(['activity-2', 'activity-3'])
    })

    it('returns no results when search and category filters conflict', () => {
      const result = filterActivities(activities, 'Nile Cruise', ['Food'])

      expect(result).toEqual([])
    })

    it('supports normalized search with category filtering', () => {
      const result = filterActivities(activities, '   NILE CRUISE   ', ['Sightseeing'])

      expect(getIds(result)).toEqual(['activity-1'])
    })

    it('returns the correct category results for an empty query', () => {
      const result = filterActivities(activities, '', ['Hotel'])

      expect(getIds(result)).toEqual(['activity-3'])
    })
  })

  // EDGE CASES AND IMMUTABILITY

  describe('Edge cases and immutability', () => {
    it('handles an empty activity list without filters', () => {
      expect(filterActivities([], '', [])).toEqual([])
    })

    it('handles an empty activity list with search and filters', () => {
      expect(filterActivities([], 'hotel', ['Hotel'])).toEqual([])
    })

    it('does not mutate the original activities', () => {
      const original = structuredClone(activities)

      filterActivities(activities, 'hotel', ['Hotel'])

      expect(activities).toEqual(original)
    })

    it('does not mutate the selected category tags', () => {
      const selectedTags = ['Hotel', 'Transit']
      const original = [...selectedTags]

      filterActivities(activities, 'hotel', selectedTags)

      expect(selectedTags).toEqual(original)
    })

    it('preserves the original order of matching activities', () => {
      const result = filterActivities(activities, '', ['Hotel', 'Sightseeing', 'Transit'])

      expect(getIds(result)).toEqual(['activity-1', 'activity-2', 'activity-3', 'activity-4'])
    })

    it('returns a new array without cloning activity objects', () => {
      const result = filterActivities(activities, '', [])

      expect(result).not.toBe(activities)
      expect(result[0]).toBe(activities[0])
    })
  })
})
