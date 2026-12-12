import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import ActivityDetailModal from '../../components/ActivityDetailModal'
import { useSettings } from '../../context/SettingsContext'

vi.mock('../../context/SettingsContext', () => ({
  useSettings: vi.fn(),
}))

const SAMPLE_ACTIVITY = {
  id: 'activity-1',
  title: 'Nile Cruise',
  notes: 'Enjoy a sunset cruise on the Nile.',
  duration: 90,
  cost: 600,
  tags: ['Sightseeing'],
  version: 1,
  lastModifiedAt: '2026-12-07T00:00:00.000Z',
}

const TAGS = ['Transit', 'Food', 'Sightseeing', 'Hotel']

function renderModal(props = {}) {
  const user = userEvent.setup()
  const onSave = vi.fn()
  const onClose = vi.fn()

  const result = render(
    <ActivityDetailModal
      activity={structuredClone(SAMPLE_ACTIVITY)}
      onSave={onSave}
      onClose={onClose}
      {...props}
    />
  )

  return {
    ...result,
    user,
    onSave,
    onClose,
    dialog: screen.getByRole('dialog'),
    titleInput: screen.getByLabelText(/Activity Title/i),
    notesInput: screen.getByLabelText(/Notes \/ Description/i),
    durationInput: screen.getByLabelText(/Duration \(minutes\)/i),
    costInput: screen.getByLabelText(/Estimated Cost/i),
    saveButton: screen.queryByRole('button', {
      name: 'Save Activity',
    }),
  }
}

function getTag(tag) {
  return screen.getByRole('checkbox', {
    name: tag,
  })
}

function renderAddModal(props = {}) {
  return renderModal({
    mode: 'add',
    activity: undefined,
    ...props,
  })
}

function submitForm(dialog) {
  fireEvent.submit(dialog.querySelector('form'))
}

