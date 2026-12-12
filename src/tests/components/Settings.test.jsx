import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, renderHook, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import ThemeToggle from '../../components/ThemeToggle'
import CurrencySelector from '../../components/CurrencySelector'
import SettingsProvider from '../../context/SettingsProvider'
import { useSettings } from '../../context/SettingsContext'

const STORAGE_KEY = 'tripwise-settings'

const DEFAULT_SETTINGS = {
  theme: 'light',
  currency: 'EGP',
}

function getStoredSettings() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY))
}

function renderSettings(settings) {
  if (settings !== undefined) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  }

  const user = userEvent.setup()

  const result = render(
    <SettingsProvider>
      <ThemeToggle />
      <CurrencySelector />
    </SettingsProvider>
  )

  return {
    ...result,
    user,
    currencySelector: screen.getByRole('combobox', {
      name: 'Display Currency',
    }),
  }
}

function renderSettingsHook() {
  return renderHook(() => useSettings(), {
    wrapper: SettingsProvider,
  })
}

function getThemeButton() {
  return screen.getByRole('button', {
    name: /Switch to (light|dark) mode/i,
  })
}

afterEach(() => {
  document.documentElement.classList.remove('dark')
  document.documentElement.style.colorScheme = ''
})

describe('ThemeToggle component', () => {
  it('renders the theme toggle button', () => {
    renderSettings()

    expect(getThemeButton()).toBeInTheDocument()
  })

  it('defaults to light mode', () => {
    renderSettings()

    expect(getThemeButton()).toHaveTextContent('Dark Mode')

    expect(document.documentElement).not.toHaveClass('dark')
  })

  it('provides an accessible name in light mode', () => {
    renderSettings()

    expect(getThemeButton()).toHaveAccessibleName('Switch to dark mode')
  })

  it('provides an accessible name in dark mode', () => {
    renderSettings({
      theme: 'dark',
      currency: 'EGP',
    })

    expect(getThemeButton()).toHaveAccessibleName('Switch to light mode')
  })

  it('reports an unpressed state in light mode', () => {
    renderSettings()

    expect(getThemeButton()).toHaveAttribute('aria-pressed', 'false')
  })

  it('reports a pressed state in dark mode', () => {
    renderSettings({
      theme: 'dark',
      currency: 'EGP',
    })

    expect(getThemeButton()).toHaveAttribute('aria-pressed', 'true')
  })

  it('switches from light mode to dark mode', async () => {
    const { user } = renderSettings()

    await user.click(getThemeButton())

    expect(document.documentElement).toHaveClass('dark')

    expect(getThemeButton()).toHaveTextContent('Light Mode')

    expect(getThemeButton()).toHaveAttribute('aria-pressed', 'true')
  })

  it('switches from dark mode to light mode', async () => {
    const { user } = renderSettings({
      theme: 'dark',
      currency: 'EGP',
    })

    await user.click(getThemeButton())

    expect(document.documentElement).not.toHaveClass('dark')

    expect(getThemeButton()).toHaveTextContent('Dark Mode')

    expect(getThemeButton()).toHaveAttribute('aria-pressed', 'false')
  })

  it('updates the browser color scheme', async () => {
    const { user } = renderSettings()

    expect(document.documentElement.style.colorScheme).toBe('light')

    await user.click(getThemeButton())

    expect(document.documentElement.style.colorScheme).toBe('dark')

    await user.click(getThemeButton())

    expect(document.documentElement.style.colorScheme).toBe('light')
  })

  it('persists dark mode in localStorage', async () => {
    const { user } = renderSettings()

    await user.click(getThemeButton())

    expect(getStoredSettings()).toEqual({
      theme: 'dark',
      currency: 'EGP',
    })
  })

  it('persists light mode after toggling back', async () => {
    const { user } = renderSettings({
      theme: 'dark',
      currency: 'USD',
    })

    await user.click(getThemeButton())

    expect(getStoredSettings()).toEqual({
      theme: 'light',
      currency: 'USD',
    })
  })

  it('preserves the selected currency when changing theme', async () => {
    const { user, currencySelector } = renderSettings({
      theme: 'light',
      currency: 'EUR',
    })

    await user.click(getThemeButton())

    expect(currencySelector).toHaveValue('EUR')
    expect(getStoredSettings().currency).toBe('EUR')
  })

  it('supports repeated theme toggling', async () => {
    const { user } = renderSettings()

    for (let index = 0; index < 3; index += 1) {
      await user.click(getThemeButton())

      expect(document.documentElement).toHaveClass('dark')

      await user.click(getThemeButton())

      expect(document.documentElement).not.toHaveClass('dark')
    }
  })

  it.each([
    ['light', '🌙'],
    ['dark', '☀️'],
  ])('hides the decorative icon in %s mode', (theme, icon) => {
    renderSettings({
      theme,
      currency: 'EGP',
    })

    expect(screen.getByText(icon)).toHaveAttribute('aria-hidden', 'true')
  })

  it.each(['{Enter}', ' '])('supports keyboard activation using %s', async (key) => {
    const { user } = renderSettings()

    getThemeButton().focus()

    await user.keyboard(key)

    expect(document.documentElement).toHaveClass('dark')
  })

  it('provides the correct tooltip', () => {
    renderSettings()

    expect(getThemeButton()).toHaveAttribute('title', 'Switch to dark mode')
  })

  it('uses a non-submit button', () => {
    renderSettings()

    expect(getThemeButton()).toHaveAttribute('type', 'button')
  })
})

