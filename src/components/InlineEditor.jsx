import { useState } from 'react'

export default function InlineEditor({ value, onSave, onCancel, label = 'Title' }) {
  const [text, setText] = useState(value)

  function handleSubmit(event) {
    event.preventDefault()

    const trimmedText = text.trim()

    if (!trimmedText) {
      return
    }

    onSave(trimmedText)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <input
        autoFocus
        aria-label={label}
        type="text"
        value={text}
        maxLength={80}
        required
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            onCancel()
          }
        }}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:outline-2 focus:outline-teal-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:outline-teal-400"
      />

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={!text.trim()}
          className="rounded-lg bg-teal-700 px-3 py-2 text-sm text-white hover:bg-teal-800 disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-700"
        >
          Save
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
