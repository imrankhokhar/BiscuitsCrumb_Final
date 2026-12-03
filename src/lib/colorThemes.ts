export const COLOR_THEME_IDS = [
  'mint',
  'ocean',
  'indigo',
  'violet',
  'rose',
  'amber',
  'coral',
  'teal',
  'slate',
  'forest',
  'noir',
  'midnight',
  'espresso',
  'oxblood',
  'pine',
] as const

export type PresetColorThemeId = (typeof COLOR_THEME_IDS)[number]
export type ColorThemeId = PresetColorThemeId | 'custom'

export type ColorChoice = {
  id: ColorThemeId
  accent: string
  secondary: string
}

type ModeColors = { accent: string; secondary: string; ink: string }

type Preset = {
  id: PresetColorThemeId
  name: string
  light: ModeColors
  dark: ModeColors
  deep?: boolean
}

export const COLOR_THEMES: Preset[] = [
  { id: 'mint', name: 'Jade', light: { accent: '#0e7a5f', secondary: '#a68456', ink: '#ffffff' }, dark: { accent: '#6ee0c0', secondary: '#e4c9a4', ink: '#06241c' } },
  { id: 'ocean', name: 'Sapphire', light: { accent: '#1d4e89', secondary: '#b08968', ink: '#ffffff' }, dark: { accent: '#9ec0f5', secondary: '#e7d0b4', ink: '#0c1830' } },
  { id: 'indigo', name: 'Indigo', light: { accent: '#3a3f8f', secondary: '#8d735b', ink: '#ffffff' }, dark: { accent: '#b7b6f0', secondary: '#e6d3be', ink: '#141428' } },
  { id: 'violet', name: 'Plum', light: { accent: '#6b3a6e', secondary: '#b08968', ink: '#ffffff' }, dark: { accent: '#e2b4ea', secondary: '#f0d8c0', ink: '#1c1020' } },
  { id: 'rose', name: 'Wine', light: { accent: '#8c3048', secondary: '#a68456', ink: '#ffffff' }, dark: { accent: '#f0a8bc', secondary: '#e8d2b0', ink: '#2a1018' } },
  { id: 'amber', name: 'Gilded', light: { accent: '#8d6a2f', secondary: '#3f5c4e', ink: '#ffffff' }, dark: { accent: '#e8c98a', secondary: '#c5d4c4', ink: '#241c0c' } },
  { id: 'coral', name: 'Clay', light: { accent: '#a24b3c', secondary: '#6a6248', ink: '#ffffff' }, dark: { accent: '#f0b2a4', secondary: '#d9d0b4', ink: '#2a1410' } },
  { id: 'teal', name: 'Lagoon', light: { accent: '#0f6e6a', secondary: '#a68456', ink: '#ffffff' }, dark: { accent: '#7ed9d2', secondary: '#ead7b8', ink: '#042220' } },
  { id: 'slate', name: 'Dusk', light: { accent: '#3e5870', secondary: '#a45d68', ink: '#ffffff' }, dark: { accent: '#b7d0e6', secondary: '#f0b7c0', ink: '#101820' } },
  { id: 'forest', name: 'Olive', light: { accent: '#3f5c3a', secondary: '#a68456', ink: '#ffffff' }, dark: { accent: '#c5d6a8', secondary: '#ead4b4', ink: '#121a10' } },
  { id: 'noir', name: 'Cobalt', deep: true, light: { accent: '#1d4ed8', secondary: '#0e7490', ink: '#ffffff' }, dark: { accent: '#60a5fa', secondary: '#22d3ee', ink: '#0c1830' } },
  { id: 'midnight', name: 'Amethyst', deep: true, light: { accent: '#6d28d9', secondary: '#7e22ce', ink: '#ffffff' }, dark: { accent: '#c4b5fd', secondary: '#e9d5ff', ink: '#1c1028' } },
  { id: 'espresso', name: 'Copper', deep: true, light: { accent: '#c2410c', secondary: '#b45309', ink: '#ffffff' }, dark: { accent: '#fdba74', secondary: '#fcd34d', ink: '#2a1408' } },
  { id: 'oxblood', name: 'Crimson', deep: true, light: { accent: '#be123c', secondary: '#9d174d', ink: '#ffffff' }, dark: { accent: '#fb7185', secondary: '#f9a8d4', ink: '#2a1018' } },
  { id: 'pine', name: 'Emerald', deep: true, light: { accent: '#047857', secondary: '#0f766e', ink: '#ffffff' }, dark: { accent: '#34d399', secondary: '#2dd4bf', ink: '#042018' } },
]

export const DEFAULT_CUSTOM = { accent: '#6d4b7a', secondary: '#c4a574' }

const HEX = /^#[0-9a-fA-F]{6}$/

export function isHexColor(value: string) {
  return HEX.test(value)
}

export function normalizeColorChoice(id: string, accent: string, secondary: string): ColorChoice {
  const safeAccent = isHexColor(accent) ? accent : DEFAULT_CUSTOM.accent
  const safeSecondary = isHexColor(secondary) ? secondary : DEFAULT_CUSTOM.secondary
  if (id === 'custom') return { id: 'custom', accent: safeAccent, secondary: safeSecondary }
  if (COLOR_THEME_IDS.includes(id as PresetColorThemeId)) {
    return { id: id as PresetColorThemeId, accent: safeAccent, secondary: safeSecondary }
  }
  return { id: 'mint', accent: safeAccent, secondary: safeSecondary }
}