describe('CurrencySelector component', () => {
  it('renders an accessible currency selector', () => {
    const { currencySelector } = renderSettings()

    expect(currencySelector).toHaveAccessibleName('Display Currency')
  })

  it('defaults to Egyptian pounds', () => {
    const { currencySelector } = renderSettings()

    expect(currencySelector).toHaveValue('EGP')
  })

  it('renders exactly three currency options', () => {
    renderSettings()

    expect(screen.getAllByRole('option')).toHaveLength(3)
  })

  it.each([
    ['EGP', 'EGP — Egyptian Pound'],
    ['USD', 'USD — US Dollar'],
    ['EUR', 'EUR — Euro'],
  ])('renders the %s currency option', (value, label) => {
    renderSettings()

    expect(
      screen.getByRole('option', {
        name: label,
      })
    ).toHaveValue(value)
  })

  it('displays the fixed exchange rates disclaimer', () => {
    renderSettings()

    expect(screen.getByText('Uses fixed demo exchange rates.')).toBeInTheDocument()
  })

  it.each(['EGP', 'USD', 'EUR'])('loads the stored currency %s', (currency) => {
    const { currencySelector } = renderSettings({
      theme: 'light',
      currency,
    })

    expect(currencySelector).toHaveValue(currency)
  })

  it.each(['USD', 'EUR'])('allows selecting %s', async (currency) => {
    const { user, currencySelector } = renderSettings()

    await user.selectOptions(currencySelector, currency)

    expect(currencySelector).toHaveValue(currency)
    expect(getStoredSettings().currency).toBe(currency)
  })

  it('allows returning to EGP', async () => {
    const { user, currencySelector } = renderSettings({
      theme: 'light',
      currency: 'USD',
    })

    await user.selectOptions(currencySelector, 'EGP')

    expect(currencySelector).toHaveValue('EGP')
    expect(getStoredSettings().currency).toBe('EGP')
  })

  it('supports multiple consecutive currency changes', async () => {
    const { user, currencySelector } = renderSettings()

    for (const currency of ['USD', 'EUR', 'EGP']) {
      await user.selectOptions(currencySelector, currency)

      expect(currencySelector).toHaveValue(currency)
      expect(getStoredSettings().currency).toBe(currency)
    }
  })

  it('preserves dark mode when changing currency', async () => {
    const { user, currencySelector } = renderSettings({
      theme: 'dark',
      currency: 'EGP',
    })

    await user.selectOptions(currencySelector, 'USD')

    expect(document.documentElement).toHaveClass('dark')

    expect(getStoredSettings()).toEqual({
      theme: 'dark',
      currency: 'USD',
    })
  })

  it('supports keyboard navigation to the currency selector', async () => {
    const { user, currencySelector } = renderSettings()

    getThemeButton().focus()

    await user.tab()

    expect(currencySelector).toHaveFocus()
  })
})

