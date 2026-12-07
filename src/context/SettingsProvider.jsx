import { useCallback, useEffect, useMemo, useState } from 'react'
import { SettingsContext } from './SettingsContext'

const SETTINGS_STORAGE_KEY = 'tripwise-settings'

const DEFAULT_SETTINGS = {
  theme: 'light',
  currency: 'EGP',
}

const SUPPORTED_THEMES = ['light', 'dark']
const SUPPORTED_CURRENCIES = ['EGP', 'USD', 'EUR']

function loadSettings() {
  try {
    const storedSettings = localStorage.getItem(SETTINGS_STORAGE_KEY)

    if (!storedSettings) {
      return { ...DEFAULT_SETTINGS }
    }

    const parsedSettings = JSON.parse(storedSettings)

    return {
      theme: SUPPORTED_THEMES.includes(parsedSettings?.theme)
        ? parsedSettings.theme
        : DEFAULT_SETTINGS.theme,

      currency: SUPPORTED_CURRENCIES.includes(parsedSettings?.currency)
        ? parsedSettings.currency
        : DEFAULT_SETTINGS.currency,
    }
  } catch (error) {
    console.warn('Failed to load settings:', error)

    return { ...DEFAULT_SETTINGS }
  }
}

export default function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(loadSettings)

  const { theme, currency } = settings

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
    } catch (error) {
      console.warn('Failed to save settings:', error)
    }
  }, [settings])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')

    document.documentElement.style.colorScheme = theme
  }, [theme])

  const setTheme = useCallback((newTheme) => {
    if (!SUPPORTED_THEMES.includes(newTheme)) {
      return
    }

    setSettings((previousSettings) => ({
      ...previousSettings,
      theme: newTheme,
    }))
  }, [])

  const toggleTheme = useCallback(() => {
    setSettings((previousSettings) => ({
      ...previousSettings,
      theme: previousSettings.theme === 'light' ? 'dark' : 'light',
    }))
  }, [])

  const setCurrency = useCallback((newCurrency) => {
    if (!SUPPORTED_CURRENCIES.includes(newCurrency)) {
      return
    }

    setSettings((previousSettings) => ({
      ...previousSettings,
      currency: newCurrency,
    }))
  }, [])

  const resetSettings = useCallback(() => {
    setSettings({ ...DEFAULT_SETTINGS })
  }, [])

  const value = useMemo(
    () => ({
      settings,
      theme,
      currency,
      setTheme,
      toggleTheme,
      setCurrency,
      resetSettings,
    }),
    [settings, theme, currency, setTheme, toggleTheme, setCurrency, resetSettings]
  )

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}
