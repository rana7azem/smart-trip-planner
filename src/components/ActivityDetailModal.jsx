import { useEffect, useId, useRef, useState } from 'react'
import { ACTIVITY_TAGS, validateActivity } from '../utils/validators'

export default function ActivityDetailModal({ activity, onSave, onClose, mode = 'edit' }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  const [form, setForm] = useState({
    title: activity?.title ?? '',
    notes: activity?.notes ?? '',
    duration: activity?.duration ?? '',
    cost: activity?.cost ?? '',
    tags: activity?.tags ?? [],
  })

  const [errors, setErrors] = useState({})

  const isReadOnly = mode === 'view'

  useEffect(() => {
    const dialog = dialogRef.current

    dialog.showModal()

    return () => {
      dialog.close()
    }
  }, [])

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  function toggleTag(tag) {
    setForm((previous) => ({
      ...previous,
      tags: previous.tags.includes(tag)
        ? previous.tags.filter((item) => item !== tag)
        : [...previous.tags, tag],
    }))
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (isReadOnly) return

    const validationErrors = validateActivity(form)

    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    onSave({
      title: form.title.trim(),
      notes: form.notes.trim(),
      duration: Number(form.duration),
      cost: Number(form.cost),
      tags: form.tags,
    })
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:outline-2 focus:outline-teal-600 disabled:bg-slate-100'

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-auto max-h-[90vh] w-[92%] max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl backdrop:bg-black/50"
    >
      <div className="mb-6 flex items-center justify-between">
        <h2 id={titleId} className="text-xl font-bold text-slate-900">
          {mode === 'add' ? 'Add Activity' : mode === 'view' ? 'Activity Details' : 'Edit Activity'}
        </h2>

        <button
          type="button"
          aria-label="Close activity dialog"
          onClick={onClose}
          className="rounded-lg px-3 py-1 text-xl text-slate-600 hover:bg-slate-100"
        >
          ×
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor={`${titleId}-name`}
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Activity Title *
          </label>

          <input
            id={`${titleId}-name`}
            autoFocus={!isReadOnly}
            type="text"
            disabled={isReadOnly}
            value={form.title}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? `${titleId}-name-error` : undefined}
            onChange={(event) => updateField('title', event.target.value)}
            className={inputClass}
          />

          {errors.title && (
            <p id={`${titleId}-name-error`} role="alert" className="mt-1 text-sm text-red-700">
              {errors.title}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${titleId}-notes`}
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Notes / Description
          </label>

          <textarea
            id={`${titleId}-notes`}
            disabled={isReadOnly}
            rows={3}
            value={form.notes}
            onChange={(event) => updateField('notes', event.target.value)}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${titleId}-duration`}
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Duration (minutes) *
            </label>

            <input
              id={`${titleId}-duration`}
              type="number"
              min="1"
              step="1"
              disabled={isReadOnly}
              value={form.duration}
              aria-invalid={Boolean(errors.duration)}
              aria-describedby={errors.duration ? `${titleId}-duration-error` : undefined}
              onChange={(event) => updateField('duration', event.target.value)}
              className={inputClass}
            />

            {errors.duration && (
              <p
                id={`${titleId}-duration-error`}
                role="alert"
                className="mt-1 text-sm text-red-700"
              >
                {errors.duration}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${titleId}-cost`}
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Estimated Cost (EGP) *
            </label>

            <input
              id={`${titleId}-cost`}
              type="number"
              min="0"
              step="0.01"
              disabled={isReadOnly}
              value={form.cost}
              aria-invalid={Boolean(errors.cost)}
              aria-describedby={errors.cost ? `${titleId}-cost-error` : undefined}
              onChange={(event) => updateField('cost', event.target.value)}
              className={inputClass}
            />

            {errors.cost && (
              <p id={`${titleId}-cost-error`} role="alert" className="mt-1 text-sm text-red-700">
                {errors.cost}
              </p>
            )}
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-700">Category Tags</legend>

          <div className="flex flex-wrap gap-3">
            {ACTIVITY_TAGS.map((tag) => (
              <label
                key={tag}
                className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <input
                  type="checkbox"
                  disabled={isReadOnly}
                  checked={form.tags.includes(tag)}
                  onChange={() => toggleTag(tag)}
                  className="accent-teal-700"
                />

                {tag}
              </label>
            ))}
          </div>

          {errors.tags && (
            <p role="alert" className="mt-2 text-sm text-red-700">
              {errors.tags}
            </p>
          )}
        </fieldset>

        <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-slate-700 hover:bg-slate-100"
          >
            {isReadOnly ? 'Close' : 'Cancel'}
          </button>

          {!isReadOnly && (
            <button
              type="submit"
              className="rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800"
            >
              Save Activity
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}