describe('SettingsProvider initialization', () => {
  it('provides default settings without stored data', () => {
    const { result } = renderSettingsHook()

    expect(result.current.settings).toEqual(DEFAULT_SETTINGS)
    expect(result.current.theme).toBe('light')
    expect(result.current.currency).toBe('EGP')
  })

  it('persists default settings on initialization', () => {
    renderSettingsHook()

    expect(getStoredSettings()).toEqual(DEFAULT_SETTINGS)
  })

  it.each([
    ['light', 'EGP'],
    ['light', 'USD'],
    ['light', 'EUR'],
    ['dark', 'EGP'],
    ['dark', 'USD'],
    ['dark', 'EUR'],
  ])('restores saved theme=%s and currency=%s', (theme, currency) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme, currency }))

    const { result } = renderSettingsHook()

    expect(result.current.settings).toEqual({
      theme,
      currency,
    })
  })

  it.each([null, {}, [], 'invalid settings', 123, true])(
    'recovers from invalid stored settings: %j',
    (value) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value))

      const { result } = renderSettingsHook()

      expect(result.current.settings).toEqual(DEFAULT_SETTINGS)
    }
  )

  it('uses the default theme for an unsupported theme', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        theme: 'automatic',
        currency: 'USD',
      })
    )

    const { result } = renderSettingsHook()

    expect(result.current.settings).toEqual({
      theme: 'light',
      currency: 'USD',
    })
  })

  it('uses the default currency for an unsupported currency', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        theme: 'dark',
        currency: 'GBP',
      })
    )

    const { result } = renderSettingsHook()

    expect(result.current.settings).toEqual({
      theme: 'dark',
      currency: 'EGP',
    })
  })

  it('ignores unrelated properties in stored settings', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        theme: 'dark',
        currency: 'EUR',
        unexpectedProperty: true,
      })
    )

    const { result } = renderSettingsHook()

    expect(result.current.settings).toEqual({
      theme: 'dark',
      currency: 'EUR',
    })
  })

  it('recovers from malformed JSON', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    localStorage.setItem(STORAGE_KEY, '{ invalid json')

    const { result } = renderSettingsHook()

    expect(result.current.settings).toEqual(DEFAULT_SETTINGS)

    expect(warn).toHaveBeenCalledWith('Failed to load settings:', expect.any(Error))
  })
})

