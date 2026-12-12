import { useEffect, useId, useRef } from 'react'

export default function ConfirmDialog({
  title,
  message,
  onConfirm,
  onCancel,
  confirmLabel = 'Confirm',
}) {
  const dialogRef = useRef(null)
  const cancelButtonRef = useRef(null)

  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog.open) {
      dialog.showModal()
    }

    // Focus the safest action after opening the dialog
    cancelButtonRef.current?.focus()

    return () => {
      if (dialog.open) {
        dialog.close()
      }
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-4 shadow-xl backdrop:bg-black/50 sm:p-6 dark:border-slate-700 dark:bg-slate-800 dark:backdrop:bg-black/70"
    >
      {/* Confirmation heading */}
      <div className="mb-4 flex min-w-0 items-center gap-3">
        <div
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-100 text-xl font-bold text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          !
        </div>

        <h2
          id={titleId}
          className="min-w-0 break-words text-lg font-bold text-slate-900 sm:text-xl dark:text-slate-100"
        >
          {title}
        </h2>
      </div>

      {/* Confirmation message */}
      <p
        id={descriptionId}
        className="mb-5 break-words text-sm leading-relaxed text-slate-600 sm:mb-6 sm:text-base dark:text-slate-300"
      >
        {message}
      </p>

      {/* Confirmation actions */}
      <div className="flex flex-col gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end sm:gap-3 dark:border-slate-700">
        <button
          ref={cancelButtonRef}
          autoFocus
          type="button"
          onClick={onCancel}
          className="min-h-11 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 sm:w-auto dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onConfirm}
          className="min-h-11 w-full rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-800 sm:w-auto dark:bg-red-700 dark:hover:bg-red-800"
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
