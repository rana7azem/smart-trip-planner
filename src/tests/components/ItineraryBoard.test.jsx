import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import ItineraryBoard from '../../components/ItineraryBoard'
import { useTrip } from '../../context/TripContext'
import { useSettings } from '../../context/SettingsContext'
import { initialState } from '../../context/initialState'

vi.mock('../../context/TripContext', () => ({
  useTrip: vi.fn(),
}))

vi.mock('../../context/SettingsContext', () => ({
  useSettings: vi.fn(),
}))

function renderBoard({
  query = '',
  tags = [],
  customize,
  canUndo = false,
  canRedo = false,
  currency = 'EGP',
} = {}) {
  const state = structuredClone(initialState)
  const dispatch = vi.fn()
  const user = userEvent.setup()

  customize?.(state)

  const contextValue = {
    state,
    dispatch,
    canUndo,
    canRedo,
  }

  vi.mocked(useTrip).mockReturnValue(contextValue)

  vi.mocked(useSettings).mockReturnValue({
    currency,
  })

  const result = render(<ItineraryBoard query={query} tags={tags} />)

  return {
    ...result,
    state,
    dispatch,
    user,
    contextValue,
    board: screen.getByRole('region', {
      name: 'Trip itinerary',
    }),
    columns: screen.getByRole('region', {
      name: 'Itinerary day columns',
    }),
  }
}

function expectActivityCount(visible, total) {
  expect(screen.getByRole('status')).toHaveTextContent(`Showing ${visible} of ${total} activities`)
}

function expectVisibleActivities(titles) {
  const articles = screen.queryAllByRole('article')

  expect(articles).toHaveLength(titles.length)

  const actualTitles = articles.map((article) => within(article).getByRole('heading').textContent)

  expect(actualTitles).toEqual(titles)
}

function getDay(title) {
  return screen.getByRole('region', {
    name: title,
    exact: true,
  })
}

const ALL_ACTIVITIES = [
  'Nile Cruise',
  'Airport Transfer',
  'Hotel Check-in',
  'Visit the Pyramids',
  'Lunch in Giza',
]