describe('SettingsProvider actions', () => {
  it.each(['light', 'dark'])('supports setting the theme to %s', (theme) => {
    const { result } = renderSettingsHook()

    act(() => {
      result.current.setTheme(theme)
    })

    expect(result.current.theme).toBe(theme)

    expect(getStoredSettings().theme).toBe(theme)

    expect(document.documentElement.style.colorScheme).toBe(theme)
  })

  it.each(['auto', 'system', '', null, undefined, 123])(
    'ignores an unsupported theme: %s',
    (theme) => {
      const { result } = renderSettingsHook()

      act(() => {
        result.current.setTheme(theme)
      })

      expect(result.current.theme).toBe('light')
    }
  )

  it.each(['EGP', 'USD', 'EUR'])('supports setting the currency to %s', (currency) => {
    const { result } = renderSettingsHook()

    act(() => {
      result.current.setCurrency(currency)
    })

    expect(result.current.currency).toBe(currency)

    expect(getStoredSettings().currency).toBe(currency)
  })

  it.each(['GBP', 'JPY', 'usd', '', null, undefined, 123])(
    'ignores an unsupported currency: %s',
    (currency) => {
      const { result } = renderSettingsHook()

      act(() => {
        result.current.setCurrency(currency)
      })

      expect(result.current.currency).toBe('EGP')
    }
  )

  it('toggles the theme using the context action', () => {
    const { result } = renderSettingsHook()

    act(() => {
      result.current.toggleTheme()
    })

    expect(result.current.theme).toBe('dark')

    act(() => {
      result.current.toggleTheme()
    })

    expect(result.current.theme).toBe('light')
  })

  it('preserves currency when setting the theme', () => {
    const { result } = renderSettingsHook()

    act(() => {
      result.current.setCurrency('USD')
      result.current.setTheme('dark')
    })

    expect(result.current.settings).toEqual({
      theme: 'dark',
      currency: 'USD',
    })
  })

  it('resets all settings to their defaults', () => {
    const { result } = renderSettingsHook()

    act(() => {
      result.current.setTheme('dark')
      result.current.setCurrency('EUR')
    })

    act(() => {
      result.current.resetSettings()
    })

    expect(result.current.settings).toEqual(DEFAULT_SETTINGS)
  })

  it('persists reset settings', () => {
    const { result } = renderSettingsHook()

    act(() => {
      result.current.setTheme('dark')
      result.current.setCurrency('EUR')
    })

    act(() => {
      result.current.resetSettings()
    })

    expect(getStoredSettings()).toEqual(DEFAULT_SETTINGS)
    expect(document.documentElement).not.toHaveClass('dark')
    expect(document.documentElement.style.colorScheme).toBe('light')
  })

  it('keeps context action references stable', () => {
    const { result } = renderSettingsHook()

    const previousActions = {
      setTheme: result.current.setTheme,
      toggleTheme: result.current.toggleTheme,
      setCurrency: result.current.setCurrency,
      resetSettings: result.current.resetSettings,
    }

    act(() => {
      result.current.toggleTheme()
      result.current.setCurrency('USD')
    })

    expect(result.current.setTheme).toBe(previousActions.setTheme)
    expect(result.current.toggleTheme).toBe(previousActions.toggleTheme)
    expect(result.current.setCurrency).toBe(previousActions.setCurrency)
    expect(result.current.resetSettings).toBe(previousActions.resetSettings)
  })
})

describe('Settings persistence and error handling', () => {
  it('restores preferences after the provider is remounted', async () => {
    const firstRender = renderSettings()

    await firstRender.user.click(getThemeButton())

    await firstRender.user.selectOptions(firstRender.currencySelector, 'EUR')

    firstRender.unmount()

    const secondRender = renderSettings()

    expect(document.documentElement).toHaveClass('dark')
    expect(secondRender.currencySelector).toHaveValue('EUR')
  })

  it('uses default settings when localStorage reading fails', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage unavailable')
    })

    try {
      const { result } = renderSettingsHook()

      expect(result.current.settings).toEqual(DEFAULT_SETTINGS)

      expect(warn).toHaveBeenCalledWith('Failed to load settings:', expect.any(Error))
    } finally {
      getItem.mockRestore()
    }
  })

  it('continues working when localStorage writing fails', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage quota exceeded')
    })

    try {
      const { result } = renderSettingsHook()

      act(() => {
        result.current.setTheme('dark')
        result.current.setCurrency('USD')
      })

      expect(result.current.settings).toEqual({
        theme: 'dark',
        currency: 'USD',
      })

      expect(document.documentElement).toHaveClass('dark')

      expect(warn).toHaveBeenCalledWith('Failed to save settings:', expect.any(Error))
    } finally {
      setItem.mockRestore()
    }
  })

  it('throws when useSettings is used outside its provider', () => {
    expect(() => {
      renderHook(() => useSettings())
    }).toThrow('useSettings must be used within a SettingsProvider')
  })
})
