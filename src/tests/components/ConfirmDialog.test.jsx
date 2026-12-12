import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import ConfirmDialog from '../../components/ConfirmDialog'

const DEFAULT_TITLE = 'Delete Activity'
const DEFAULT_MESSAGE = 'Are you sure you want to delete this activity?'

function renderDialog(props = {}) {
  const user = userEvent.setup()
  const onConfirm = vi.fn()
  const onCancel = vi.fn()

  const result = render(
    <ConfirmDialog
      title={DEFAULT_TITLE}
      message={DEFAULT_MESSAGE}
      onConfirm={onConfirm}
      onCancel={onCancel}
      {...props}
    />
  )

  return {
    ...result,
    user,
    onConfirm,
    onCancel,
    dialog: screen.getByRole('alertdialog'),
    confirmButton: screen.getByRole('button', {
      name: props.confirmLabel ?? 'Confirm',
    }),
    cancelButton: screen.getByRole('button', {
      name: 'Cancel',
    }),
  }
}

describe('ConfirmDialog component', () => {
  let showModalMock
  let closeMock

  beforeEach(() => {
    showModalMock = vi
      .spyOn(HTMLDialogElement.prototype, 'showModal')
      .mockImplementation(function () {
        this.setAttribute('open', '')
      })

    closeMock = vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function () {
      this.removeAttribute('open')
    })
  })

  describe('Rendering', () => {
    it('renders an alert dialog', () => {
      const { dialog } = renderDialog()

      expect(dialog).toBeInTheDocument()
    })

    it('renders a native dialog element', () => {
      const { dialog } = renderDialog()

      expect(dialog.tagName).toBe('DIALOG')
    })

    it('renders the confirmation title', () => {
      renderDialog()

      expect(
        screen.getByRole('heading', {
          name: DEFAULT_TITLE,
        })
      ).toBeInTheDocument()
    })

    it('renders the confirmation message', () => {
      renderDialog()

      expect(screen.getByText(DEFAULT_MESSAGE)).toBeInTheDocument()
    })

    it('renders the default Confirm button', () => {
      const { confirmButton } = renderDialog()

      expect(confirmButton).toBeInTheDocument()
    })

    it('renders the Cancel button', () => {
      const { cancelButton } = renderDialog()

      expect(cancelButton).toBeInTheDocument()
    })

    it('renders the warning symbol', () => {
      renderDialog()

      expect(screen.getByText('!')).toBeInTheDocument()
    })

    it('does not call callbacks during rendering', () => {
      const { onConfirm, onCancel } = renderDialog()

      expect(onConfirm).not.toHaveBeenCalled()
      expect(onCancel).not.toHaveBeenCalled()
    })
  })

  describe('Custom content', () => {
    it('supports a custom title', () => {
      renderDialog({
        title: 'Archive Day',
      })

      expect(
        screen.getByRole('heading', {
          name: 'Archive Day',
        })
      ).toBeInTheDocument()
    })

    it('supports a custom confirmation message', () => {
      renderDialog({
        message: 'This day will be archived.',
      })

      expect(screen.getByText('This day will be archived.')).toBeInTheDocument()
    })

    it.each(['Delete', 'Archive', 'Remove', 'Continue'])(
      'supports the custom confirmation label "%s"',
      (confirmLabel) => {
        const { confirmButton } = renderDialog({
          confirmLabel,
        })

        expect(confirmButton).toHaveTextContent(confirmLabel)
      }
    )

    it('replaces the default label with a custom label', () => {
      renderDialog({
        confirmLabel: 'Delete Activity',
      })

      expect(
        screen.queryByRole('button', {
          name: 'Confirm',
          exact: true,
        })
      ).not.toBeInTheDocument()
    })

    it('supports Arabic confirmation content', () => {
      renderDialog({
        title: 'حذف النشاط',
        message: 'هل أنت متأكد من حذف النشاط؟',
        confirmLabel: 'حذف',
      })

      expect(
        screen.getByRole('alertdialog', {
          name: 'حذف النشاط',
        })
      ).toBeInTheDocument()

      expect(
        screen.getByRole('button', {
          name: 'حذف',
        })
      ).toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('uses the alertdialog role', () => {
      const { dialog } = renderDialog()

      expect(dialog).toHaveAttribute('role', 'alertdialog')
    })

    it('declares itself as a modal dialog', () => {
      const { dialog } = renderDialog()

      expect(dialog).toHaveAttribute('aria-modal', 'true')
    })

    it('provides an accessible name', () => {
      const { dialog } = renderDialog()

      expect(dialog).toHaveAccessibleName(DEFAULT_TITLE)
    })

    it('provides an accessible description', () => {
      const { dialog } = renderDialog()

      expect(dialog).toHaveAccessibleDescription(DEFAULT_MESSAGE)
    })

    it('connects aria-labelledby to the heading', () => {
      const { dialog } = renderDialog()

      const title = screen.getByRole('heading', {
        name: DEFAULT_TITLE,
      })

      expect(dialog).toHaveAttribute('aria-labelledby', title.id)
    })

    it('connects aria-describedby to the message', () => {
      const { dialog } = renderDialog()

      const message = screen.getByText(DEFAULT_MESSAGE)

      expect(dialog).toHaveAttribute('aria-describedby', message.id)
    })

    it('uses different IDs for the title and description', () => {
      const { dialog } = renderDialog()

      expect(dialog.getAttribute('aria-labelledby')).not.toBe(
        dialog.getAttribute('aria-describedby')
      )
    })

    it('hides the decorative warning icon from screen readers', () => {
      renderDialog()

      expect(screen.getByText('!')).toHaveAttribute('aria-hidden', 'true')
    })

    it('focuses Cancel by default', () => {
      const { cancelButton } = renderDialog()

      expect(cancelButton).toHaveFocus()
    })

    it('uses a regular button for Cancel', () => {
      const { cancelButton } = renderDialog()

      expect(cancelButton).toHaveAttribute('type', 'button')
    })

    it('uses a regular button for Confirm', () => {
      const { confirmButton } = renderDialog()

      expect(confirmButton).toHaveAttribute('type', 'button')
    })

    it('keeps both actions enabled', () => {
      const { confirmButton, cancelButton } = renderDialog()

      expect(confirmButton).toBeEnabled()
      expect(cancelButton).toBeEnabled()
    })
  })

  describe('Confirm operation', () => {
    it('calls onConfirm when Confirm is clicked', async () => {
      const { user, confirmButton, onConfirm } = renderDialog()

      await user.click(confirmButton)

      expect(onConfirm).toHaveBeenCalledTimes(1)
    })

    it('does not call onCancel when confirming', async () => {
      const { user, confirmButton, onCancel } = renderDialog()

      await user.click(confirmButton)

      expect(onCancel).not.toHaveBeenCalled()
    })

    it('supports confirmation with a custom Delete button', async () => {
      const { user, confirmButton, onConfirm } = renderDialog({
        confirmLabel: 'Delete',
      })

      await user.click(confirmButton)

      expect(onConfirm).toHaveBeenCalledTimes(1)
    })

    it('supports confirmation with a custom Archive button', async () => {
      const { user, confirmButton, onConfirm } = renderDialog({
        confirmLabel: 'Archive',
      })

      await user.click(confirmButton)

      expect(onConfirm).toHaveBeenCalledTimes(1)
    })

    it('supports confirming with Enter', async () => {
      const { user, confirmButton, onConfirm } = renderDialog()

      confirmButton.focus()

      await user.keyboard('{Enter}')

      expect(onConfirm).toHaveBeenCalledTimes(1)
    })

    it('supports confirming with Space', async () => {
      const { user, confirmButton, onConfirm } = renderDialog()

      confirmButton.focus()

      await user.keyboard(' ')

      expect(onConfirm).toHaveBeenCalledTimes(1)
    })
  })

  describe('Cancel operation', () => {
    it('calls onCancel when Cancel is clicked', async () => {
      const { user, cancelButton, onCancel } = renderDialog()

      await user.click(cancelButton)

      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    it('does not call onConfirm when cancelling', async () => {
      const { user, cancelButton, onConfirm } = renderDialog()

      await user.click(cancelButton)

      expect(onConfirm).not.toHaveBeenCalled()
    })

    it('supports cancelling with Enter', async () => {
      const { user, cancelButton, onCancel } = renderDialog()

      cancelButton.focus()

      await user.keyboard('{Enter}')

      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    it('supports cancelling with Space', async () => {
      const { user, cancelButton, onCancel } = renderDialog()

      cancelButton.focus()

      await user.keyboard(' ')

      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    it('does not confirm when Enter is pressed on Cancel', async () => {
      const { user, cancelButton, onConfirm } = renderDialog()

      cancelButton.focus()

      await user.keyboard('{Enter}')

      expect(onConfirm).not.toHaveBeenCalled()
    })
  })

  describe('Native cancel event', () => {
    it('calls onCancel when the native cancel event occurs', () => {
      const { dialog, onCancel } = renderDialog()

      fireEvent(
        dialog,
        new Event('cancel', {
          bubbles: true,
          cancelable: true,
        })
      )

      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    it('does not call onConfirm on a native cancel event', () => {
      const { dialog, onConfirm } = renderDialog()

      fireEvent(
        dialog,
        new Event('cancel', {
          bubbles: true,
          cancelable: true,
        })
      )

      expect(onConfirm).not.toHaveBeenCalled()
    })

    it('prevents the default native cancellation behavior', () => {
      const { dialog } = renderDialog()

      const event = new Event('cancel', {
        bubbles: true,
        cancelable: true,
      })

      fireEvent(dialog, event)

      expect(event.defaultPrevented).toBe(true)
    })

    it('keeps the dialog open until its parent removes it', () => {
      const { dialog } = renderDialog()

      fireEvent(
        dialog,
        new Event('cancel', {
          bubbles: true,
          cancelable: true,
        })
      )

      expect(dialog.open).toBe(true)
      expect(closeMock).not.toHaveBeenCalled()
    })
  })

  describe('Keyboard navigation', () => {
    it('moves focus from Cancel to Confirm using Tab', async () => {
      const { user, cancelButton, confirmButton } = renderDialog()

      cancelButton.focus()

      await user.tab()

      expect(confirmButton).toHaveFocus()
    })

    it('moves focus from Confirm to Cancel using Shift and Tab', async () => {
      const { user, confirmButton, cancelButton } = renderDialog()

      confirmButton.focus()

      await user.tab({ shift: true })

      expect(cancelButton).toHaveFocus()
    })

    it('does not confirm when navigating with Tab', async () => {
      const { user, onConfirm } = renderDialog()

      await user.tab()

      expect(onConfirm).not.toHaveBeenCalled()
    })

    it('does not cancel when navigating with Tab', async () => {
      const { user, onCancel } = renderDialog()

      await user.tab()

      expect(onCancel).not.toHaveBeenCalled()
    })
  })

  describe('Dialog lifecycle', () => {
    it('opens the native dialog on mount', () => {
      renderDialog()

      expect(showModalMock).toHaveBeenCalledTimes(1)
    })

    it('sets the dialog open state', () => {
      const { dialog } = renderDialog()

      expect(dialog.open).toBe(true)
    })

    it('does not close the dialog immediately after mounting', () => {
      renderDialog()

      expect(closeMock).not.toHaveBeenCalled()
    })

    it('closes the native dialog when unmounted', () => {
      const { unmount } = renderDialog()

      unmount()

      expect(closeMock).toHaveBeenCalledTimes(1)
    })

    it('removes the dialog from the DOM when unmounted', () => {
      const { unmount } = renderDialog()

      unmount()

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })

    it('does not close an already closed dialog during cleanup', () => {
      const { dialog, unmount } = renderDialog()

      dialog.removeAttribute('open')

      unmount()

      expect(closeMock).not.toHaveBeenCalled()
    })

    it('does not reopen the dialog when props change', () => {
      const { rerender, onConfirm, onCancel } = renderDialog()

      rerender(
        <ConfirmDialog
          title="Updated title"
          message="Updated confirmation message"
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      )

      expect(showModalMock).toHaveBeenCalledTimes(1)
    })

    it('updates displayed content when props change', () => {
      const { rerender, onConfirm, onCancel } = renderDialog()

      rerender(
        <ConfirmDialog
          title="Archive Day"
          message="This day will be archived."
          confirmLabel="Archive"
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      )

      expect(
        screen.getByRole('alertdialog', {
          name: 'Archive Day',
        })
      ).toHaveAccessibleDescription('This day will be archived.')

      expect(
        screen.getByRole('button', {
          name: 'Archive',
        })
      ).toBeInTheDocument()
    })

    it('does not call callbacks when unmounted', () => {
      const { unmount, onConfirm, onCancel } = renderDialog()

      unmount()

      expect(onConfirm).not.toHaveBeenCalled()
      expect(onCancel).not.toHaveBeenCalled()
    })
  })
})
