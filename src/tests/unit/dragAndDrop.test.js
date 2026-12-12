import { describe, expect, it, vi } from 'vitest'

import {
  startActivityDrag,
  allowActivityDrop,
  getDraggedActivity,
  calculateDropIndex,
} from '../../utils/dragAndDrop'

const DRAG_DATA_TYPE = 'application/x-tripwise-activity'

function createDragEvent({ types = [DRAG_DATA_TYPE], rawData = '' } = {}) {
  return {
    preventDefault: vi.fn(),
    dataTransfer: {
      types,
      effectAllowed: 'none',
      dropEffect: 'none',
      setData: vi.fn(),
      getData: vi.fn().mockReturnValue(rawData),
    },
  }
}

function createActivities() {
  return [
    { id: 'activity-1', title: 'Airport Transfer' },
    { id: 'activity-2', title: 'Hotel Check-in' },
    { id: 'activity-3', title: 'Visit the Pyramids' },
    { id: 'activity-4', title: 'Lunch in Giza' },
  ]
}

describe('Drag and drop utilities', () => {
  // START ACTIVITY DRAG

  describe('startActivityDrag', () => {
    it('sets the allowed drag effect to move', () => {
      const event = createDragEvent()

      startActivityDrag(event, 'activity-1', 'day-1')

      expect(event.dataTransfer.effectAllowed).toBe('move')
    })

    it('stores activity information using the correct data type', () => {
      const event = createDragEvent()

      startActivityDrag(event, 'activity-1', 'day-1')

      expect(event.dataTransfer.setData).toHaveBeenCalledWith(
        DRAG_DATA_TYPE,
        JSON.stringify({
          activityId: 'activity-1',
          sourceDayId: 'day-1',
        })
      )
    })

    it('supports dragging activities from Unscheduled Ideas', () => {
      const event = createDragEvent()

      startActivityDrag(event, 'activity-1', 'day-0')

      expect(event.dataTransfer.setData).toHaveBeenCalledWith(
        DRAG_DATA_TYPE,
        JSON.stringify({
          activityId: 'activity-1',
          sourceDayId: 'day-0',
        })
      )
    })

    it('stores drag data exactly once', () => {
      const event = createDragEvent()

      startActivityDrag(event, 'activity-2', 'day-2')

      expect(event.dataTransfer.setData).toHaveBeenCalledTimes(1)
    })
  })

  // ALLOW ACTIVITY DROP

  describe('allowActivityDrop', () => {
    it('allows a valid Tripwise activity drop', () => {
      const event = createDragEvent()

      allowActivityDrop(event)

      expect(event.preventDefault).toHaveBeenCalledTimes(1)
    })

    it('sets the drop effect to move', () => {
      const event = createDragEvent()

      allowActivityDrop(event)

      expect(event.dataTransfer.dropEffect).toBe('move')
    })

    it('rejects unsupported drag data types', () => {
      const event = createDragEvent({
        types: ['text/plain'],
      })

      allowActivityDrop(event)

      expect(event.preventDefault).not.toHaveBeenCalled()
      expect(event.dataTransfer.dropEffect).toBe('none')
    })

    it('rejects external file drops', () => {
      const event = createDragEvent({
        types: ['Files'],
      })

      allowActivityDrop(event)

      expect(event.preventDefault).not.toHaveBeenCalled()
    })

    it('rejects drops without any data types', () => {
      const event = createDragEvent({
        types: [],
      })

      allowActivityDrop(event)

      expect(event.preventDefault).not.toHaveBeenCalled()
      expect(event.dataTransfer.dropEffect).toBe('none')
    })

    it('accepts the correct drag type alongside other types', () => {
      const event = createDragEvent({
        types: ['text/plain', DRAG_DATA_TYPE],
      })

      allowActivityDrop(event)

      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(event.dataTransfer.dropEffect).toBe('move')
    })
  })

  // GET DRAGGED ACTIVITY

  describe('getDraggedActivity', () => {
    it('parses valid activity drag data', () => {
      const dragData = {
        activityId: 'activity-1',
        sourceDayId: 'day-1',
      }

      const event = createDragEvent({
        rawData: JSON.stringify(dragData),
      })

      expect(getDraggedActivity(event)).toEqual(dragData)
    })

    it('reads the correct custom drag data type', () => {
      const event = createDragEvent()

      getDraggedActivity(event)

      expect(event.dataTransfer.getData).toHaveBeenCalledWith(DRAG_DATA_TYPE)
    })

    it.each([
      ['empty string', ''],
      ['invalid JSON', '{invalid-json'],
      ['null', 'null'],
      ['empty object', '{}'],
      ['empty array', '[]'],
      ['numeric value', '123'],
      ['boolean value', 'true'],
      ['string value', '"activity-1"'],
      ['missing activity ID', JSON.stringify({ sourceDayId: 'day-1' })],
      ['missing source day ID', JSON.stringify({ activityId: 'activity-1' })],
      [
        'numeric activity ID',
        JSON.stringify({
          activityId: 123,
          sourceDayId: 'day-1',
        }),
      ],
      [
        'numeric source day ID',
        JSON.stringify({
          activityId: 'activity-1',
          sourceDayId: 123,
        }),
      ],
      [
        'null activity ID',
        JSON.stringify({
          activityId: null,
          sourceDayId: 'day-1',
        }),
      ],
      [
        'null source day ID',
        JSON.stringify({
          activityId: 'activity-1',
          sourceDayId: null,
        }),
      ],
    ])('returns null for %s', (_, rawData) => {
      const event = createDragEvent({ rawData })

      expect(getDraggedActivity(event)).toBeNull()
    })

    it('handles errors thrown while reading drag data', () => {
      const event = createDragEvent()

      event.dataTransfer.getData.mockImplementation(() => {
        throw new Error('Unable to read drag data')
      })

      expect(getDraggedActivity(event)).toBeNull()
    })

    it('handles a missing dataTransfer object safely', () => {
      expect(getDraggedActivity({})).toBeNull()
    })
  })

  // CALCULATE DROP INDEX

  describe('calculateDropIndex', () => {
    it('inserts an external activity before the first activity', () => {
      expect(calculateDropIndex(createActivities(), 'external-activity', 'activity-1')).toBe(0)
    })

    it('inserts an external activity before a middle activity', () => {
      expect(calculateDropIndex(createActivities(), 'external-activity', 'activity-3')).toBe(2)
    })

    it('inserts an external activity after the first activity', () => {
      expect(calculateDropIndex(createActivities(), 'external-activity', 'activity-1', true)).toBe(
        1
      )
    })

    it('inserts an external activity after the last activity', () => {
      expect(calculateDropIndex(createActivities(), 'external-activity', 'activity-4', true)).toBe(
        4
      )
    })

    it('calculates the correct index when moving forward within a day', () => {
      expect(calculateDropIndex(createActivities(), 'activity-1', 'activity-3')).toBe(1)
    })

    it('calculates the correct index when moving backward within a day', () => {
      expect(calculateDropIndex(createActivities(), 'activity-4', 'activity-2')).toBe(1)
    })

    it('calculates the correct index when moving after another activity', () => {
      expect(calculateDropIndex(createActivities(), 'activity-1', 'activity-3', true)).toBe(2)
    })

    it('supports moving an activity to the beginning', () => {
      expect(calculateDropIndex(createActivities(), 'activity-4', 'activity-1')).toBe(0)
    })

    it('supports moving an activity to the end', () => {
      expect(calculateDropIndex(createActivities(), 'activity-1', 'activity-4', true)).toBe(3)
    })

    it('appends an external activity when no target is provided', () => {
      expect(calculateDropIndex(createActivities(), 'external-activity', undefined)).toBe(4)
    })

    it('appends an existing activity when no target is provided', () => {
      expect(calculateDropIndex(createActivities(), 'activity-1', undefined)).toBe(3)
    })

    it('appends the activity when the target ID is invalid', () => {
      expect(calculateDropIndex(createActivities(), 'activity-1', 'invalid-target')).toBe(3)
    })

    it('returns zero when dropping into an empty day', () => {
      expect(calculateDropIndex([], 'activity-1', undefined)).toBe(0)
    })

    it('returns zero for an empty day with an invalid target', () => {
      expect(calculateDropIndex([], 'activity-1', 'invalid-target', true)).toBe(0)
    })

    it('handles a same-activity target by returning the remaining length', () => {
      expect(calculateDropIndex(createActivities(), 'activity-2', 'activity-2')).toBe(3)
    })

    it('handles moving the only activity within a day', () => {
      const activities = [{ id: 'activity-1' }]

      expect(calculateDropIndex(activities, 'activity-1', undefined)).toBe(0)
    })

    it('does not mutate the original activity array', () => {
      const activities = createActivities()
      const original = structuredClone(activities)

      calculateDropIndex(activities, 'activity-1', 'activity-3', true)

      expect(activities).toEqual(original)
    })
  })
})
