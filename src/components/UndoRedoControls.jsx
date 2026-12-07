import { useTrip } from '../context/TripContext'

export default function UndoRedoControls() {
  const { dispatch, canUndo, canRedo } = useTrip()

  function handleUndo() {
    dispatch({ type: 'UNDO' })
  }

  function handleRedo() {
    dispatch({ type: 'REDO' })
  }

  return (
    <div className="flex items-center gap-2" role="group" aria-label="Edit history controls">
      <button
        type="button"
        onClick={handleUndo}
        disabled={!canUndo}
        aria-label="Undo last change"
        aria-keyshortcuts="Control+Z Meta+Z"
        title="Undo (Ctrl+Z)"
        className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
      >
        <span aria-hidden="true">↶</span>
        Undo
      </button>

      <button
        type="button"
        onClick={handleRedo}
        disabled={!canRedo}
        aria-label="Redo last change"
        aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z"
        title="Redo (Ctrl+Shift+Z)"
        className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
      >
        <span aria-hidden="true">↷</span>
        Redo
      </button>
    </div>
  )
}
