import { useEffect, useId, useRef, useState } from 'react'
import { useSettings } from '../context/SettingsContext'
import { ACTIVITY_TAGS, validateActivity } from '../utils/validators'
import { formatMoney } from '../utils/helpers'

export default function ActivityDetailModal({ activity, onSave, onClose, mode = 'edit' }) {
  const { currency } = useSettings()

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

  const numericCost = Number(form.cost)

  const hasValidCost =
    String(form.cost).trim() !== '' && Number.isFinite(numericCost) && numericCost >= 0

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog.open) {
      dialog.showModal()
    }

    return () => {
      if (dialog.open) {
        dialog.close()
      }
    }
  }, [])

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }))

    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }))
  }

  function toggleTag(tag) {
    setForm((previous) => ({
      ...previous,
      tags: previous.tags.includes(tag)
        ? previous.tags.filter((item) => item !== tag)
        : [...previous.tags, tag],
    }))

    setErrors((previous) => ({
      ...previous,
      tags: undefined,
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
    'min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:outline-2 focus:outline-teal-600 read-only:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:outline-teal-400 dark:read-only:bg-slate-900'

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white shadow-xl backdrop:bg-black/50 dark:border-slate-700 dark:bg-slate-800 dark:backdrop:bg-black/70"
    >
      {/* Dialog header */}
      <div className="sticky top-0 z-10 flex min-w-0 items-center justify-between gap-3 rounded-t-2xl border-b border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4 dark:border-slate-700 dark:bg-slate-800">
        <h2
          id={titleId}
          className="min-w-0 break-words text-lg font-bold text-slate-900 sm:text-xl dark:text-slate-100"
        >
          {mode === 'add' ? 'Add Activity' : mode === 'view' ? 'Activity Details' : 'Edit Activity'}
        </h2>

        <button
          type="button"
          autoFocus={isReadOnly}
          aria-label="Close activity dialog"
          onClick={onClose}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-2xl text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          ×
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {/* Scrollable form content */}
        <div className="min-w-0 space-y-4 p-4 sm:p-6">
          {!isReadOnly && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Fields marked with * are required.
            </p>
          )}

          {/* Activity title */}
          <div className="min-w-0">
            <label
              htmlFor={`${titleId}-name`}
              className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Activity Title {!isReadOnly && '*'}
            </label>

            <input
              id={`${titleId}-name`}
              autoFocus={!isReadOnly}
              type="text"
              readOnly={isReadOnly}
              required={!isReadOnly}
              value={form.title}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? `${titleId}-name-error` : undefined}
              onChange={(event) => updateField('title', event.target.value)}
              className={inputClass}
            />

            {errors.title && (
              <p
                id={`${titleId}-name-error`}
                role="alert"
                className="mt-1 break-words text-sm text-red-700 dark:text-red-400"
              >
                {errors.title}
              </p>
            )}
          </div>

          {/* Activity notes */}
          <div className="min-w-0">
            <label
              htmlFor={`${titleId}-notes`}
              className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Notes / Description
            </label>

            <textarea
              id={`${titleId}-notes`}
              readOnly={isReadOnly}
              rows={3}
              value={form.notes}
              onChange={(event) => updateField('notes', event.target.value)}
              className={`${inputClass} resize-y`}
            />
          </div>

          {/* Duration and estimated cost */}
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label
                htmlFor={`${titleId}-duration`}
                className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Duration (minutes) {!isReadOnly && '*'}
              </label>

              <input
                id={`${titleId}-duration`}
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                readOnly={isReadOnly}
                required={!isReadOnly}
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
                  className="mt-1 break-words text-sm text-red-700 dark:text-red-400"
                >
                  {errors.duration}
                </p>
              )}
            </div>

            <div className="min-w-0">
              <label
                htmlFor={`${titleId}-cost`}
                className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {isReadOnly ? `Estimated Cost (${currency})` : 'Estimated Cost (EGP) *'}
              </label>

              {isReadOnly ? (
                <>
                  <input
                    id={`${titleId}-cost`}
                    type="text"
                    readOnly
                    value={hasValidCost ? formatMoney(numericCost, currency) : ''}
                    className={inputClass}
                  />

                  {currency !== 'EGP' && hasValidCost && (
                    <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">
                      Original cost: {formatMoney(numericCost, 'EGP')}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <input
                    id={`${titleId}-cost`}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    required
                    value={form.cost}
                    aria-invalid={Boolean(errors.cost)}
                    aria-describedby={
                      [
                        currency !== 'EGP' ? `${titleId}-cost-help` : '',
                        errors.cost ? `${titleId}-cost-error` : '',
                      ]
                        .filter(Boolean)
                        .join(' ') || undefined
                    }
                    onChange={(event) => updateField('cost', event.target.value)}
                    className={inputClass}
                  />

                  {currency !== 'EGP' && (
                    <p
                      id={`${titleId}-cost-help`}
                      className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400"
                    >
                      Enter the original cost in EGP.
                    </p>
                  )}

                  {currency !== 'EGP' && hasValidCost && (
                    <p
                      aria-live="polite"
                      className="mt-2 break-words rounded-lg bg-teal-50 p-2 text-sm font-medium text-teal-800 dark:bg-teal-950 dark:text-teal-300"
                    >
                      Approx. {formatMoney(numericCost, currency)}
                    </p>
                  )}
                </>
              )}

              {errors.cost && (
                <p
                  id={`${titleId}-cost-error`}
                  role="alert"
                  className="mt-1 break-words text-sm text-red-700 dark:text-red-400"
                >
                  {errors.cost}
                </p>
              )}
            </div>
          </div>

          {/* Category tags */}
          <fieldset
            className="min-w-0"
            aria-describedby={errors.tags ? `${titleId}-tags-error` : undefined}
          >
            <legend className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              Category Tags
            </legend>

            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              {ACTIVITY_TAGS.map((tag) => (
                <label
                  key={tag}
                  className={`flex min-h-11 min-w-0 items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                    form.tags.includes(tag)
                      ? 'border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950 dark:text-teal-300'
                      : 'border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300'
                  } ${isReadOnly ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  <input
                    type="checkbox"
                    disabled={isReadOnly}
                    checked={form.tags.includes(tag)}
                    onChange={() => toggleTag(tag)}
                    className="h-4 w-4 shrink-0 accent-teal-700 dark:accent-teal-400"
                  />

                  <span className="min-w-0 break-words">{tag}</span>
                </label>
              ))}
            </div>

            {errors.tags && (
              <p
                id={`${titleId}-tags-error`}
                role="alert"
                className="mt-2 break-words text-sm text-red-700 dark:text-red-400"
              >
                {errors.tags}
              </p>
            )}
          </fieldset>
        </div>

        {/* Dialog action buttons */}
        <div className="sticky bottom-0 z-10 flex flex-col gap-2 rounded-b-2xl border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:justify-end sm:gap-3 sm:px-6 sm:py-4 dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 sm:w-auto dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {isReadOnly ? 'Close' : 'Cancel'}
          </button>

          {!isReadOnly && (
            <button
              type="submit"
              className="min-h-11 w-full rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 sm:w-auto dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              Save Activity
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}
