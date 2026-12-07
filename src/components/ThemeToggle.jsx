import { useSettings } from '../context/SettingsContext'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useSettings()

  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
    >
      <span aria-hidden="true" className="text-lg">
        {isDark ? '☀️' : '🌙'}
      </span>

      <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
    </button>
  )
}
