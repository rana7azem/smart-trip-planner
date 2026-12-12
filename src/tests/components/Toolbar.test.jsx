import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import Toolbar from '../../components/Toolbar'
import { useTrip } from '../../context/TripContext'

vi.mock('../../context/TripContext', () => ({
  useTrip: vi.fn(),
}))

const TAGS = ['Transit', 'Food', 'Sightseeing', 'Hotel']

function renderToolbar(overrides = {}) {
  const user = userEvent.setup()
  const dispatch = vi.fn()

  const props = {
    query: '',
    tags: [],
    onSearchChange: vi.fn(),
    onToggleTag: vi.fn(),
    onClearTags: vi.fn(),
    onClearFilters: vi.fn(),
    ...overrides,
  }

  vi.mocked(useTrip).mockReturnValue({
    dispatch,
  })

  const result = render(<Toolbar {...props} />)

  return {
    ...result,
    user,
    dispatch,
    props,
    searchInput: screen.getByRole('searchbox', {
      name: 'Search Activities',
    }),
    addDayButton: screen.getByRole('button', {
      name: '+ Add Day',
    }),
    clearFiltersButton: screen.getByRole('button', {
      name: 'Clear Filters',
    }),
  }
}

function getFilterButton(tag) {
  return screen.getByRole('button', {
    name: tag,
    exact: true,
  })
}

async function openDayEditor(result) {
  await result.user.click(result.addDayButton)

  return {
    input: screen.getByRole('textbox', {
      name: 'New day name',
    }),
    saveButton: screen.getByRole('button', {
      name: 'Save',
      exact: true,
    }),
    cancelButton: screen.getByRole('button', {
      name: 'Cancel',
      exact: true,
    }),
  }
}

function ControlledToolbar({ initialQuery = '', initialTags = [] }) {
  const [query, setQuery] = useState(initialQuery)
  const [tags, setTags] = useState(initialTags)

  return (
    <Toolbar
      query={query}
      tags={tags}
      onSearchChange={setQuery}
      onToggleTag={(tag) => {
        setTags((previous) =>
          previous.includes(tag) ? previous.filter((item) => item !== tag) : [...previous, tag]
        )
      }}
      onClearTags={() => setTags([])}
      onClearFilters={() => {
        setQuery('')
        setTags([])
      }}
    />
  )
}

function renderControlledToolbar(props = {}) {
  const user = userEvent.setup()
  const dispatch = vi.fn()

  vi.mocked(useTrip).mockReturnValue({
    dispatch,
  })

  const result = render(<ControlledToolbar {...props} />)

  return {
    ...result,
    user,
    dispatch,
    searchInput: screen.getByRole('searchbox', {
      name: 'Search Activities',
    }),
    clearFiltersButton: screen.getByRole('button', {
      name: 'Clear Filters',
    }),
  }
}

