import { useEffect } from 'react'
import { useTrip } from '../context/TripContext'

export default function useUndoRedoShortcuts() {
  const { dispatch, canUndo, canRedo } = useTrip()

  useEffect(() => {
    function handleKeyDown(event) {
      const target = event.target

      const isEditable =
        target instanceof HTMLElement &&
        (target.closest('input, textarea, select') || target.isContentEditable)

      if (isEditable) {
        return
      }

      if (event.defaultPrevented || event.isComposing) {
        return
      }

      const hasModifier = event.ctrlKey || event.metaKey

      if (!hasModifier || event.altKey) {
        return
      }

      const key = event.key.toLowerCase()

      const isUndo = key === 'z' && !event.shiftKey

      const isRedo = (key === 'z' && event.shiftKey) || (key === 'y' && !event.shiftKey)

      if (isUndo) {
        event.preventDefault()

        if (canUndo) {
          dispatch({ type: 'UNDO' })
        }
      }

      if (isRedo) {
        event.preventDefault()

        if (canRedo) {
          dispatch({ type: 'REDO' })
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [dispatch, canUndo, canRedo])
}
