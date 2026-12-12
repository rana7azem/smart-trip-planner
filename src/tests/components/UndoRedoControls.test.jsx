import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import UndoRedoControls from '../../components/UndoRedoControls'
import { useTrip } from '../../context/TripContext'

vi.mock('../../context/TripContext', () => ({
  useTrip: vi.fn(),
}))

function renderControls(overrides = {}) {
  const user = userEvent.setup()
  const dispatch = vi.fn()

  const contextValue = {
    dispatch,
    canUndo: false,
    canRedo: false,
    ...overrides,
  }

  vi.mocked(useTrip).mockReturnValue(contextValue)

  const result = render(<UndoRedoControls />)

  return {
    ...result,
    user,
    dispatch,
    contextValue,
    undoButton: screen.getByRole('button', {
      name: 'Undo last change',
    }),
    redoButton: screen.getByRole('button', {
      name: 'Redo last change',
    }),
  }
}

describe('UndoRedoControls component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Rendering', () => {
    it('renders the Undo button', () => {
      const { undoButton } = renderControls()

      expect(undoButton).toBeInTheDocument()
    })

    it('renders the Redo button', () => {
      const { redoButton } = renderControls()

      expect(redoButton).toBeInTheDocument()
    })

    it('renders exactly two buttons', () => {
      renderControls()

      expect(screen.getAllByRole('button')).toHaveLength(2)
    })

    it('renders the Undo label', () => {
      const { undoButton } = renderControls()

      expect(undoButton).toHaveTextContent('Undo')
    })

    it('renders the Redo label', () => {
      const { redoButton } = renderControls()

      expect(redoButton).toHaveTextContent('Redo')
    })

    it('does not dispatch an action during rendering', () => {
      const { dispatch } = renderControls()

      expect(dispatch).not.toHaveBeenCalled()
    })
  })

  describe('Button availability', () => {
    it.each([
      [false, false],
      [true, false],
      [false, true],
      [true, true],
    ])('handles canUndo=%s and canRedo=%s correctly', (canUndo, canRedo) => {
      const { undoButton, redoButton } = renderControls({
        canUndo,
        canRedo,
      })

      if (canUndo) {
        expect(undoButton).toBeEnabled()
      } else {
        expect(undoButton).toBeDisabled()
      }

      if (canRedo) {
        expect(redoButton).toBeEnabled()
      } else {
        expect(redoButton).toBeDisabled()
      }
    })

    it('disables Undo when no previous state exists', () => {
      const { undoButton } = renderControls()

      expect(undoButton).toBeDisabled()
    })

    it('disables Redo when no future state exists', () => {
      const { redoButton } = renderControls()

      expect(redoButton).toBeDisabled()
    })
  })

  describe('Undo operation', () => {
    it('dispatches an UNDO action when Undo is clicked', async () => {
      const { user, undoButton, dispatch } = renderControls({
        canUndo: true,
      })

      await user.click(undoButton)

      expect(dispatch).toHaveBeenCalledWith({
        type: 'UNDO',
      })
    })

    it('dispatches Undo exactly once per click', async () => {
      const { user, undoButton, dispatch } = renderControls({
        canUndo: true,
      })

      await user.click(undoButton)

      expect(dispatch).toHaveBeenCalledTimes(1)
    })

    it('does not dispatch REDO when Undo is clicked', async () => {
      const { user, undoButton, dispatch } = renderControls({
        canUndo: true,
        canRedo: true,
      })

      await user.click(undoButton)

      expect(dispatch).not.toHaveBeenCalledWith({
        type: 'REDO',
      })
    })

    it('does not dispatch when Undo is disabled', async () => {
      const { user, undoButton, dispatch } = renderControls()

      await user.click(undoButton)

      expect(dispatch).not.toHaveBeenCalled()
    })

    it('supports repeated Undo clicks while Undo is enabled', async () => {
      const { user, undoButton, dispatch } = renderControls({
        canUndo: true,
      })

      await user.click(undoButton)
      await user.click(undoButton)
      await user.click(undoButton)

      expect(dispatch).toHaveBeenCalledTimes(3)

      expect(dispatch.mock.calls).toEqual([
        [{ type: 'UNDO' }],
        [{ type: 'UNDO' }],
        [{ type: 'UNDO' }],
      ])
    })
  })

  describe('Redo operation', () => {
    it('dispatches a REDO action when Redo is clicked', async () => {
      const { user, redoButton, dispatch } = renderControls({
        canRedo: true,
      })

      await user.click(redoButton)

      expect(dispatch).toHaveBeenCalledWith({
        type: 'REDO',
      })
    })

    it('dispatches Redo exactly once per click', async () => {
      const { user, redoButton, dispatch } = renderControls({
        canRedo: true,
      })

      await user.click(redoButton)

      expect(dispatch).toHaveBeenCalledTimes(1)
    })

    it('does not dispatch UNDO when Redo is clicked', async () => {
      const { user, redoButton, dispatch } = renderControls({
        canUndo: true,
        canRedo: true,
      })

      await user.click(redoButton)

      expect(dispatch).not.toHaveBeenCalledWith({
        type: 'UNDO',
      })
    })

    it('does not dispatch when Redo is disabled', async () => {
      const { user, redoButton, dispatch } = renderControls()

      await user.click(redoButton)

      expect(dispatch).not.toHaveBeenCalled()
    })

    it('supports repeated Redo clicks while Redo is enabled', async () => {
      const { user, redoButton, dispatch } = renderControls({
        canRedo: true,
      })

      await user.click(redoButton)
      await user.click(redoButton)
      await user.click(redoButton)

      expect(dispatch.mock.calls).toEqual([
        [{ type: 'REDO' }],
        [{ type: 'REDO' }],
        [{ type: 'REDO' }],
      ])
    })
  })

  describe('Combined operations', () => {
    it('dispatches Undo followed by Redo in the correct order', async () => {
      const { user, undoButton, redoButton, dispatch } = renderControls({
        canUndo: true,
        canRedo: true,
      })

      await user.click(undoButton)
      await user.click(redoButton)

      expect(dispatch.mock.calls).toEqual([[{ type: 'UNDO' }], [{ type: 'REDO' }]])
    })

    it('dispatches Redo followed by Undo in the correct order', async () => {
      const { user, undoButton, redoButton, dispatch } = renderControls({
        canUndo: true,
        canRedo: true,
      })

      await user.click(redoButton)
      await user.click(undoButton)

      expect(dispatch.mock.calls).toEqual([[{ type: 'REDO' }], [{ type: 'UNDO' }]])
    })

    it('ignores both buttons when history is unavailable', async () => {
      const { user, undoButton, redoButton, dispatch } = renderControls()

      await user.click(undoButton)
      await user.click(redoButton)

      expect(dispatch).not.toHaveBeenCalled()
    })
  })

  describe('Accessibility', () => {
    it('provides an accessible history controls group', () => {
      renderControls()

      expect(
        screen.getByRole('group', {
          name: 'Edit history controls',
        })
      ).toBeInTheDocument()
    })

    it('places both buttons inside the accessible group', () => {
      renderControls()

      const group = screen.getByRole('group', {
        name: 'Edit history controls',
      })

      expect(within(group).getAllByRole('button')).toHaveLength(2)
    })

    it('provides a descriptive accessible name for Undo', () => {
      const { undoButton } = renderControls()

      expect(undoButton).toHaveAccessibleName('Undo last change')
    })

    it('provides a descriptive accessible name for Redo', () => {
      const { redoButton } = renderControls()

      expect(redoButton).toHaveAccessibleName('Redo last change')
    })

    it('declares the Undo keyboard shortcuts', () => {
      const { undoButton } = renderControls()

      expect(undoButton).toHaveAttribute('aria-keyshortcuts', 'Control+Z Meta+Z')
    })

    it('declares the Redo keyboard shortcuts', () => {
      const { redoButton } = renderControls()

      expect(redoButton).toHaveAttribute('aria-keyshortcuts', 'Control+Shift+Z Meta+Shift+Z')
    })

    it('provides a tooltip for Undo', () => {
      const { undoButton } = renderControls()

      expect(undoButton).toHaveAttribute('title', 'Undo (Ctrl+Z)')
    })

    it('provides a tooltip for Redo', () => {
      const { redoButton } = renderControls()

      expect(redoButton).toHaveAttribute('title', 'Redo (Ctrl+Shift+Z)')
    })

    it('hides the Undo icon from assistive technology', () => {
      renderControls()

      expect(screen.getByText('↶')).toHaveAttribute('aria-hidden', 'true')
    })

    it('hides the Redo icon from assistive technology', () => {
      renderControls()

      expect(screen.getByText('↷')).toHaveAttribute('aria-hidden', 'true')
    })

    it('uses non-submit buttons for both actions', () => {
      const { undoButton, redoButton } = renderControls()

      expect(undoButton).toHaveAttribute('type', 'button')
      expect(redoButton).toHaveAttribute('type', 'button')
    })
  })

  describe('Keyboard interaction', () => {
    it('moves focus to Undo first when both buttons are enabled', async () => {
      const { user, undoButton } = renderControls({
        canUndo: true,
        canRedo: true,
      })

      await user.tab()

      expect(undoButton).toHaveFocus()
    })

    it('moves focus from Undo to Redo using Tab', async () => {
      const { user, undoButton, redoButton } = renderControls({
        canUndo: true,
        canRedo: true,
      })

      undoButton.focus()

      await user.tab()

      expect(redoButton).toHaveFocus()
    })

    it('moves focus from Redo to Undo using Shift and Tab', async () => {
      const { user, undoButton, redoButton } = renderControls({
        canUndo: true,
        canRedo: true,
      })

      redoButton.focus()

      await user.tab({ shift: true })

      expect(undoButton).toHaveFocus()
    })

    it('skips disabled Undo during keyboard navigation', async () => {
      const { user, redoButton } = renderControls({
        canUndo: false,
        canRedo: true,
      })

      await user.tab()

      expect(redoButton).toHaveFocus()
    })

    it('skips disabled Redo during keyboard navigation', async () => {
      const { user, undoButton, redoButton } = renderControls({
        canUndo: true,
        canRedo: false,
      })

      undoButton.focus()

      await user.tab()

      expect(redoButton).not.toHaveFocus()
    })

    it('skips both buttons when they are disabled', async () => {
      const { user, undoButton, redoButton } = renderControls()

      await user.tab()

      expect(undoButton).not.toHaveFocus()
      expect(redoButton).not.toHaveFocus()
    })

    it.each(['{Enter}', ' '])('activates Undo using keyboard input %s', async (key) => {
      const { user, undoButton, dispatch } = renderControls({
        canUndo: true,
      })

      undoButton.focus()

      await user.keyboard(key)

      expect(dispatch).toHaveBeenCalledTimes(1)

      expect(dispatch).toHaveBeenCalledWith({
        type: 'UNDO',
      })
    })

    it.each(['{Enter}', ' '])('activates Redo using keyboard input %s', async (key) => {
      const { user, redoButton, dispatch } = renderControls({
        canRedo: true,
      })

      redoButton.focus()

      await user.keyboard(key)

      expect(dispatch).toHaveBeenCalledTimes(1)

      expect(dispatch).toHaveBeenCalledWith({
        type: 'REDO',
      })
    })

    it('does not dispatch actions during Tab navigation', async () => {
      const { user, dispatch } = renderControls({
        canUndo: true,
        canRedo: true,
      })

      await user.tab()
      await user.tab()

      expect(dispatch).not.toHaveBeenCalled()
    })
  })

  describe('Context updates', () => {
    it('enables Undo when history becomes available', () => {
      const { rerender, undoButton, contextValue } = renderControls()

      expect(undoButton).toBeDisabled()

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        canUndo: true,
      })

      rerender(<UndoRedoControls />)

      expect(undoButton).toBeEnabled()
    })

    it('enables Redo when future history becomes available', () => {
      const { rerender, redoButton, contextValue } = renderControls()

      expect(redoButton).toBeDisabled()

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        canRedo: true,
      })

      rerender(<UndoRedoControls />)

      expect(redoButton).toBeEnabled()
    })

    it('disables Undo when previous history is exhausted', () => {
      const { rerender, undoButton, contextValue } = renderControls({
        canUndo: true,
      })

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        canUndo: false,
      })

      rerender(<UndoRedoControls />)

      expect(undoButton).toBeDisabled()
    })

    it('disables Redo when future history is exhausted', () => {
      const { rerender, redoButton, contextValue } = renderControls({
        canRedo: true,
      })

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        canRedo: false,
      })

      rerender(<UndoRedoControls />)

      expect(redoButton).toBeDisabled()
    })

    it('updates both button states after an Undo operation', () => {
      const { rerender, undoButton, redoButton, contextValue } = renderControls({
        canUndo: true,
        canRedo: false,
      })

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        canUndo: false,
        canRedo: true,
      })

      rerender(<UndoRedoControls />)

      expect(undoButton).toBeDisabled()
      expect(redoButton).toBeEnabled()
    })

    it('updates both button states after a Redo operation', () => {
      const { rerender, undoButton, redoButton, contextValue } = renderControls({
        canUndo: false,
        canRedo: true,
      })

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        canUndo: true,
        canRedo: false,
      })

      rerender(<UndoRedoControls />)

      expect(undoButton).toBeEnabled()
      expect(redoButton).toBeDisabled()
    })

    it('disables Redo when a new history branch is created', () => {
      const { rerender, undoButton, redoButton, contextValue } = renderControls({
        canUndo: true,
        canRedo: true,
      })

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        canUndo: true,
        canRedo: false,
      })

      rerender(<UndoRedoControls />)

      expect(undoButton).toBeEnabled()
      expect(redoButton).toBeDisabled()
    })

    it('uses the latest dispatch function after rerendering', async () => {
      const { rerender, user, undoButton, dispatch, contextValue } = renderControls({
        canUndo: true,
      })

      const newDispatch = vi.fn()

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        dispatch: newDispatch,
      })

      rerender(<UndoRedoControls />)

      await user.click(undoButton)

      expect(newDispatch).toHaveBeenCalledWith({
        type: 'UNDO',
      })

      expect(dispatch).not.toHaveBeenCalled()
    })

    it('does not dispatch actions when context values change', () => {
      const { rerender, dispatch, contextValue } = renderControls()

      vi.mocked(useTrip).mockReturnValue({
        ...contextValue,
        canUndo: true,
        canRedo: true,
      })

      rerender(<UndoRedoControls />)

      expect(dispatch).not.toHaveBeenCalled()
    })
  })
})