describe('Toolbar component', () => {
  describe('Rendering', () => {
    it('renders the itinerary heading', () => {
      renderToolbar()

      expect(
        screen.getByRole('heading', {
          name: 'Your Itinerary',
          level: 2,
        })
      ).toBeInTheDocument()
    })

    it('renders the itinerary description', () => {
      renderToolbar()

      expect(
        screen.getByText('Plan your days and organize your travel activities.')
      ).toBeInTheDocument()
    })

    it('renders the Add Day button', () => {
      const { addDayButton } = renderToolbar()

      expect(addDayButton).toBeEnabled()
    })

    it('renders the activity search input', () => {
      const { searchInput } = renderToolbar()

      expect(searchInput).toBeInTheDocument()
    })

    it('renders the Clear Filters button', () => {
      const { clearFiltersButton } = renderToolbar()

      expect(clearFiltersButton).toBeEnabled()
    })

    it('renders the All category filter', () => {
      renderToolbar()

      expect(getFilterButton('All')).toBeInTheDocument()
    })

    it.each(TAGS)('renders the %s filter', (tag) => {
      renderToolbar()

      expect(getFilterButton(tag)).toBeInTheDocument()
    })

    it('starts with the day editor hidden', () => {
      renderToolbar()

      expect(
        screen.queryByRole('textbox', {
          name: 'New day name',
        })
      ).not.toBeInTheDocument()
    })

    it('does not dispatch or invoke filter callbacks on mount', () => {
      const { dispatch, props } = renderToolbar()

      expect(dispatch).not.toHaveBeenCalled()
      expect(props.onSearchChange).not.toHaveBeenCalled()
      expect(props.onToggleTag).not.toHaveBeenCalled()
      expect(props.onClearTags).not.toHaveBeenCalled()
      expect(props.onClearFilters).not.toHaveBeenCalled()
    })
  })

  describe('Opening the day editor', () => {
    it('opens the editor when Add Day is clicked', async () => {
      const result = renderToolbar()
      const { input } = await openDayEditor(result)

      expect(input).toBeInTheDocument()
    })

    it('renders the Create New Day heading', async () => {
      const result = renderToolbar()

      await openDayEditor(result)

      expect(
        screen.getByRole('heading', {
          name: 'Create New Day',
        })
      ).toBeInTheDocument()
    })

    it('starts with an empty day name', async () => {
      const result = renderToolbar()
      const { input } = await openDayEditor(result)

      expect(input).toHaveValue('')
    })

    it('automatically focuses the day name input', async () => {
      const result = renderToolbar()
      const { input } = await openDayEditor(result)

      expect(input).toHaveFocus()
    })

    it('starts with Save disabled and Cancel enabled', async () => {
      const result = renderToolbar()
      const { saveButton, cancelButton } = await openDayEditor(result)

      expect(saveButton).toBeDisabled()
      expect(cancelButton).toBeEnabled()
    })

    it('reports the collapsed editor state', () => {
      const { addDayButton } = renderToolbar()

      expect(addDayButton).toHaveAttribute('aria-expanded', 'false')
    })

    it('reports the expanded editor state and controlled element', async () => {
      const result = renderToolbar()

      await openDayEditor(result)

      expect(result.addDayButton).toHaveAttribute('aria-expanded', 'true')

      expect(result.addDayButton).toHaveAttribute('aria-controls', 'add-day-form')

      expect(document.getElementById('add-day-form')).toBeInTheDocument()
    })

    it('does not create a day merely by opening the editor', async () => {
      const result = renderToolbar()

      await openDayEditor(result)

      expect(result.dispatch).not.toHaveBeenCalled()
    })
  })

  describe('Creating a day', () => {
    it('dispatches ADD_DAY with complete day data', async () => {
      const result = renderToolbar()
      const { input, saveButton } = await openDayEditor(result)

      await result.user.type(input, 'Day 3 - Alexandria')
      await result.user.click(saveButton)

      expect(result.dispatch).toHaveBeenCalledTimes(1)

      expect(result.dispatch).toHaveBeenCalledWith({
        type: 'ADD_DAY',
        payload: {
          id: expect.any(String),
          title: 'Day 3 - Alexandria',
          archived: false,
          version: 1,
          lastModifiedAt: expect.any(String),
          activities: [],
        },
      })
    })

    it('generates a valid UUID for a new day', async () => {
      const result = renderToolbar()
      const { input, saveButton } = await openDayEditor(result)

      await result.user.type(input, 'Day 3')
      await result.user.click(saveButton)

      const { payload } = result.dispatch.mock.calls[0][0]

      expect(payload.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      )
    })

    it('generates a valid ISO modification timestamp', async () => {
      const result = renderToolbar()
      const { input, saveButton } = await openDayEditor(result)

      await result.user.type(input, 'Day 3')
      await result.user.click(saveButton)

      const { payload } = result.dispatch.mock.calls[0][0]

      expect(new Date(payload.lastModifiedAt).toISOString()).toBe(payload.lastModifiedAt)
    })

    it('creates an active day with an empty activity list', async () => {
      const result = renderToolbar()
      const { input, saveButton } = await openDayEditor(result)

      await result.user.type(input, 'Day 3')
      await result.user.click(saveButton)

      const { payload } = result.dispatch.mock.calls[0][0]

      expect(payload.archived).toBe(false)
      expect(payload.version).toBe(1)
      expect(payload.activities).toEqual([])
    })

    it('trims whitespace from the new day name', async () => {
      const result = renderToolbar()
      const { input, saveButton } = await openDayEditor(result)

      await result.user.type(input, '   Explore Cairo   ')
      await result.user.click(saveButton)

      expect(result.dispatch).toHaveBeenCalledWith({
        type: 'ADD_DAY',
        payload: expect.objectContaining({
          title: 'Explore Cairo',
        }),
      })
    })

    it('supports Arabic day names', async () => {
      const result = renderToolbar()
      const { input, saveButton } = await openDayEditor(result)

      await result.user.type(input, 'زيارة الأهرامات')
      await result.user.click(saveButton)

      expect(result.dispatch).toHaveBeenCalledWith({
        type: 'ADD_DAY',
        payload: expect.objectContaining({
          title: 'زيارة الأهرامات',
        }),
      })
    })

    it('supports saving a day using Enter', async () => {
      const result = renderToolbar()
      const { input } = await openDayEditor(result)

      await result.user.type(input, 'Day 3')
      await result.user.keyboard('{Enter}')

      expect(result.dispatch).toHaveBeenCalledTimes(1)

      expect(result.dispatch).toHaveBeenCalledWith({
        type: 'ADD_DAY',
        payload: expect.objectContaining({
          title: 'Day 3',
        }),
      })
    })

    it('closes the editor after a successful save', async () => {
      const result = renderToolbar()
      const { input, saveButton } = await openDayEditor(result)

      await result.user.type(input, 'Day 3')
      await result.user.click(saveButton)

      expect(input).not.toBeInTheDocument()

      expect(result.addDayButton).toHaveAttribute('aria-expanded', 'false')

      expect(result.addDayButton).not.toHaveAttribute('aria-controls')
    })

    it('rejects an empty day name', async () => {
      const result = renderToolbar()
      const { saveButton } = await openDayEditor(result)

      await result.user.click(saveButton)

      expect(saveButton).toBeDisabled()
      expect(result.dispatch).not.toHaveBeenCalled()
    })

    it('rejects a whitespace-only day name', async () => {
      const result = renderToolbar()
      const { input, saveButton } = await openDayEditor(result)

      await result.user.type(input, '   ')
      await result.user.click(saveButton)

      expect(saveButton).toBeDisabled()
      expect(result.dispatch).not.toHaveBeenCalled()
    })

    it('supports a day name containing exactly 80 characters', async () => {
      const result = renderToolbar()
      const { input, saveButton } = await openDayEditor(result)

      const title = 'A'.repeat(80)

      fireEvent.change(input, {
        target: { value: title },
      })

      await result.user.click(saveButton)

      expect(result.dispatch).toHaveBeenCalledWith({
        type: 'ADD_DAY',
        payload: expect.objectContaining({ title }),
      })
    })

    it('generates different IDs when creating multiple days', async () => {
      const result = renderToolbar()

      let editor = await openDayEditor(result)

      await result.user.type(editor.input, 'Day 3')
      await result.user.click(editor.saveButton)

      editor = await openDayEditor(result)

      await result.user.type(editor.input, 'Day 4')
      await result.user.click(editor.saveButton)

      expect(result.dispatch).toHaveBeenCalledTimes(2)

      const firstDay = result.dispatch.mock.calls[0][0].payload
      const secondDay = result.dispatch.mock.calls[1][0].payload

      expect(firstDay.id).not.toBe(secondDay.id)
      expect(firstDay.title).toBe('Day 3')
      expect(secondDay.title).toBe('Day 4')
    })
  })

  describe('Cancelling day creation', () => {
    it('closes the day editor when Cancel is clicked', async () => {
      const result = renderToolbar()
      const { input, cancelButton } = await openDayEditor(result)

      await result.user.click(cancelButton)

      expect(input).not.toBeInTheDocument()

      expect(result.addDayButton).toHaveAttribute('aria-expanded', 'false')
    })

    it('does not dispatch when day creation is cancelled', async () => {
      const result = renderToolbar()
      const { input, cancelButton } = await openDayEditor(result)

      await result.user.type(input, 'Unsaved Day')
      await result.user.click(cancelButton)

      expect(result.dispatch).not.toHaveBeenCalled()
    })

    it('supports cancelling day creation with Escape', async () => {
      const result = renderToolbar()
      const { input } = await openDayEditor(result)

      await result.user.type(input, 'Unsaved Day')
      await result.user.keyboard('{Escape}')

      expect(input).not.toBeInTheDocument()
      expect(result.dispatch).not.toHaveBeenCalled()
    })

    it('resets the day name when the editor is reopened', async () => {
      const result = renderToolbar()

      const editor = await openDayEditor(result)

      await result.user.type(editor.input, 'Unsaved Day')
      await result.user.click(editor.cancelButton)

      const reopenedEditor = await openDayEditor(result)

      expect(reopenedEditor.input).toHaveValue('')
    })

    it('preserves search and category props when day creation is cancelled', async () => {
      const result = renderToolbar({
        query: 'Nile',
        tags: ['Sightseeing'],
      })

      const { cancelButton } = await openDayEditor(result)

      await result.user.click(cancelButton)

      expect(result.searchInput).toHaveValue('Nile')

      expect(getFilterButton('Sightseeing')).toHaveAttribute('aria-pressed', 'true')

      expect(result.props.onClearFilters).not.toHaveBeenCalled()
    })
  })

  describe('Search activities', () => {
    it('starts with an empty search query', () => {
      const { searchInput } = renderToolbar()

      expect(searchInput).toHaveValue('')
    })

    it('displays the provided search query', () => {
      const { searchInput } = renderToolbar({
        query: 'Nile',
      })

      expect(searchInput).toHaveValue('Nile')
    })

    it('provides a search placeholder', () => {
      const { searchInput } = renderToolbar()

      expect(searchInput).toHaveAttribute('placeholder', 'Search by title or notes...')
    })

    it('calls onSearchChange with the updated search value', () => {
      const { searchInput, props } = renderToolbar()

      fireEvent.change(searchInput, {
        target: {
          value: 'Museum',
        },
      })

      expect(props.onSearchChange).toHaveBeenCalledWith('Museum')
    })

    it('calls onSearchChange with an empty string when cleared', async () => {
      const { searchInput, props, user } = renderToolbar({
        query: 'Nile',
      })

      await user.clear(searchInput)

      expect(props.onSearchChange).toHaveBeenCalledWith('')
    })

    it('passes whitespace through without modifying the query', () => {
      const { searchInput, props } = renderToolbar()

      fireEvent.change(searchInput, {
        target: {
          value: '  Cairo  ',
        },
      })

      expect(props.onSearchChange).toHaveBeenCalledWith('  Cairo  ')
    })

    it('does not dispatch trip mutations when searching', () => {
      const { searchInput, dispatch } = renderToolbar()

      fireEvent.change(searchInput, {
        target: {
          value: 'Hotel',
        },
      })

      expect(dispatch).not.toHaveBeenCalled()
    })

    it('does not toggle categories when searching', () => {
      const { searchInput, props } = renderToolbar()

      fireEvent.change(searchInput, {
        target: {
          value: 'Food',
        },
      })

      expect(props.onToggleTag).not.toHaveBeenCalled()
    })

    it('updates the displayed search value when props change', () => {
      const { rerender, props, searchInput } = renderToolbar()

      rerender(<Toolbar {...props} query="Pyramids" />)

      expect(searchInput).toHaveValue('Pyramids')
    })
  })

  describe('Category filter states', () => {
    it('selects All when no category is selected', () => {
      renderToolbar()

      expect(getFilterButton('All')).toHaveAttribute('aria-pressed', 'true')
    })

    it.each(TAGS)('starts with %s unselected', (tag) => {
      renderToolbar()

      expect(getFilterButton(tag)).toHaveAttribute('aria-pressed', 'false')
    })

    it.each(TAGS)('marks %s as selected when provided', (tag) => {
      renderToolbar({
        tags: [tag],
      })

      expect(getFilterButton(tag)).toHaveAttribute('aria-pressed', 'true')

      expect(getFilterButton('All')).toHaveAttribute('aria-pressed', 'false')
    })

    it('supports multiple selected categories', () => {
      renderToolbar({
        tags: ['Food', 'Hotel'],
      })

      expect(getFilterButton('Food')).toHaveAttribute('aria-pressed', 'true')

      expect(getFilterButton('Hotel')).toHaveAttribute('aria-pressed', 'true')

      expect(getFilterButton('Transit')).toHaveAttribute('aria-pressed', 'false')
    })

    it('keeps all category buttons selected when all tags are provided', () => {
      renderToolbar({
        tags: TAGS,
      })

      TAGS.forEach((tag) => {
        expect(getFilterButton(tag)).toHaveAttribute('aria-pressed', 'true')
      })
    })

    it('applies the active style to the selected category', () => {
      renderToolbar({
        tags: ['Sightseeing'],
      })

      expect(getFilterButton('Sightseeing')).toHaveClass('bg-teal-700')
    })

    it('applies the inactive style to unselected categories', () => {
      renderToolbar()

      expect(getFilterButton('Food')).toHaveClass('bg-white')
    })

    it('updates selected category states when props change', () => {
      const { rerender, props } = renderToolbar({
        tags: ['Food'],
      })

      rerender(<Toolbar {...props} tags={['Hotel']} />)

      expect(getFilterButton('Food')).toHaveAttribute('aria-pressed', 'false')

      expect(getFilterButton('Hotel')).toHaveAttribute('aria-pressed', 'true')
    })
  })

  describe('Category filter interactions', () => {
    it.each(TAGS)('calls onToggleTag when %s is clicked', async (tag) => {
      const { user, props } = renderToolbar()

      await user.click(getFilterButton(tag))

      expect(props.onToggleTag).toHaveBeenCalledTimes(1)
      expect(props.onToggleTag).toHaveBeenCalledWith(tag)
    })

    it('calls onToggleTag when an active category is clicked again', async () => {
      const { user, props } = renderToolbar({
        tags: ['Food'],
      })

      await user.click(getFilterButton('Food'))

      expect(props.onToggleTag).toHaveBeenCalledWith('Food')
    })

    it('passes the clicked categories in the correct order', async () => {
      const { user, props } = renderToolbar()

      await user.click(getFilterButton('Food'))
      await user.click(getFilterButton('Hotel'))

      expect(props.onToggleTag.mock.calls).toEqual([['Food'], ['Hotel']])
    })

    it('calls onClearTags when All is clicked', async () => {
      const { user, props } = renderToolbar({
        tags: ['Food', 'Hotel'],
      })

      await user.click(getFilterButton('All'))

      expect(props.onClearTags).toHaveBeenCalledTimes(1)
    })

    it('does not clear the search when All is clicked', async () => {
      const { user, props } = renderToolbar({
        query: 'Cairo',
        tags: ['Food'],
      })

      await user.click(getFilterButton('All'))

      expect(props.onClearTags).toHaveBeenCalledTimes(1)
      expect(props.onSearchChange).not.toHaveBeenCalled()
      expect(props.onClearFilters).not.toHaveBeenCalled()
    })

    it('does not dispatch trip mutations when filtering', async () => {
      const { user, dispatch } = renderToolbar()

      await user.click(getFilterButton('Food'))
      await user.click(getFilterButton('Hotel'))
      await user.click(getFilterButton('All'))

      expect(dispatch).not.toHaveBeenCalled()
    })
  })

  describe('Clear Filters', () => {
    it('calls onClearFilters when clicked', async () => {
      const { user, props, clearFiltersButton } = renderToolbar()

      await user.click(clearFiltersButton)

      expect(props.onClearFilters).toHaveBeenCalledTimes(1)
    })

    it('supports clearing filters when both search and tags are active', async () => {
      const { user, props, clearFiltersButton } = renderToolbar({
        query: 'Cairo',
        tags: ['Food', 'Hotel'],
      })

      await user.click(clearFiltersButton)

      expect(props.onClearFilters).toHaveBeenCalledTimes(1)
    })

    it('does not invoke unrelated callbacks when clearing filters', async () => {
      const { user, props, clearFiltersButton } = renderToolbar()

      await user.click(clearFiltersButton)

      expect(props.onSearchChange).not.toHaveBeenCalled()
      expect(props.onToggleTag).not.toHaveBeenCalled()
      expect(props.onClearTags).not.toHaveBeenCalled()
    })

    it('does not dispatch trip mutations when clearing filters', async () => {
      const { user, dispatch, clearFiltersButton } = renderToolbar()

      await user.click(clearFiltersButton)

      expect(dispatch).not.toHaveBeenCalled()
    })
  })

  describe('Controlled filter integration', () => {
    it('updates the search query while typing', async () => {
      const { user, searchInput } = renderControlledToolbar()

      await user.type(searchInput, 'Nile Cruise')

      expect(searchInput).toHaveValue('Nile Cruise')
    })

    it('supports clearing a controlled search input', async () => {
      const { user, searchInput } = renderControlledToolbar({
        initialQuery: 'Nile',
      })

      await user.clear(searchInput)

      expect(searchInput).toHaveValue('')
    })

    it('selects a category through user interaction', async () => {
      const { user } = renderControlledToolbar()

      await user.click(getFilterButton('Food'))

      expect(getFilterButton('Food')).toHaveAttribute('aria-pressed', 'true')

      expect(getFilterButton('All')).toHaveAttribute('aria-pressed', 'false')
    })

    it('deselects a category when clicked again', async () => {
      const { user } = renderControlledToolbar({
        initialTags: ['Food'],
      })

      await user.click(getFilterButton('Food'))

      expect(getFilterButton('Food')).toHaveAttribute('aria-pressed', 'false')

      expect(getFilterButton('All')).toHaveAttribute('aria-pressed', 'true')
    })

    it('allows multiple categories to remain selected', async () => {
      const { user } = renderControlledToolbar()

      await user.click(getFilterButton('Food'))
      await user.click(getFilterButton('Hotel'))

      expect(getFilterButton('Food')).toHaveAttribute('aria-pressed', 'true')

      expect(getFilterButton('Hotel')).toHaveAttribute('aria-pressed', 'true')
    })

    it('preserves other categories when one category is deselected', async () => {
      const { user } = renderControlledToolbar({
        initialTags: ['Food', 'Hotel'],
      })

      await user.click(getFilterButton('Food'))

      expect(getFilterButton('Food')).toHaveAttribute('aria-pressed', 'false')

      expect(getFilterButton('Hotel')).toHaveAttribute('aria-pressed', 'true')
    })

    it('clears all selected categories when All is clicked', async () => {
      const { user } = renderControlledToolbar({
        initialTags: TAGS,
      })

      await user.click(getFilterButton('All'))

      TAGS.forEach((tag) => {
        expect(getFilterButton(tag)).toHaveAttribute('aria-pressed', 'false')
      })

      expect(getFilterButton('All')).toHaveAttribute('aria-pressed', 'true')
    })

    it('preserves the search query when All is clicked', async () => {
      const { user, searchInput } = renderControlledToolbar({
        initialQuery: 'Museum',
        initialTags: ['Sightseeing'],
      })

      await user.click(getFilterButton('All'))

      expect(searchInput).toHaveValue('Museum')
    })

    it('clears both search and categories using Clear Filters', async () => {
      const { user, searchInput, clearFiltersButton } = renderControlledToolbar({
        initialQuery: 'Cairo',
        initialTags: ['Food', 'Hotel'],
      })

      await user.click(clearFiltersButton)

      expect(searchInput).toHaveValue('')

      TAGS.forEach((tag) => {
        expect(getFilterButton(tag)).toHaveAttribute('aria-pressed', 'false')
      })

      expect(getFilterButton('All')).toHaveAttribute('aria-pressed', 'true')
    })

    it('preserves search and categories together', async () => {
      const { user, searchInput } = renderControlledToolbar()

      await user.type(searchInput, 'Restaurant')
      await user.click(getFilterButton('Food'))

      expect(searchInput).toHaveValue('Restaurant')

      expect(getFilterButton('Food')).toHaveAttribute('aria-pressed', 'true')
    })

    it('does not dispatch trip mutations during filter updates', async () => {
      const { user, searchInput, clearFiltersButton, dispatch } = renderControlledToolbar()

      await user.type(searchInput, 'Cairo')
      await user.click(getFilterButton('Sightseeing'))
      await user.click(clearFiltersButton)

      expect(dispatch).not.toHaveBeenCalled()
    })
  })

  describe('Accessibility', () => {
    it('provides an accessible itinerary region', () => {
      renderToolbar()

      expect(
        screen.getByRole('region', {
          name: 'Your Itinerary',
        })
      ).toBeInTheDocument()
    })

    it('provides an accessible search input label', () => {
      const { searchInput } = renderToolbar()

      expect(searchInput).toHaveAccessibleName('Search Activities')

      expect(searchInput).toHaveAttribute('type', 'search')
    })

    it('groups category filters in an accessible fieldset', () => {
      renderToolbar()

      expect(
        screen.getByRole('group', {
          name: 'Filter by Category',
        })
      ).toBeInTheDocument()
    })

    it('places all five filter buttons within the category group', () => {
      renderToolbar()

      const group = screen.getByRole('group', {
        name: 'Filter by Category',
      })

      expect(within(group).getAllByRole('button')).toHaveLength(5)
    })

    it('provides pressed states for all category buttons', () => {
      renderToolbar()

      const group = screen.getByRole('group', {
        name: 'Filter by Category',
      })

      within(group)
        .getAllByRole('button')
        .forEach((button) => {
          expect(button).toHaveAttribute('aria-pressed')
        })
    })

    it('uses non-submit buttons for the toolbar actions', () => {
      renderToolbar()

      screen.getAllByRole('button').forEach((button) => {
        expect(button).toHaveAttribute('type', 'button')
      })
    })

    it('provides an accessible name for the new day input', async () => {
      const result = renderToolbar()
      const { input } = await openDayEditor(result)

      expect(input).toHaveAccessibleName('New day name')
      expect(input).toBeRequired()
      expect(input).toHaveAttribute('maxlength', '80')
    })
  })

  describe('Keyboard interaction', () => {
    it('supports the initial toolbar tab order', async () => {
      const { user, addDayButton, searchInput, clearFiltersButton } = renderToolbar()

      await user.tab()
      expect(addDayButton).toHaveFocus()

      await user.tab()
      expect(searchInput).toHaveFocus()

      await user.tab()
      expect(clearFiltersButton).toHaveFocus()

      await user.tab()
      expect(getFilterButton('All')).toHaveFocus()
    })

    it('supports keyboard navigation through category filters', async () => {
      const { user } = renderToolbar()

      getFilterButton('All').focus()

      for (const tag of TAGS) {
        await user.tab()
        expect(getFilterButton(tag)).toHaveFocus()
      }
    })

    it('supports reverse keyboard navigation', async () => {
      const { user } = renderToolbar()

      getFilterButton('Hotel').focus()

      await user.tab({ shift: true })

      expect(getFilterButton('Sightseeing')).toHaveFocus()
    })

    it.each(['{Enter}', ' '])('opens the Add Day editor using %s', async (key) => {
      const { user, addDayButton } = renderToolbar()

      addDayButton.focus()

      await user.keyboard(key)

      expect(
        screen.getByRole('textbox', {
          name: 'New day name',
        })
      ).toHaveFocus()
    })

    it.each(['{Enter}', ' '])('activates a category filter using %s', async (key) => {
      const { user, props } = renderToolbar()

      getFilterButton('Food').focus()

      await user.keyboard(key)

      expect(props.onToggleTag).toHaveBeenCalledTimes(1)
      expect(props.onToggleTag).toHaveBeenCalledWith('Food')
    })

    it('supports activating All using the keyboard', async () => {
      const { user, props } = renderToolbar({
        tags: ['Food'],
      })

      getFilterButton('All').focus()

      await user.keyboard('{Enter}')

      expect(props.onClearTags).toHaveBeenCalledTimes(1)
    })

    it('supports clearing all filters using the keyboard', async () => {
      const { user, props, clearFiltersButton } = renderToolbar()

      clearFiltersButton.focus()

      await user.keyboard('{Enter}')

      expect(props.onClearFilters).toHaveBeenCalledTimes(1)
    })
  })

  describe('Optional props and data integrity', () => {
    it('uses empty query and tags when props are omitted', () => {
      vi.mocked(useTrip).mockReturnValue({
        dispatch: vi.fn(),
      })

      render(<Toolbar />)

      expect(screen.getByRole('searchbox')).toHaveValue('')

      expect(getFilterButton('All')).toHaveAttribute('aria-pressed', 'true')
    })

    it('supports missing optional filter callbacks', async () => {
      const { user, searchInput, clearFiltersButton, dispatch } = renderToolbar({
        onSearchChange: undefined,
        onToggleTag: undefined,
        onClearTags: undefined,
        onClearFilters: undefined,
      })

      fireEvent.change(searchInput, {
        target: {
          value: 'Cairo',
        },
      })

      await user.click(getFilterButton('Food'))
      await user.click(getFilterButton('All'))
      await user.click(clearFiltersButton)

      expect(dispatch).not.toHaveBeenCalled()
    })

    it('does not mutate the provided selected categories', async () => {
      const tags = ['Food', 'Hotel']
      const original = [...tags]

      const { user, clearFiltersButton } = renderToolbar({
        tags,
      })

      await user.click(getFilterButton('Transit'))
      await user.click(getFilterButton('All'))
      await user.click(clearFiltersButton)

      expect(tags).toEqual(original)
    })
  })
})