function hexToRgb(hex: string): [number, number, number] {
  const n = hex.slice(1)
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)]
}

function rgbToHex(r: number, g: number, b: number) {
  const channel = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0')
  return `#${channel(r)}${channel(g)}${channel(b)}`
}

function mix(hex: string, toward: string, amount: number) {
  const from = hexToRgb(hex)
  const to = hexToRgb(toward)
  return rgbToHex(
    from[0] + (to[0] - from[0]) * amount,
    from[1] + (to[1] - from[1]) * amount,
    from[2] + (to[2] - from[2]) * amount,
  )
}

/** Dark enough to scan on white, still tinted with the theme accent. */
export function qrModuleColor(accent: string) {
  let color = isHexColor(accent) ? accent : '#0e7a5f'
  for (let i = 0; i < 8 && luminance(color) > 0.18; i++) color = mix(color, '#04110e', 0.4)
  return color
}

export function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const value = channel / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function shade(hex: string, mode: 'light' | 'dark') {
  const level = luminance(hex)
  if (mode === 'dark') return level < 0.45 ? mix(hex, '#ffffff', 0.42) : hex
  return level > 0.32 ? mix(hex, '#102018', 0.38) : hex
}

export function colorsFor(choice: ColorChoice, mode: 'light' | 'dark'): ModeColors {
  const preset = COLOR_THEMES.find((theme) => theme.id === choice.id)
  if (preset) return preset[mode]
  const accent = shade(isHexColor(choice.accent) ? choice.accent : DEFAULT_CUSTOM.accent, mode)
  const secondary = shade(isHexColor(choice.secondary) ? choice.secondary : DEFAULT_CUSTOM.secondary, mode)
  return { accent, secondary, ink: luminance(accent) > 0.62 ? '#102018' : '#ffffff' }
}

function rgba(hex: string, alpha: number) {
  const [r, g, b] = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

let active: ColorChoice = { id: 'mint', ...DEFAULT_CUSTOM }

export function activeColorChoice() {
  return active
}

/** Paint the stored app colors for the current light or dark mode. */
export function paintColorTheme(choice?: ColorChoice) {
  if (choice) active = choice
  const mode = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
  const colors = colorsFor(active, mode)
  const deep = COLOR_THEMES.find((theme) => theme.id === active.id)?.deep === true
  const root = document.documentElement
  const set = (name: string, value: string) => root.style.setProperty(name, value)
  set('--accent', colors.accent)
  set('--accent-2', colors.secondary)
  set('--accent-soft', rgba(colors.accent, mode === 'dark' ? 0.18 : 0.12))
  set('--accent-ink', colors.ink)
  set('--glow', rgba(colors.accent, mode === 'dark' ? 0.22 : 0.12))
  set('--glow-strong', rgba(colors.accent, mode === 'dark' ? 0.36 : 0.2))
  set('--focus', `0 0 0 3px ${rgba(colors.accent, 0.32)}`)
  set('--mesh-a', rgba(colors.accent, mode === 'dark' ? 0.16 : 0.08))
  set('--mesh-b', rgba(colors.secondary, mode === 'dark' ? 0.14 : 0.08))
  if (mode === 'dark' && deep) {
    set('--bg', mix('#07080a', colors.secondary, 0.62))
    set('--bg-elevated', mix('#101216', colors.secondary, 0.5))
    set('--bg-2', mix('#14181c', colors.accent, 0.28))
    set('--panel', mix('#121418', colors.accent, 0.34))
    set('--panel-hover', mix('#1a1e22', colors.accent, 0.4))
    set('--side-bg', mix('#0c0e10', colors.secondary, 0.55))
    set('--topbar-bg', rgba(mix('#0c0e10', colors.secondary, 0.5), 0.94))
  } else if (mode === 'dark') {
    set('--bg', mix('#0b0e14', colors.accent, 0.1))
    set('--bg-elevated', mix('#151b26', colors.accent, 0.12))
    set('--bg-2', mix('#1f2736', colors.accent, 0.12))
    set('--panel', mix('#1c2434', colors.accent, 0.14))
    set('--panel-hover', mix('#273143', colors.accent, 0.14))
    set('--side-bg', mix('#10151e', colors.accent, 0.12))
    set('--topbar-bg', rgba(mix('#0f1218', colors.accent, 0.12), 0.92))
  } else {
    set('--bg', mix('#f4f7f5', colors.accent, 0.08))
    set('--bg-elevated', mix('#f8faf8', colors.accent, 0.05))
    set('--bg-2', '#ffffff')
    set('--panel', '#ffffff')
    set('--panel-hover', mix('#f3f6f4', colors.accent, 0.06))
    set('--side-bg', mix('#e7eeea', colors.accent, 0.1))
    set('--topbar-bg', rgba(mix('#f4f7f5', colors.accent, 0.08), 0.9))
  }
}
