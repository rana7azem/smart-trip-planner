import { useEffect, useId, useRef } from 'react'

export default function ConfirmDialog({
  title,
  message,
  onConfirm,
  onCancel,
  confirmLabel = 'Confirm',
}) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = dialogRef.current

    dialog.showModal()

    return () => {
      dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
      className="m-auto w-[90%] max-w-md rounded-2xl bg-white p-6 shadow-xl backdrop:bg-black/50 dark:border dark:border-slate-700 dark:bg-slate-800 dark:backdrop:bg-black/70"
    >
      <h2 id={titleId} className="mb-3 text-xl font-bold text-slate-900 dark:text-slate-100">
        {title}
      </h2>

      <p id={descriptionId} className="mb-6 text-slate-600 dark:text-slate-300">
        {message}
      </p>

      <div className="flex justify-end gap-3">
        <button
          autoFocus
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onConfirm}
          className="rounded-lg bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800 dark:bg-red-600 dark:hover:bg-red-700"
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
