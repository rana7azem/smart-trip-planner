import { describe, expect, it } from 'vitest'

import { ACTIVITY_TAGS, validateActivity } from '../../utils/validators'

function createActivity(overrides = {}) {
  return {
    title: 'Visit Cairo Museum',
    notes: 'Explore Egyptian history.',
    duration: 120,
    cost: 500,
    tags: ['Sightseeing'],
    ...overrides,
  }
}

describe('Activity validation', () => {
  // SUPPORTED CATEGORY TAGS

  describe('ACTIVITY_TAGS', () => {
    it('contains all four supported categories', () => {
      expect(ACTIVITY_TAGS).toEqual(['Transit', 'Food', 'Sightseeing', 'Hotel'])
    })

    it('does not contain duplicate categories', () => {
      expect(new Set(ACTIVITY_TAGS).size).toBe(ACTIVITY_TAGS.length)
    })
  })

  // VALID ACTIVITY DATA

  describe('Valid activities', () => {
    it('accepts a valid activity', () => {
      expect(validateActivity(createActivity())).toEqual({})
    })

    it('accepts multiple category tags', () => {
      const activity = createActivity({
        tags: ['Food', 'Sightseeing'],
      })

      expect(validateActivity(activity)).toEqual({})
    })

    it('accepts empty optional notes', () => {
      const activity = createActivity({ notes: '' })

      expect(validateActivity(activity)).toEqual({})
    })

    it('accepts numeric strings from form inputs', () => {
      const activity = createActivity({
        duration: '120',
        cost: '500',
      })

      expect(validateActivity(activity)).toEqual({})
    })
  })

  // TITLE VALIDATION

  describe('Title validation', () => {
    it('rejects an empty title', () => {
      const errors = validateActivity(createActivity({ title: '' }))

      expect(errors.title).toBe('Activity title is required.')
    })

    it('rejects a whitespace-only title', () => {
      const errors = validateActivity(createActivity({ title: '   ' }))

      expect(errors.title).toBe('Activity title is required.')
    })

    it('accepts a one-character title', () => {
      const errors = validateActivity(createActivity({ title: 'A' }))

      expect(errors.title).toBeUndefined()
    })

    it('accepts a title containing exactly 100 characters', () => {
      const errors = validateActivity(createActivity({ title: 'A'.repeat(100) }))

      expect(errors.title).toBeUndefined()
    })

    it('rejects a title containing 101 characters', () => {
      const errors = validateActivity(createActivity({ title: 'A'.repeat(101) }))

      expect(errors.title).toBe('Title cannot exceed 100 characters.')
    })

    it('ignores surrounding whitespace when checking title length', () => {
      const errors = validateActivity(
        createActivity({
          title: `  ${'A'.repeat(100)}  `,
        })
      )

      expect(errors.title).toBeUndefined()
    })
  })

  // DURATION VALIDATION

  describe('Duration validation', () => {
    it.each([
      ['empty string', ''],
      ['zero', 0],
      ['negative number', -30],
      ['decimal number', 30.5],
      ['non-numeric string', 'invalid'],
      ['NaN', NaN],
      ['Infinity', Infinity],
      ['negative Infinity', -Infinity],
      ['whitespace-only string', '   '],
      ['undefined', undefined],
    ])('rejects duration containing %s', (_, duration) => {
      const errors = validateActivity(createActivity({ duration }))

      expect(errors.duration).toBe('Enter a positive whole number of minutes.')
    })

    it.each([1, 30, 60, 720, 721, 1440, '90'])(
      'accepts a positive whole duration of %s',
      (duration) => {
        const errors = validateActivity(createActivity({ duration }))

        expect(errors.duration).toBeUndefined()
      }
    )
  })

  // COST VALIDATION

  describe('Cost validation', () => {
    it.each([
      ['empty string', ''],
      ['negative number', -100],
      ['negative decimal', -0.01],
      ['non-numeric string', 'invalid'],
      ['NaN', NaN],
      ['Infinity', Infinity],
      ['negative Infinity', -Infinity],
      ['undefined', undefined],
    ])('rejects cost containing %s', (_, cost) => {
      const errors = validateActivity(createActivity({ cost }))

      expect(errors.cost).toBe('Cost must be zero or greater.')
    })

    it.each([0, 0.01, 100, 125.5, 1500, '0', '250.75'])(
      'accepts a non-negative cost of %s',
      (cost) => {
        const errors = validateActivity(createActivity({ cost }))

        expect(errors.cost).toBeUndefined()
      }
    )
  })

  // CATEGORY VALIDATION

  describe('Category validation', () => {
    it('rejects an activity without category tags', () => {
      const errors = validateActivity(createActivity({ tags: [] }))

      expect(errors.tags).toBe('Select at least one category.')
    })

    it.each(ACTIVITY_TAGS)('accepts the %s category', (tag) => {
      const errors = validateActivity(createActivity({ tags: [tag] }))

      expect(errors.tags).toBeUndefined()
    })

    it('accepts all supported categories together', () => {
      const errors = validateActivity(
        createActivity({
          tags: [...ACTIVITY_TAGS],
        })
      )

      expect(errors.tags).toBeUndefined()
    })
  })

  // MULTIPLE VALIDATION ERRORS

  describe('Multiple validation errors', () => {
    it('returns all errors when every required field is invalid', () => {
      const errors = validateActivity(
        createActivity({
          title: '',
          duration: '',
          cost: '',
          tags: [],
        })
      )

      expect(errors).toEqual({
        title: 'Activity title is required.',
        duration: 'Enter a positive whole number of minutes.',
        cost: 'Cost must be zero or greater.',
        tags: 'Select at least one category.',
      })
    })

    it('returns errors only for invalid fields', () => {
      const errors = validateActivity(
        createActivity({
          title: '',
          cost: -50,
        })
      )

      expect(errors).toEqual({
        title: 'Activity title is required.',
        cost: 'Cost must be zero or greater.',
      })
    })

    it('does not retain errors between validation calls', () => {
      validateActivity(
        createActivity({
          title: '',
          duration: -1,
        })
      )

      expect(validateActivity(createActivity())).toEqual({})
    })

    it('does not mutate the original activity', () => {
      const activity = createActivity()
      const original = structuredClone(activity)

      validateActivity(activity)

      expect(activity).toEqual(original)
    })
  })
})
