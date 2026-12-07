import { useId } from 'react'
import { useSettings } from '../context/SettingsContext'

const currencyOptions = [
  { value: 'EGP', label: 'EGP — Egyptian Pound' },
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'EUR', label: 'EUR — Euro' },
]

export default function CurrencySelector() {
  const { currency, setCurrency } = useSettings()
  const selectId = useId()

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={selectId} className="text-xs font-medium text-slate-600 dark:text-slate-400">
        Display Currency
      </label>

      <select
        id={selectId}
        value={currency}
        onChange={(event) => setCurrency(event.target.value)}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:outline-2 focus:outline-teal-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:focus:outline-teal-400"
      >
        {currencyOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <p className="text-xs text-slate-500 dark:text-slate-400">Uses fixed demo exchange rates.</p>
    </div>
  )
}