describe('ActivityDetailModal component', () => {
  beforeEach(() => {
    vi.mocked(useSettings).mockReturnValue({
      currency: 'EGP',
    })
  })

  describe('Rendering and dialog modes', () => {
    it.each([
      ['add', 'Add Activity'],
      ['edit', 'Edit Activity'],
      ['view', 'Activity Details'],
    ])('renders the correct heading in %s mode', (mode, heading) => {
      renderModal({ mode })

      expect(
        screen.getByRole('dialog', {
          name: heading,
        })
      ).toBeInTheDocument()
    })

    it('defaults to edit mode', () => {
      renderModal()

      expect(
        screen.getByRole('heading', {
          name: 'Edit Activity',
        })
      ).toBeInTheDocument()
    })

    it('renders a native dialog element', () => {
      const { dialog } = renderModal()

      expect(dialog.tagName).toBe('DIALOG')
    })

    it('opens the dialog when mounted', () => {
      const { dialog } = renderModal()

      expect(dialog.open).toBe(true)
    })

    it('renders all activity fields', () => {
      const { titleInput, notesInput, durationInput, costInput } = renderModal()

      expect(titleInput).toBeInTheDocument()
      expect(notesInput).toBeInTheDocument()
      expect(durationInput).toBeInTheDocument()
      expect(costInput).toBeInTheDocument()
    })

    it('renders all four category tags', () => {
      renderModal()

      expect(screen.getAllByRole('checkbox')).toHaveLength(4)

      TAGS.forEach((tag) => {
        expect(getTag(tag)).toBeInTheDocument()
      })
    })

    it('does not call callbacks on mount', () => {
      const { onSave, onClose } = renderModal()

      expect(onSave).not.toHaveBeenCalled()
      expect(onClose).not.toHaveBeenCalled()
    })
  })

  describe('Add mode', () => {
    it('starts with empty activity fields', () => {
      const { titleInput, notesInput, durationInput, costInput } = renderAddModal()

      expect(titleInput).toHaveValue('')
      expect(notesInput).toHaveValue('')
      expect(durationInput).toHaveValue(null)
      expect(costInput).toHaveValue(null)
    })

    it('starts with no selected categories', () => {
      renderAddModal()

      TAGS.forEach((tag) => {
        expect(getTag(tag)).not.toBeChecked()
      })
    })

    it('renders Save Activity', () => {
      const { saveButton } = renderAddModal()

      expect(saveButton).toBeEnabled()
    })

    it('renders Cancel', () => {
      renderAddModal()

      expect(
        screen.getByRole('button', {
          name: 'Cancel',
        })
      ).toBeInTheDocument()
    })

    it('creates an activity with valid form data', async () => {
      const { user, titleInput, notesInput, durationInput, costInput, saveButton, onSave } =
        renderAddModal()

      await user.type(titleInput, 'Museum Visit')
      await user.type(notesInput, 'Explore Egyptian history.')
      await user.type(durationInput, '120')
      await user.type(costInput, '500')
      await user.click(getTag('Sightseeing'))
      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledTimes(1)

      expect(onSave).toHaveBeenCalledWith({
        title: 'Museum Visit',
        notes: 'Explore Egyptian history.',
        duration: 120,
        cost: 500,
        tags: ['Sightseeing'],
      })
    })

    it('allows an activity without notes', async () => {
      const { user, titleInput, durationInput, costInput, saveButton, onSave } = renderAddModal()

      await user.type(titleInput, 'Walking Tour')
      await user.type(durationInput, '60')
      await user.type(costInput, '0')
      await user.click(getTag('Sightseeing'))
      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledWith({
        title: 'Walking Tour',
        notes: '',
        duration: 60,
        cost: 0,
        tags: ['Sightseeing'],
      })
    })
  })

  describe('Edit mode', () => {
    it('loads the existing activity values', () => {
      const { titleInput, notesInput, durationInput, costInput } = renderModal()

      expect(titleInput).toHaveValue(SAMPLE_ACTIVITY.title)
      expect(notesInput).toHaveValue(SAMPLE_ACTIVITY.notes)
      expect(durationInput).toHaveValue(90)
      expect(costInput).toHaveValue(600)
    })

    it('loads the existing selected tags', () => {
      renderModal()

      expect(getTag('Sightseeing')).toBeChecked()
      expect(getTag('Food')).not.toBeChecked()
    })

    it('saves edited activity data', async () => {
      const { user, titleInput, durationInput, costInput, saveButton, onSave } = renderModal()

      await user.clear(titleInput)
      await user.type(titleInput, 'Evening Nile Cruise')

      await user.clear(durationInput)
      await user.type(durationInput, '120')

      await user.clear(costInput)
      await user.type(costInput, '800')

      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledWith({
        title: 'Evening Nile Cruise',
        notes: SAMPLE_ACTIVITY.notes,
        duration: 120,
        cost: 800,
        tags: ['Sightseeing'],
      })
    })

    it('preserves unchanged form values when saving', async () => {
      const { user, saveButton, onSave } = renderModal()

      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledWith({
        title: SAMPLE_ACTIVITY.title,
        notes: SAMPLE_ACTIVITY.notes,
        duration: SAMPLE_ACTIVITY.duration,
        cost: SAMPLE_ACTIVITY.cost,
        tags: SAMPLE_ACTIVITY.tags,
      })
    })

    it('does not include internal metadata in the save payload', async () => {
      const { user, saveButton, onSave } = renderModal()

      await user.click(saveButton)

      const payload = onSave.mock.calls[0][0]

      expect(payload).not.toHaveProperty('id')
      expect(payload).not.toHaveProperty('version')
      expect(payload).not.toHaveProperty('lastModifiedAt')
    })

    it('does not modify the original activity object', async () => {
      const activity = structuredClone(SAMPLE_ACTIVITY)
      const original = structuredClone(activity)

      const { user, titleInput, saveButton } = renderModal({
        activity,
      })

      await user.clear(titleInput)
      await user.type(titleInput, 'Updated Activity')
      await user.click(getTag('Food'))
      await user.click(saveButton)

      expect(activity).toEqual(original)
    })
  })

  describe('View mode', () => {
    it('displays the original activity details', () => {
      const { titleInput, notesInput, durationInput, costInput } = renderModal({
        mode: 'view',
      })

      expect(titleInput).toHaveValue(SAMPLE_ACTIVITY.title)
      expect(notesInput).toHaveValue(SAMPLE_ACTIVITY.notes)
      expect(durationInput).toHaveValue(90)
      expect(costInput).toHaveValue('600 EGP')
    })

    it('makes every activity field read-only', () => {
      const { titleInput, notesInput, durationInput, costInput } = renderModal({
        mode: 'view',
      })

      const fields = [titleInput, notesInput, durationInput, costInput]

      fields.forEach((field) => {
        expect(field).toHaveAttribute('readonly')
      })
    })

    it('disables all category checkboxes', () => {
      renderModal({
        mode: 'view',
      })

      TAGS.forEach((tag) => {
        expect(getTag(tag)).toBeDisabled()
      })
    })

    it('preserves the selected categories in view mode', () => {
      renderModal({
        mode: 'view',
      })

      expect(getTag('Sightseeing')).toBeChecked()
      expect(getTag('Hotel')).not.toBeChecked()
    })

    it('does not render Save Activity', () => {
      const { saveButton } = renderModal({
        mode: 'view',
      })

      expect(saveButton).not.toBeInTheDocument()
    })

    it('renders Close instead of Cancel', () => {
      renderModal({
        mode: 'view',
      })

      expect(
        screen.getByRole('button', {
          name: 'Close',
          exact: true,
        })
      ).toBeInTheDocument()

      expect(
        screen.queryByRole('button', {
          name: 'Cancel',
        })
      ).not.toBeInTheDocument()
    })

    it('does not show the required-fields instruction', () => {
      renderModal({
        mode: 'view',
      })

      expect(screen.queryByText(/Fields marked with/i)).not.toBeInTheDocument()
    })

    it('ignores form submission in view mode', () => {
      const { dialog, onSave } = renderModal({
        mode: 'view',
      })

      submitForm(dialog)

      expect(onSave).not.toHaveBeenCalled()
    })

    it('prevents changing read-only text through typing', async () => {
      const { user, titleInput } = renderModal({
        mode: 'view',
      })

      await user.type(titleInput, 'Changed')

      expect(titleInput).toHaveValue(SAMPLE_ACTIVITY.title)
    })

    it('prevents changing disabled tags', async () => {
      const { user } = renderModal({
        mode: 'view',
      })

      await user.click(getTag('Food'))

      expect(getTag('Food')).not.toBeChecked()
    })
  })

  describe('Category selection', () => {
    it.each(TAGS)('allows selecting the %s category', async (tag) => {
      const { user } = renderAddModal()

      await user.click(getTag(tag))

      expect(getTag(tag)).toBeChecked()
    })

    it('allows selecting multiple categories', async () => {
      const { user } = renderAddModal()

      await user.click(getTag('Food'))
      await user.click(getTag('Sightseeing'))

      expect(getTag('Food')).toBeChecked()
      expect(getTag('Sightseeing')).toBeChecked()
    })

    it('allows deselecting an existing category', async () => {
      const { user } = renderModal()

      await user.click(getTag('Sightseeing'))

      expect(getTag('Sightseeing')).not.toBeChecked()
    })

    it('supports toggling a category repeatedly', async () => {
      const { user } = renderAddModal()

      await user.click(getTag('Hotel'))
      await user.click(getTag('Hotel'))
      await user.click(getTag('Hotel'))

      expect(getTag('Hotel')).toBeChecked()
    })

    it('saves multiple selected categories', async () => {
      const { user, saveButton, onSave } = renderModal()

      await user.click(getTag('Food'))
      await user.click(getTag('Hotel'))
      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: ['Sightseeing', 'Food', 'Hotel'],
        })
      )
    })

    it('does not save deselected categories', async () => {
      const { user, saveButton, onSave } = renderModal()

      await user.click(getTag('Sightseeing'))
      await user.click(getTag('Transit'))
      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: ['Transit'],
        })
      )
    })
  })

  describe('Title validation', () => {
    it.each(['', '   '])('rejects an invalid title "%s"', (title) => {
      const { dialog, titleInput, onSave } = renderModal()

      fireEvent.change(titleInput, {
        target: { value: title },
      })

      submitForm(dialog)

      expect(screen.getByText('Activity title is required.')).toBeInTheDocument()

      expect(onSave).not.toHaveBeenCalled()
    })

    it('rejects a title longer than 100 characters', () => {
      const { dialog, titleInput, onSave } = renderModal()

      fireEvent.change(titleInput, {
        target: {
          value: 'A'.repeat(101),
        },
      })

      submitForm(dialog)

      expect(screen.getByText('Title cannot exceed 100 characters.')).toBeInTheDocument()

      expect(onSave).not.toHaveBeenCalled()
    })

    it('accepts a title containing exactly 100 characters', () => {
      const { dialog, titleInput, onSave } = renderModal()

      const title = 'A'.repeat(100)

      fireEvent.change(titleInput, {
        target: { value: title },
      })

      submitForm(dialog)

      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ title }))
    })

    it('trims the title before saving', () => {
      const { dialog, titleInput, onSave } = renderModal()

      fireEvent.change(titleInput, {
        target: {
          value: '   Updated Activity   ',
        },
      })

      submitForm(dialog)

      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Updated Activity',
        })
      )
    })

    it('trims activity notes before saving', () => {
      const { dialog, notesInput, onSave } = renderModal()

      fireEvent.change(notesInput, {
        target: {
          value: '   Updated notes   ',
        },
      })

      submitForm(dialog)

      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          notes: 'Updated notes',
        })
      )
    })
  })

  describe('Duration validation', () => {
    it.each(['', '0', '-10', '1.5'])('rejects invalid duration "%s"', (duration) => {
      const { dialog, durationInput, onSave } = renderModal()

      fireEvent.change(durationInput, {
        target: { value: duration },
      })

      submitForm(dialog)

      expect(screen.getByText('Enter a positive whole number of minutes.')).toBeInTheDocument()

      expect(onSave).not.toHaveBeenCalled()
    })

    it.each([1, 60, 180, 1440])('accepts valid duration %i', (duration) => {
      const { dialog, durationInput, onSave } = renderModal()

      fireEvent.change(durationInput, {
        target: {
          value: String(duration),
        },
      })

      submitForm(dialog)

      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ duration }))
    })
  })

  describe('Cost validation', () => {
    it.each(['', '-1', '-500'])('rejects invalid cost "%s"', (cost) => {
      const { dialog, costInput, onSave } = renderModal()

      fireEvent.change(costInput, {
        target: { value: cost },
      })

      submitForm(dialog)

      expect(screen.getByText('Cost must be zero or greater.')).toBeInTheDocument()

      expect(onSave).not.toHaveBeenCalled()
    })

    it.each([0, 0.5, 100, 125.75, 100000])('accepts valid cost %s', (cost) => {
      const { dialog, costInput, onSave } = renderModal()

      fireEvent.change(costInput, {
        target: {
          value: String(cost),
        },
      })

      submitForm(dialog)

      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ cost }))
    })
  })

  describe('Category validation', () => {
    it('rejects an activity with no selected categories', async () => {
      const { user, saveButton, onSave } = renderModal()

      await user.click(getTag('Sightseeing'))
      await user.click(saveButton)

      expect(screen.getByText('Select at least one category.')).toBeInTheDocument()

      expect(onSave).not.toHaveBeenCalled()
    })

    it('clears the category error when a tag is selected', async () => {
      const { user, saveButton } = renderModal()

      await user.click(getTag('Sightseeing'))
      await user.click(saveButton)

      expect(screen.getByText('Select at least one category.')).toBeInTheDocument()

      await user.click(getTag('Food'))

      expect(screen.queryByText('Select at least one category.')).not.toBeInTheDocument()
    })
  })

  describe('Validation feedback', () => {
    it('displays all four errors for an empty form', async () => {
      const { user, saveButton, onSave } = renderAddModal()

      await user.click(saveButton)

      expect(screen.getAllByRole('alert')).toHaveLength(4)
      expect(onSave).not.toHaveBeenCalled()
    })

    it('marks invalid fields with aria-invalid', () => {
      const { dialog, titleInput, durationInput, costInput } = renderAddModal()

      submitForm(dialog)

      expect(titleInput).toHaveAttribute('aria-invalid', 'true')
      expect(durationInput).toHaveAttribute('aria-invalid', 'true')
      expect(costInput).toHaveAttribute('aria-invalid', 'true')
    })

    it('associates the title field with its error message', () => {
      const { dialog, titleInput } = renderAddModal()

      submitForm(dialog)

      expect(titleInput).toHaveAccessibleDescription('Activity title is required.')
    })

    it('associates the duration field with its error message', () => {
      const { dialog, durationInput } = renderAddModal()

      submitForm(dialog)

      expect(durationInput).toHaveAccessibleDescription('Enter a positive whole number of minutes.')
    })

    it('associates the cost field with its error message', () => {
      const { dialog, costInput } = renderAddModal()

      submitForm(dialog)

      expect(costInput).toHaveAccessibleDescription('Cost must be zero or greater.')
    })

    it('associates the category group with its error message', () => {
      const { dialog } = renderAddModal()

      submitForm(dialog)

      expect(
        screen.getByRole('group', {
          name: 'Category Tags',
        })
      ).toHaveAccessibleDescription('Select at least one category.')
    })

    it.each([
      ['titleInput', 'Valid title', 'Activity title is required.'],
      ['durationInput', '60', 'Enter a positive whole number of minutes.'],
      ['costInput', '100', 'Cost must be zero or greater.'],
    ])('clears the %s error after its value is changed', (field, value, errorMessage) => {
      const result = renderAddModal()

      submitForm(result.dialog)

      expect(screen.getByText(errorMessage)).toBeInTheDocument()

      fireEvent.change(result[field], {
        target: { value },
      })

      expect(screen.queryByText(errorMessage)).not.toBeInTheDocument()

      expect(result[field]).toHaveAttribute('aria-invalid', 'false')
    })

    it('preserves other field errors when one field is corrected', () => {
      const { dialog, titleInput } = renderAddModal()

      submitForm(dialog)

      fireEvent.change(titleInput, {
        target: {
          value: 'Valid Activity',
        },
      })

      expect(screen.getAllByRole('alert')).toHaveLength(3)
    })

    it('allows successful submission after correcting invalid data', async () => {
      const { user, titleInput, durationInput, costInput, saveButton, onSave } = renderAddModal()

      await user.click(saveButton)

      expect(onSave).not.toHaveBeenCalled()

      fireEvent.change(titleInput, {
        target: {
          value: 'Museum Visit',
        },
      })

      fireEvent.change(durationInput, {
        target: {
          value: '120',
        },
      })

      fireEvent.change(costInput, {
        target: {
          value: '500',
        },
      })

      await user.click(getTag('Sightseeing'))
      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledTimes(1)
      expect(screen.queryAllByRole('alert')).toHaveLength(0)
    })
  })

  describe('Currency handling', () => {
    it('uses EGP for the editable cost field', () => {
      renderModal()

      expect(screen.getByLabelText(/Estimated Cost \(EGP\)/i)).toHaveValue(600)
    })

    it('does not show conversion information for EGP', () => {
      renderModal()

      expect(screen.queryByText(/Approx\./i)).not.toBeInTheDocument()

      expect(screen.queryByText('Enter the original cost in EGP.')).not.toBeInTheDocument()
    })

    it.each([
      ['USD', '12 USD'],
      ['EUR', '10.91 EUR'],
    ])('displays converted cost in %s in view mode', (currency, expected) => {
      vi.mocked(useSettings).mockReturnValue({
        currency,
      })

      const { costInput } = renderModal({
        mode: 'view',
      })

      expect(costInput).toHaveValue(expected)

      expect(screen.getByText('Original cost: 600 EGP')).toBeInTheDocument()
    })

    it.each([
      ['USD', '12 USD'],
      ['EUR', '10.91 EUR'],
    ])('displays an approximate %s conversion in edit mode', (currency, expected) => {
      vi.mocked(useSettings).mockReturnValue({
        currency,
      })

      const { costInput } = renderModal()

      expect(costInput).toHaveValue(600)

      expect(screen.getByText(`Approx. ${expected}`)).toBeInTheDocument()

      expect(screen.getByText('Enter the original cost in EGP.')).toBeInTheDocument()
    })

    it('updates the currency conversion when cost changes', () => {
      vi.mocked(useSettings).mockReturnValue({
        currency: 'USD',
      })

      const { costInput } = renderModal()

      fireEvent.change(costInput, {
        target: {
          value: '1000',
        },
      })

      expect(screen.getByText('Approx. 20 USD')).toBeInTheDocument()
    })

    it('does not show an approximate conversion for empty cost', () => {
      vi.mocked(useSettings).mockReturnValue({
        currency: 'USD',
      })

      renderAddModal()

      expect(screen.queryByText(/Approx\./i)).not.toBeInTheDocument()
    })

    it('does not show an approximate conversion for negative cost', () => {
      vi.mocked(useSettings).mockReturnValue({
        currency: 'USD',
      })

      const { costInput } = renderModal()

      fireEvent.change(costInput, {
        target: {
          value: '-100',
        },
      })

      expect(screen.queryByText(/Approx\./i)).not.toBeInTheDocument()
    })

    it('displays currency conversion for zero cost', () => {
      vi.mocked(useSettings).mockReturnValue({
        currency: 'USD',
      })

      const { costInput } = renderModal()

      fireEvent.change(costInput, {
        target: {
          value: '0',
        },
      })

      expect(screen.getByText('Approx. 0 USD')).toBeInTheDocument()
    })

    it('always saves cost in the original EGP amount', async () => {
      vi.mocked(useSettings).mockReturnValue({
        currency: 'USD',
      })

      const { user, saveButton, onSave } = renderModal()

      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          cost: 600,
        })
      )
    })

    it('announces currency conversion changes through an aria-live region', () => {
      vi.mocked(useSettings).mockReturnValue({
        currency: 'USD',
      })

      renderModal()

      expect(screen.getByText('Approx. 12 USD')).toHaveAttribute('aria-live', 'polite')
    })

    it('associates the cost field with currency instructions', () => {
      vi.mocked(useSettings).mockReturnValue({
        currency: 'USD',
      })

      const { costInput } = renderModal()

      expect(costInput).toHaveAccessibleDescription('Enter the original cost in EGP.')
    })

    it('includes currency instructions and validation error together', () => {
      vi.mocked(useSettings).mockReturnValue({
        currency: 'USD',
      })

      const { dialog, costInput } = renderModal()

      fireEvent.change(costInput, {
        target: {
          value: '-100',
        },
      })

      submitForm(dialog)

      expect(costInput).toHaveAccessibleDescription(
        'Enter the original cost in EGP. Cost must be zero or greater.'
      )
    })

    it('does not display an original-cost note in EGP view mode', () => {
      renderModal({
        mode: 'view',
      })

      expect(screen.queryByText(/Original cost:/i)).not.toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('provides an accessible dialog name', () => {
      const { dialog } = renderModal()

      expect(dialog).toHaveAccessibleName('Edit Activity')
    })

    it('provides a descriptive accessible name for the close button', () => {
      renderModal()

      expect(
        screen.getByRole('button', {
          name: 'Close activity dialog',
        })
      ).toBeInTheDocument()
    })

    it('marks mandatory fields as required', () => {
      const { titleInput, durationInput, costInput, notesInput } = renderModal()

      expect(titleInput).toBeRequired()
      expect(durationInput).toBeRequired()
      expect(costInput).toBeRequired()
      expect(notesInput).not.toBeRequired()
    })

    it('renders the required-fields instruction in edit mode', () => {
      renderModal()

      expect(screen.getByText('Fields marked with * are required.')).toBeInTheDocument()
    })

    it('does not mark read-only fields as required', () => {
      const { titleInput, durationInput, costInput } = renderModal({
        mode: 'view',
      })

      expect(titleInput).not.toBeRequired()
      expect(durationInput).not.toBeRequired()
      expect(costInput).not.toBeRequired()
    })

    it('groups the category controls using an accessible fieldset', () => {
      renderModal()

      const group = screen.getByRole('group', {
        name: 'Category Tags',
      })

      expect(within(group).getAllByRole('checkbox')).toHaveLength(4)
    })

    it('defines numeric duration constraints', () => {
      const { durationInput } = renderModal()

      expect(durationInput).toHaveAttribute('type', 'number')
      expect(durationInput).toHaveAttribute('min', '1')
      expect(durationInput).toHaveAttribute('step', '1')
      expect(durationInput).toHaveAttribute('inputmode', 'numeric')
    })

    it('defines decimal cost constraints', () => {
      const { costInput } = renderModal()

      expect(costInput).toHaveAttribute('type', 'number')
      expect(costInput).toHaveAttribute('min', '0')
      expect(costInput).toHaveAttribute('step', '0.01')
      expect(costInput).toHaveAttribute('inputmode', 'decimal')
    })

    it('starts without validation errors', () => {
      const { titleInput, durationInput, costInput } = renderModal()

      expect(screen.queryAllByRole('alert')).toHaveLength(0)
      expect(titleInput).toHaveAttribute('aria-invalid', 'false')
      expect(durationInput).toHaveAttribute('aria-invalid', 'false')
      expect(costInput).toHaveAttribute('aria-invalid', 'false')
    })
  })

  describe('Closing and cancelling', () => {
    it.each(['add', 'edit', 'view'])(
      'closes the dialog through the header button in %s mode',
      async (mode) => {
        const { user, onClose, onSave } = renderModal({
          mode,
        })

        await user.click(
          screen.getByRole('button', {
            name: 'Close activity dialog',
          })
        )

        expect(onClose).toHaveBeenCalledTimes(1)
        expect(onSave).not.toHaveBeenCalled()
      }
    )

    it('calls onClose when Cancel is clicked', async () => {
      const { user, onClose, onSave } = renderModal()

      await user.click(
        screen.getByRole('button', {
          name: 'Cancel',
        })
      )

      expect(onClose).toHaveBeenCalledTimes(1)
      expect(onSave).not.toHaveBeenCalled()
    })

    it('discards unsaved editing when cancelling', async () => {
      const { user, titleInput, onSave, onClose } = renderModal()

      fireEvent.change(titleInput, {
        target: {
          value: 'Unsaved Changes',
        },
      })

      await user.click(
        screen.getByRole('button', {
          name: 'Cancel',
        })
      )

      expect(onClose).toHaveBeenCalledTimes(1)
      expect(onSave).not.toHaveBeenCalled()
    })

    it('calls onClose from the footer in view mode', async () => {
      const { user, onClose } = renderModal({
        mode: 'view',
      })

      await user.click(
        screen.getByRole('button', {
          name: 'Close',
          exact: true,
        })
      )

      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('calls onClose on a native cancel event', () => {
      const { dialog, onClose, onSave } = renderModal()

      const event = new Event('cancel', {
        bubbles: true,
        cancelable: true,
      })

      fireEvent(dialog, event)

      expect(onClose).toHaveBeenCalledTimes(1)
      expect(onSave).not.toHaveBeenCalled()
      expect(event.defaultPrevented).toBe(true)
    })

    it('does not call onClose when saving valid data', async () => {
      const { user, saveButton, onClose, onSave } = renderModal()

      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledTimes(1)
      expect(onClose).not.toHaveBeenCalled()
    })
  })

  describe('Dialog lifecycle', () => {
    it('calls showModal when mounted', () => {
      const showModalMock = vi.spyOn(HTMLDialogElement.prototype, 'showModal')

      renderModal()

      expect(showModalMock).toHaveBeenCalledTimes(1)
    })

    it('calls close when unmounted', () => {
      const closeMock = vi.spyOn(HTMLDialogElement.prototype, 'close')

      const { unmount } = renderModal()

      unmount()

      expect(closeMock).toHaveBeenCalledTimes(1)
    })

    it('does not close an already closed dialog during cleanup', () => {
      const closeMock = vi.spyOn(HTMLDialogElement.prototype, 'close')

      const { dialog, unmount } = renderModal()

      dialog.removeAttribute('open')

      unmount()

      expect(closeMock).not.toHaveBeenCalled()
    })

    it('removes the dialog from the document when unmounted', () => {
      const { unmount } = renderModal()

      unmount()

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('does not call onSave or onClose during cleanup', () => {
      const { unmount, onSave, onClose } = renderModal()

      unmount()

      expect(onSave).not.toHaveBeenCalled()
      expect(onClose).not.toHaveBeenCalled()
    })
  })
})
