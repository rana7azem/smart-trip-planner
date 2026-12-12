import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import InlineEditor from '../../components/InlineEditor'

function renderEditor(props = {}) {
  const onSave = vi.fn()
  const onCancel = vi.fn()
  const user = userEvent.setup()

  const result = render(
    <InlineEditor value="Day 1 - Arrival" onSave={onSave} onCancel={onCancel} {...props} />
  )

  return {
    ...result,
    user,
    onSave,
    onCancel,
    input: screen.getByRole('textbox'),
    saveButton: screen.getByRole('button', { name: 'Save' }),
    cancelButton: screen.getByRole('button', { name: 'Cancel' }),
  }
}

describe('InlineEditor component', () => {
  describe('Rendering', () => {
    it('renders a text input', () => {
      const { input } = renderEditor()

      expect(input).toBeInTheDocument()
    })

    it('renders the initial value', () => {
      const { input } = renderEditor()

      expect(input).toHaveValue('Day 1 - Arrival')
    })

    it('supports a custom initial value', () => {
      const { input } = renderEditor({
        value: 'Explore Cairo',
      })

      expect(input).toHaveValue('Explore Cairo')
    })

    it('renders the Save button', () => {
      const { saveButton } = renderEditor()

      expect(saveButton).toBeInTheDocument()
    })

    it('renders the Cancel button', () => {
      const { cancelButton } = renderEditor()

      expect(cancelButton).toBeInTheDocument()
    })

    it('does not call callbacks during rendering', () => {
      const { onSave, onCancel } = renderEditor()

      expect(onSave).not.toHaveBeenCalled()
      expect(onCancel).not.toHaveBeenCalled()
    })
  })

  describe('Accessibility', () => {
    it('provides a default accessible input label', () => {
      renderEditor()

      expect(screen.getByRole('textbox', { name: 'Title' })).toBeInTheDocument()
    })

    it('supports a custom accessible input label', () => {
      renderEditor({
        label: 'Day title',
      })

      expect(screen.getByRole('textbox', { name: 'Day title' })).toBeInTheDocument()
    })

    it('automatically focuses the input', () => {
      const { input } = renderEditor()

      expect(input).toHaveFocus()
    })

    it('marks the input as required', () => {
      const { input } = renderEditor()

      expect(input).toBeRequired()
    })

    it('defines the input as a text field', () => {
      const { input } = renderEditor()

      expect(input).toHaveAttribute('type', 'text')
    })

    it('defines Save as a submit button', () => {
      const { saveButton } = renderEditor()

      expect(saveButton).toHaveAttribute('type', 'submit')
    })

    it('defines Cancel as a regular button', () => {
      const { cancelButton } = renderEditor()

      expect(cancelButton).toHaveAttribute('type', 'button')
    })

    it('supports keyboard navigation between controls', async () => {
      const { user, input, saveButton, cancelButton } = renderEditor()

      expect(input).toHaveFocus()

      await user.tab()

      expect(saveButton).toHaveFocus()

      await user.tab()

      expect(cancelButton).toHaveFocus()
    })

    it('supports reverse keyboard navigation', async () => {
      const { user, saveButton, cancelButton } = renderEditor()

      await user.tab()
      await user.tab()

      expect(cancelButton).toHaveFocus()

      await user.tab({ shift: true })

      expect(saveButton).toHaveFocus()
    })
  })

  describe('Editing', () => {
    it('updates the input value when typing', async () => {
      const { user, input } = renderEditor()

      await user.clear(input)
      await user.type(input, 'New Day Title')

      expect(input).toHaveValue('New Day Title')
    })

    it('allows the user to clear the input', async () => {
      const { user, input } = renderEditor()

      await user.clear(input)

      expect(input).toHaveValue('')
    })

    it('does not save automatically while typing', async () => {
      const { user, input, onSave } = renderEditor()

      await user.clear(input)
      await user.type(input, 'Updated Title')

      expect(onSave).not.toHaveBeenCalled()
    })

    it('supports Arabic text', async () => {
      const { user, input } = renderEditor()

      await user.clear(input)
      await user.type(input, 'رحلة القاهرة')

      expect(input).toHaveValue('رحلة القاهرة')
    })

    it('supports numbers and special characters', async () => {
      const { user, input } = renderEditor()

      await user.clear(input)
      await user.type(input, 'Day 2 - Cairo & Giza (2026)')

      expect(input).toHaveValue('Day 2 - Cairo & Giza (2026)')
    })
  })

  describe('Saving', () => {
    it('enables Save when the initial value is valid', () => {
      const { saveButton } = renderEditor()

      expect(saveButton).toBeEnabled()
    })

    it('saves the current title when Save is clicked', async () => {
      const { user, saveButton, onSave } = renderEditor()

      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledTimes(1)
      expect(onSave).toHaveBeenCalledWith('Day 1 - Arrival')
    })

    it('saves an updated title', async () => {
      const { user, input, saveButton, onSave } = renderEditor()

      await user.clear(input)
      await user.type(input, 'Explore Alexandria')
      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledWith('Explore Alexandria')
    })

    it('trims leading whitespace before saving', async () => {
      const { user, input, saveButton, onSave } = renderEditor()

      await user.clear(input)
      await user.type(input, '   Cairo Trip')
      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledWith('Cairo Trip')
    })

    it('trims trailing whitespace before saving', async () => {
      const { user, input, saveButton, onSave } = renderEditor()

      await user.clear(input)
      await user.type(input, 'Cairo Trip   ')
      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledWith('Cairo Trip')
    })

    it('trims whitespace on both sides before saving', async () => {
      const { user, input, saveButton, onSave } = renderEditor()

      await user.clear(input)
      await user.type(input, '   Cairo Trip   ')
      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledWith('Cairo Trip')
    })

    it('preserves whitespace inside the title', async () => {
      const { user, input, saveButton, onSave } = renderEditor()

      await user.clear(input)
      await user.type(input, 'Day 2 - Explore Cairo')
      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledWith('Day 2 - Explore Cairo')
    })

    it('supports submitting the form with Enter', async () => {
      const { user, input, onSave } = renderEditor()

      await user.clear(input)
      await user.type(input, 'New Title')
      await user.keyboard('{Enter}')

      expect(onSave).toHaveBeenCalledTimes(1)
      expect(onSave).toHaveBeenCalledWith('New Title')
    })

    it('does not call onCancel when saving', async () => {
      const { user, saveButton, onCancel } = renderEditor()

      await user.click(saveButton)

      expect(onCancel).not.toHaveBeenCalled()
    })

    it('does not submit the form more than once per click', async () => {
      const { user, saveButton, onSave } = renderEditor()

      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledTimes(1)
    })
  })

  describe('Validation', () => {
    it('disables Save when the initial value is empty', () => {
      const { saveButton } = renderEditor({
        value: '',
      })

      expect(saveButton).toBeDisabled()
    })

    it('disables Save for an initial whitespace-only title', () => {
      const { saveButton } = renderEditor({
        value: '   ',
      })

      expect(saveButton).toBeDisabled()
    })

    it('disables Save after clearing the input', async () => {
      const { user, input, saveButton } = renderEditor()

      await user.clear(input)

      expect(saveButton).toBeDisabled()
    })

    it('disables Save for whitespace-only input', async () => {
      const { user, input, saveButton } = renderEditor()

      await user.clear(input)
      await user.type(input, '   ')

      expect(saveButton).toBeDisabled()
    })

    it('does not save an empty title', async () => {
      const { user, input, saveButton, onSave } = renderEditor()

      await user.clear(input)
      await user.click(saveButton)

      expect(onSave).not.toHaveBeenCalled()
    })

    it('does not save a whitespace-only title', async () => {
      const { user, input, saveButton, onSave } = renderEditor()

      await user.clear(input)
      await user.type(input, '   ')
      await user.click(saveButton)

      expect(onSave).not.toHaveBeenCalled()
    })

    it('does not save an empty title when Enter is pressed', async () => {
      const { user, input, onSave } = renderEditor()

      await user.clear(input)
      await user.keyboard('{Enter}')

      expect(onSave).not.toHaveBeenCalled()
    })

    it('rejects a whitespace-only direct form submission', () => {
      const { input, onSave } = renderEditor({
        value: '   ',
      })

      fireEvent.submit(input.closest('form'))

      expect(onSave).not.toHaveBeenCalled()
    })

    it('enables Save again after entering valid text', async () => {
      const { user, input, saveButton } = renderEditor()

      await user.clear(input)

      expect(saveButton).toBeDisabled()

      await user.type(input, 'Valid Title')

      expect(saveButton).toBeEnabled()
    })

    it('accepts a single non-whitespace character', async () => {
      const { user, input, saveButton, onSave } = renderEditor()

      await user.clear(input)
      await user.type(input, 'A')

      expect(saveButton).toBeEnabled()

      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledWith('A')
    })
  })

  describe('Maximum title length', () => {
    it('defines a maximum input length of 80 characters', () => {
      const { input } = renderEditor()

      expect(input).toHaveAttribute('maxlength', '80')
    })

    it('accepts exactly 80 characters', async () => {
      const { user, input } = renderEditor({
        value: '',
      })

      const title = 'A'.repeat(80)

      await user.type(input, title)

      expect(input).toHaveValue(title)
    })

    it('prevents typing more than 80 characters', async () => {
      const { user, input } = renderEditor({
        value: '',
      })

      await user.type(input, 'A'.repeat(100))

      expect(input).toHaveValue('A'.repeat(80))
    })

    it('saves a title containing exactly 80 characters', async () => {
      const { user, input, saveButton, onSave } = renderEditor({
        value: '',
      })

      const title = 'A'.repeat(80)

      await user.type(input, title)
      await user.click(saveButton)

      expect(onSave).toHaveBeenCalledWith(title)
    })
  })

  describe('Cancel operation', () => {
    it('calls onCancel when Cancel is clicked', async () => {
      const { user, cancelButton, onCancel } = renderEditor()

      await user.click(cancelButton)

      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    it('does not save when Cancel is clicked', async () => {
      const { user, cancelButton, onSave } = renderEditor()

      await user.click(cancelButton)

      expect(onSave).not.toHaveBeenCalled()
    })

    it('allows cancellation after editing the title', async () => {
      const { user, input, cancelButton, onCancel, onSave } = renderEditor()

      await user.clear(input)
      await user.type(input, 'Unsaved Title')
      await user.click(cancelButton)

      expect(onCancel).toHaveBeenCalledTimes(1)
      expect(onSave).not.toHaveBeenCalled()
    })

    it('keeps Cancel enabled when the title is empty', async () => {
      const { user, input, cancelButton } = renderEditor()

      await user.clear(input)

      expect(cancelButton).toBeEnabled()
    })

    it('allows cancellation when the title is invalid', async () => {
      const { user, cancelButton, onCancel } = renderEditor({
        value: '',
      })

      await user.click(cancelButton)

      expect(onCancel).toHaveBeenCalledTimes(1)
    })
  })

  describe('Escape keyboard shortcut', () => {
    it('calls onCancel when Escape is pressed', async () => {
      const { user, onCancel } = renderEditor()

      await user.keyboard('{Escape}')

      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    it('does not save when Escape is pressed', async () => {
      const { user, onSave } = renderEditor()

      await user.keyboard('{Escape}')

      expect(onSave).not.toHaveBeenCalled()
    })

    it('supports Escape after editing the title', async () => {
      const { user, input, onCancel, onSave } = renderEditor()

      await user.clear(input)
      await user.type(input, 'Unsaved Changes')
      await user.keyboard('{Escape}')

      expect(onCancel).toHaveBeenCalledTimes(1)
      expect(onSave).not.toHaveBeenCalled()
    })

    it('supports Escape when the input is empty', async () => {
      const { user, input, onCancel } = renderEditor()

      await user.clear(input)
      await user.keyboard('{Escape}')

      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    it('prevents Escape from propagating to the parent', () => {
      const parentKeyDown = vi.fn()
      const onCancel = vi.fn()

      render(
        <div onKeyDown={parentKeyDown}>
          <InlineEditor value="Day 1" onSave={vi.fn()} onCancel={onCancel} />
        </div>
      )

      fireEvent.keyDown(screen.getByRole('textbox'), {
        key: 'Escape',
      })

      expect(onCancel).toHaveBeenCalledTimes(1)
      expect(parentKeyDown).not.toHaveBeenCalled()
    })

    it('prevents the default Escape behavior', () => {
      const { input } = renderEditor()

      const result = fireEvent.keyDown(input, {
        key: 'Escape',
      })

      expect(result).toBe(false)
    })

    it('does not cancel when an unrelated key is pressed', async () => {
      const { user, onCancel } = renderEditor()

      await user.keyboard('{ArrowLeft}')

      expect(onCancel).not.toHaveBeenCalled()
    })
  })
})