describe('ItineraryBoard component', () => {
  describe('Rendering', () => {
    it('renders an accessible itinerary region', () => {
      const { board } = renderBoard()

      expect(board).toHaveAccessibleName('Trip itinerary')
    })

    it('renders the day columns region', () => {
      const { columns } = renderBoard()

      expect(columns).toBeInTheDocument()
    })

    it('renders Unscheduled Ideas', () => {
      renderBoard()

      expect(getDay('Unscheduled Ideas')).toBeInTheDocument()
    })

    it('renders all active itinerary days', () => {
      renderBoard()

      expect(getDay('Day 1 - Arrival')).toBeInTheDocument()

      expect(getDay('Day 2 - Explore Cairo')).toBeInTheDocument()
    })

    it('renders all five initial activities', () => {
      renderBoard()

      expectVisibleActivities(ALL_ACTIVITIES)
    })

    it('renders days in their original order', () => {
      const { columns } = renderBoard()

      const headings = within(columns)
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)

      expect(headings).toEqual(['Unscheduled Ideas', 'Day 1 - Arrival', 'Day 2 - Explore Cairo'])
    })

    it('renders Undo and Redo controls', () => {
      renderBoard()

      expect(
        screen.getByRole('button', {
          name: 'Undo last change',
        })
      ).toBeInTheDocument()

      expect(
        screen.getByRole('button', {
          name: 'Redo last change',
        })
      ).toBeInTheDocument()
    })

    it('does not dispatch mutations on mount', () => {
      const { dispatch } = renderBoard()

      expect(dispatch).not.toHaveBeenCalled()
    })

    it('uses empty filters when props are omitted', () => {
      vi.mocked(useTrip).mockReturnValue({
        state: structuredClone(initialState),
        dispatch: vi.fn(),
        canUndo: false,
        canRedo: false,
      })

      vi.mocked(useSettings).mockReturnValue({
        currency: 'EGP',
      })

      render(<ItineraryBoard />)

      expectActivityCount(5, 5)
      expectVisibleActivities(ALL_ACTIVITIES)
    })
  })

  describe('Activity counts', () => {
    it('displays the total activity count without filters', () => {
      renderBoard()

      expectActivityCount(5, 5)
    })

    it('displays the matching count during searching', () => {
      renderBoard({ query: 'Nile' })

      expectActivityCount(1, 5)
    })

    it('displays zero matches for an unmatched query', () => {
      renderBoard({ query: 'Nonexistent activity' })

      expectActivityCount(0, 5)
    })

    it('counts matching category activities', () => {
      renderBoard({ tags: ['Sightseeing'] })

      expectActivityCount(2, 5)
    })

    it('counts matches across multiple categories', () => {
      renderBoard({
        tags: ['Transit', 'Hotel'],
      })

      expectActivityCount(2, 5)
    })

    it('counts activities matching both query and category', () => {
      renderBoard({
        query: 'Nile',
        tags: ['Sightseeing'],
      })

      expectActivityCount(1, 5)
    })

    it('reports zero activities when the active days are empty', () => {
      renderBoard({
        customize: (state) => {
          state.trip.days.forEach((day) => {
            day.activities = []
          })
        },
      })

      expectActivityCount(0, 0)
    })
  })

  describe('Search filtering', () => {
    it.each([
      ['Nile', ['Nile Cruise']],
      ['Airport', ['Airport Transfer']],
      ['Hotel Check-in', ['Hotel Check-in']],
      ['Pyramids', ['Visit the Pyramids']],
      ['Lunch', ['Lunch in Giza']],
    ])('searches activity titles using "%s"', (query, titles) => {
      renderBoard({ query })

      expectVisibleActivities(titles)
      expectActivityCount(titles.length, 5)
    })

    it('searches activity notes', () => {
      renderBoard({
        query: 'unpack luggage',
      })

      expectVisibleActivities(['Hotel Check-in'])
    })

    it('searches partial words', () => {
      renderBoard({ query: 'pyr' })

      expectVisibleActivities(['Visit the Pyramids'])
    })

    it('performs case-insensitive searching', () => {
      renderBoard({ query: 'NILE CRUISE' })

      expectVisibleActivities(['Nile Cruise'])
    })

    it('trims surrounding search whitespace', () => {
      renderBoard({ query: '   Nile   ' })

      expectVisibleActivities(['Nile Cruise'])
    })

    it('treats whitespace-only searches as inactive', () => {
      renderBoard({ query: '   ' })

      expectVisibleActivities(ALL_ACTIVITIES)
      expectActivityCount(5, 5)
    })

    it('supports matches in titles and notes across different days', () => {
      renderBoard({ query: 'Giza' })

      expectVisibleActivities(['Visit the Pyramids', 'Lunch in Giza'])
    })

    it('renders no activity cards for unmatched searches', () => {
      renderBoard({ query: 'xyz-unknown' })

      expectVisibleActivities([])
      expectActivityCount(0, 5)
    })
  })

  describe('Category filtering', () => {
    it.each([
      ['Transit', ['Airport Transfer']],
      ['Food', ['Lunch in Giza']],
      ['Hotel', ['Hotel Check-in']],
      ['Sightseeing', ['Nile Cruise', 'Visit the Pyramids']],
    ])('filters activities by %s', (tag, titles) => {
      renderBoard({ tags: [tag] })

      expectVisibleActivities(titles)
      expectActivityCount(titles.length, 5)
    })

    it('combines multiple categories using OR matching', () => {
      renderBoard({
        tags: ['Food', 'Hotel'],
      })

      expectVisibleActivities(['Hotel Check-in', 'Lunch in Giza'])
    })

    it('supports all four selected categories', () => {
      renderBoard({
        tags: ['Transit', 'Food', 'Sightseeing', 'Hotel'],
      })

      expectVisibleActivities(ALL_ACTIVITIES)
    })

    it('shows all activities when no categories are selected', () => {
      renderBoard({ tags: [] })

      expectVisibleActivities(ALL_ACTIVITIES)
    })

    it('does not duplicate activities when multiple tags match', () => {
      renderBoard({
        tags: ['Food', 'Sightseeing'],
        customize: (state) => {
          state.trip.days[0].activities[0].tags = ['Food', 'Sightseeing']
        },
      })

      expectVisibleActivities(['Nile Cruise', 'Visit the Pyramids', 'Lunch in Giza'])
    })

    it('returns zero matches for unsupported categories', () => {
      renderBoard({
        tags: ['Adventure'],
      })

      expectActivityCount(0, 5)
      expectVisibleActivities([])
    })
  })

  describe('Combined search and category filters', () => {
    it('uses AND matching between search and category filters', () => {
      renderBoard({
        query: 'Nile',
        tags: ['Sightseeing'],
      })

      expectVisibleActivities(['Nile Cruise'])
    })

    it('excludes search matches outside selected categories', () => {
      renderBoard({
        query: 'Nile',
        tags: ['Food'],
      })

      expectVisibleActivities([])
    })

    it('excludes category matches outside the search query', () => {
      renderBoard({
        query: 'Pyramids',
        tags: ['Sightseeing'],
      })

      expectVisibleActivities(['Visit the Pyramids'])
    })

    it('supports search with multiple selected categories', () => {
      renderBoard({
        query: 'Giza',
        tags: ['Food', 'Sightseeing'],
      })

      expectVisibleActivities(['Visit the Pyramids', 'Lunch in Giza'])
    })

    it('supports whitespace-only search with active categories', () => {
      renderBoard({
        query: '   ',
        tags: ['Hotel'],
      })

      expectVisibleActivities(['Hotel Check-in'])
    })
  })

  describe('Archived days', () => {
    it('does not render archived days', () => {
      renderBoard({
        customize: (state) => {
          state.trip.days[1].archived = true
        },
      })

      expect(
        screen.queryByRole('region', {
          name: 'Day 1 - Arrival',
        })
      ).not.toBeInTheDocument()
    })

    it('excludes activities belonging to archived days', () => {
      renderBoard({
        customize: (state) => {
          state.trip.days[1].archived = true
        },
      })

      expectVisibleActivities(['Nile Cruise', 'Visit the Pyramids', 'Lunch in Giza'])
    })

    it('excludes archived activities from the total count', () => {
      renderBoard({
        customize: (state) => {
          state.trip.days[1].archived = true
        },
      })

      expectActivityCount(3, 3)
    })

    it('does not return search results from archived days', () => {
      renderBoard({
        query: 'Airport Transfer',
        customize: (state) => {
          state.trip.days[1].archived = true
        },
      })

      expectActivityCount(0, 3)
      expectVisibleActivities([])
    })

    it('does not return category matches from archived days', () => {
      renderBoard({
        tags: ['Transit'],
        customize: (state) => {
          state.trip.days[1].archived = true
        },
      })

      expectActivityCount(0, 3)
    })

    it('continues displaying Unscheduled Ideas when other days are archived', () => {
      renderBoard({
        customize: (state) => {
          state.trip.days[1].archived = true
          state.trip.days[2].archived = true
        },
      })

      expect(getDay('Unscheduled Ideas')).toBeInTheDocument()
      expectVisibleActivities(['Nile Cruise'])
      expectActivityCount(1, 1)
    })
  })

  describe('Empty and filtered states', () => {
    it('keeps day columns visible when no activities match', () => {
      renderBoard({
        query: 'Unknown activity',
      })

      expect(getDay('Unscheduled Ideas')).toBeInTheDocument()
      expect(getDay('Day 1 - Arrival')).toBeInTheDocument()

      expect(getDay('Day 2 - Explore Cairo')).toBeInTheDocument()

      expectVisibleActivities([])
    })

    it('displays matching-state feedback for filtered days', () => {
      renderBoard({
        query: 'Unknown activity',
      })

      expect(screen.getAllByText('No matching activities.')).toHaveLength(3)
    })

    it('displays empty-state feedback for genuinely empty days', () => {
      renderBoard({
        customize: (state) => {
          state.trip.days[1].activities = []
        },
      })

      expect(within(getDay('Day 1 - Arrival')).getByText('No activities yet.')).toBeInTheDocument()
    })

    it('preserves day totals while filtering activities', () => {
      renderBoard({
        query: 'Airport Transfer',
      })

      const day = within(getDay('Day 1 - Arrival'))

      expect(day.getByText('1,850 EGP')).toBeInTheDocument()
      expect(day.getByText('1 hr 30 min')).toBeInTheDocument()

      expect(day.getByText('2 activities · 1 matching')).toBeInTheDocument()
    })

    it('allows activities to be added while filters are active', () => {
      renderBoard({
        query: 'Unknown activity',
      })

      expect(
        screen.getByRole('button', {
          name: 'Add activity to Day 1 - Arrival',
        })
      ).toBeEnabled()
    })

    it('handles an empty days array', () => {
      renderBoard({
        customize: (state) => {
          state.trip.days = []
        },
      })

      expectActivityCount(0, 0)
      expectVisibleActivities([])
    })
  })

  describe('Undo and Redo integration', () => {
    it.each([
      [false, false],
      [true, false],
      [false, true],
      [true, true],
    ])('renders history controls with canUndo=%s and canRedo=%s', (canUndo, canRedo) => {
      renderBoard({ canUndo, canRedo })

      const undo = screen.getByRole('button', {
        name: 'Undo last change',
      })

      const redo = screen.getByRole('button', {
        name: 'Redo last change',
      })

      if (canUndo) {
        expect(undo).toBeEnabled()
      } else {
        expect(undo).toBeDisabled()
      }

      if (canRedo) {
        expect(redo).toBeEnabled()
      } else {
        expect(redo).toBeDisabled()
      }
    })

    it('dispatches Undo through the board history controls', async () => {
      const { user, dispatch } = renderBoard({
        canUndo: true,
      })

      await user.click(
        screen.getByRole('button', {
          name: 'Undo last change',
        })
      )

      expect(dispatch).toHaveBeenCalledExactlyOnceWith({
        type: 'UNDO',
      })
    })

    it('dispatches Redo through the board history controls', async () => {
      const { user, dispatch } = renderBoard({
        canRedo: true,
      })

      await user.click(
        screen.getByRole('button', {
          name: 'Redo last change',
        })
      )

      expect(dispatch).toHaveBeenCalledExactlyOnceWith({
        type: 'REDO',
      })
    })

    it('does not dispatch disabled history controls', async () => {
      const { user, dispatch } = renderBoard()

      await user.click(
        screen.getByRole('button', {
          name: 'Undo last change',
        })
      )

      await user.click(
        screen.getByRole('button', {
          name: 'Redo last change',
        })
      )

      expect(dispatch).not.toHaveBeenCalled()
    })
  })

  describe('Accessibility and keyboard interaction', () => {
    it('provides an accessible activity-count live region', () => {
      renderBoard()

      const status = screen.getByRole('status')

      expect(status).toHaveAttribute('aria-live', 'polite')
      expect(status).toHaveAttribute('aria-atomic', 'true')
    })

    it('provides horizontal scrolling guidance', () => {
      renderBoard()

      expect(
        screen.getByText('Scroll horizontally to explore all itinerary days.')
      ).toBeInTheDocument()
    })

    it('associates the scrolling region with its instructions', () => {
      const { columns } = renderBoard()

      expect(columns).toHaveAttribute('aria-describedby', 'itinerary-scroll-hint')

      expect(columns).toHaveAccessibleDescription(
        'Scroll horizontally to explore all itinerary days.'
      )
    })

    it('makes the itinerary scrolling region focusable', () => {
      const { columns } = renderBoard()

      expect(columns).toHaveAttribute('tabindex', '0')
    })

    it('allows keyboard focus on the itinerary board', async () => {
      const { user, columns } = renderBoard()

      await user.tab()

      expect(columns).toHaveFocus()
    })

    it('supports keyboard navigation from history controls to the board', async () => {
      const { user, columns } = renderBoard({
        canUndo: true,
        canRedo: true,
      })

      await user.tab()

      expect(
        screen.getByRole('button', {
          name: 'Undo last change',
        })
      ).toHaveFocus()

      await user.tab()

      expect(
        screen.getByRole('button', {
          name: 'Redo last change',
        })
      ).toHaveFocus()

      await user.tab()

      expect(columns).toHaveFocus()
    })

    it('includes responsive column layout classes', () => {
      const { columns } = renderBoard()

      expect(columns).toHaveClass('flex-col', 'sm:flex-row', 'sm:overflow-x-auto')
    })
  })

  describe('Filter and context updates', () => {
    it('updates the activity count when the search query changes', () => {
      const { rerender } = renderBoard()

      rerender(<ItineraryBoard query="Nile" />)

      expectActivityCount(1, 5)
      expectVisibleActivities(['Nile Cruise'])
    })

    it('updates visible activities when selected tags change', () => {
      const { rerender } = renderBoard({
        tags: ['Food'],
      })

      rerender(<ItineraryBoard tags={['Hotel']} />)

      expectVisibleActivities(['Hotel Check-in'])
    })

    it('restores all results when filters are cleared', () => {
      const { rerender } = renderBoard({
        query: 'Nile',
        tags: ['Sightseeing'],
      })

      rerender(<ItineraryBoard query="" tags={[]} />)

      expectActivityCount(5, 5)
      expectVisibleActivities(ALL_ACTIVITIES)
    })

    it('preserves the same live region when filters change', () => {
      const { rerender } = renderBoard()

      const status = screen.getByRole('status')

      rerender(<ItineraryBoard query="Hotel Check-in" />)

      expect(screen.getByRole('status')).toBe(status)
      expectActivityCount(1, 5)
    })

    it('updates counts when a new activity is added to state', () => {
      const { rerender, state, contextValue } = renderBoard()

      const nextState = structuredClone(state)

      nextState.trip.days[0].activities.push({
        id: 'activity-new',
        title: 'Museum Visit',
        notes: '',
        duration: 60,
        cost: 500,
        tags: ['Sightseeing'],
        version: 1,
        lastModifiedAt: '2026-12-12T00:00:00.000Z',
      })

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        state: nextState,
      })

      rerender(<ItineraryBoard tags={[]} />)

      expectActivityCount(6, 6)

      expect(
        screen.getByRole('heading', {
          name: 'Museum Visit',
        })
      ).toBeInTheDocument()
    })

    it('updates counts when an activity is removed from state', () => {
      const { rerender, state, contextValue } = renderBoard()

      const nextState = structuredClone(state)

      nextState.trip.days[0].activities = []

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        state: nextState,
      })

      rerender(<ItineraryBoard tags={[]} />)

      expectActivityCount(4, 4)

      expect(
        screen.queryByRole('heading', {
          name: 'Nile Cruise',
        })
      ).not.toBeInTheDocument()
    })

    it('updates the board when a day becomes archived', () => {
      const { rerender, state, contextValue } = renderBoard()

      const nextState = structuredClone(state)

      nextState.trip.days[1].archived = true

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        state: nextState,
      })

      rerender(<ItineraryBoard tags={[]} />)

      expectActivityCount(3, 3)

      expect(
        screen.queryByRole('region', {
          name: 'Day 1 - Arrival',
        })
      ).not.toBeInTheDocument()
    })

    it('renders newly added days', () => {
      const { rerender, state, contextValue } = renderBoard()

      const nextState = structuredClone(state)

      nextState.trip.days.push({
        id: 'day-3',
        title: 'Day 3 - Alexandria',
        archived: false,
        activities: [],
        version: 1,
        lastModifiedAt: '2026-12-12T00:00:00.000Z',
      })

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        state: nextState,
      })

      rerender(<ItineraryBoard tags={[]} />)

      expect(getDay('Day 3 - Alexandria')).toBeInTheDocument()

      expectActivityCount(5, 5)
    })

    it('does not mutate trip data while filtering', () => {
      const { state, rerender } = renderBoard()

      const original = structuredClone(state)

      rerender(<ItineraryBoard query="Nile" tags={['Sightseeing']} />)

      expect(state).toEqual(original)
    })

    it('does not dispatch trip mutations when filters change', () => {
      const { rerender, dispatch } = renderBoard()

      rerender(<ItineraryBoard query="Nile" />)

      rerender(<ItineraryBoard tags={['Food']} />)

      expect(dispatch).not.toHaveBeenCalled()
    })
  })
})
