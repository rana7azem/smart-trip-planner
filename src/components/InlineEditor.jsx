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
    <form onSubmit={handleSubmit} className="w-full min-w-0 space-y-3">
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
            event.preventDefault()
            event.stopPropagation()
            onCancel()
          }
        }}
        className="min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 transition-colors focus:outline-2 focus:outline-teal-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:outline-teal-400"
      />

      <div className="grid grid-cols-2 gap-2">
        <button
          type="submit"
          disabled={!text.trim()}
          className="min-h-11 min-w-0 rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-teal-700 dark:hover:bg-teal-600"
        >
          Save
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
