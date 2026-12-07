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
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:outline-2 focus:outline-teal-600"
      />

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={!text.trim()}
          className="rounded-lg bg-teal-700 px-3 py-2 text-sm text-white disabled:opacity-50"
        >
          Save
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
