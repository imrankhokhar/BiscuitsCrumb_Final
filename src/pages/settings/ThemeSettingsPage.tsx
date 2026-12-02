import { useEffect, useRef, useState } from 'react'
import { api } from '../../lib/api'
import { useApp } from '../../context/AppContext'
import { SettingsBack } from '../../components/SettingsBack'
import {
  COLOR_THEMES,
  DEFAULT_CUSTOM,
  activeColorChoice,
  colorsFor,
  paintColorTheme,
  type ColorChoice,
} from '../../lib/colorThemes'
import type { ThemePreference } from '../../types'

export function ThemeSettingsPage() {
  const { currentUser, setTheme, can } = useApp()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [choice, setChoice] = useState<ColorChoice>(activeColorChoice())
  const savedColor = useRef<ColorChoice>(activeColorChoice())
  const saveTimer = useRef<number | null>(null)
  const canSetAppColors = can('settings.update')

  useEffect(() => {
    void api.publicTheme().then((next) => {
      savedColor.current = next
      setChoice(next)
      paintColorTheme(next)
    }).catch(() => undefined)
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current)
    }
  }, [])

  async function onTheme(theme: ThemePreference) {
    setBusy(true)
    setError(null)
    try {
      await setTheme(theme)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save theme')
    } finally {
      setBusy(false)
    }
  }

  async function onColor(next: ColorChoice) {
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    setChoice(next)
    paintColorTheme(next)
    setBusy(true)
    setError(null)
    try {
      await api.setColorTheme(next)
      savedColor.current = next
    } catch (e) {
      setChoice(savedColor.current)
      paintColorTheme(savedColor.current)
      setError(e instanceof Error ? e.message : 'Could not save app colors')
    } finally {
      setBusy(false)
    }
  }

  function previewCustom(next: ColorChoice) {
    setChoice(next)
    paintColorTheme(next)
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => {
      void onColor(next)
    }, 400)
  }

  return (
    <section>
      <SettingsBack current="Theme" />
      <div className="page-header">
        <h1>Theme</h1>
        <p className="page-desc">Light, dark, or system is saved for {currentUser?.email}.</p>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="panel stack">
        <h2>Light or dark</h2>
        <p className="muted">System follows this device.</p>
        <div className="row-actions">
          {(['light', 'dark', 'system'] as ThemePreference[]).map((theme) => (
            <button
              key={theme}
              type="button"
              className={`btn ${currentUser?.themePreference === theme ? 'primary' : 'ghost'}`}
              disabled={busy}
              onClick={() => void onTheme(theme)}
            >
              {theme[0].toUpperCase() + theme.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {canSetAppColors && (
        <div className="panel stack" style={{ marginTop: '1rem' }}>
          <h2>App colors</h2>
          <p className="muted">These colors apply to the whole app for every user.</p>
          <div className="color-theme-grid">
            {COLOR_THEMES.map((theme) => {
              const colors = theme.deep ? theme.light : colorsFor({ id: theme.id, ...DEFAULT_CUSTOM }, 'dark')
              return (
                <button
                  key={theme.id}
                  type="button"
                  className={`color-theme-card ${choice.id === theme.id ? 'is-selected' : ''}`}
                  disabled={busy}
                  onClick={() => void onColor({ id: theme.id, accent: choice.accent, secondary: choice.secondary })}
                >
                  <span className="color-theme-swatches" aria-hidden>
                    <span style={{ background: colors.accent }} />
                    <span style={{ background: colors.secondary }} />
                  </span>
                  {theme.name}
                </button>
              )
            })}
            <button
              type="button"
              className={`color-theme-card ${choice.id === 'custom' ? 'is-selected' : ''}`}
              disabled={busy}
              onClick={() =>
                void onColor({
                  id: 'custom',
                  accent: choice.accent || DEFAULT_CUSTOM.accent,
                  secondary: choice.secondary || DEFAULT_CUSTOM.secondary,
                })
              }
            >
              <span className="color-theme-swatches" aria-hidden>
                <span style={{ background: choice.accent || DEFAULT_CUSTOM.accent }} />
                <span style={{ background: choice.secondary || DEFAULT_CUSTOM.secondary }} />
              </span>
              Custom
            </button>
          </div>
          {choice.id === 'custom' && (
            <div className="row-actions">
              <label>
                Accent
                <input
                  type="color"
                  value={choice.accent}
                  onInput={(e) =>
                    previewCustom({ id: 'custom', accent: e.currentTarget.value, secondary: choice.secondary })
                  }
                />
              </label>
              <label>
                Second color
                <input
                  type="color"
                  value={choice.secondary}
                  onInput={(e) =>
                    previewCustom({ id: 'custom', accent: choice.accent, secondary: e.currentTarget.value })
                  }
                />
              </label>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
