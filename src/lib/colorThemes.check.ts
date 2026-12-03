import { COLOR_THEMES, colorsFor, luminance, normalizeColorChoice, qrModuleColor } from './colorThemes.ts'

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

assert(COLOR_THEMES.length === 15, 'fifteen presets')
const accents = new Set(COLOR_THEMES.map((theme) => theme.light.accent))
assert(accents.size === 15, 'presets use different accents')
const deep = COLOR_THEMES.filter((theme) => theme.deep)
assert(deep.length === 5, 'five dark combinations')
assert(
  deep.every((theme) => {
    const spread = (hex: string) => {
      const n = hex.slice(1)
      const channels = [0, 2, 4].map((index) => parseInt(n.slice(index, index + 2), 16))
      return Math.max(...channels) - Math.min(...channels)
    }
    return spread(theme.light.accent) >= 80 && spread(theme.light.secondary) >= 40
  }),
  'dark combinations stay colored',
)

const custom = colorsFor({ id: 'custom', accent: '#7c4dff', secondary: '#00bcd4' }, 'light')
assert(luminance(custom.accent) < 0.45, 'custom light accent stays dark enough for white text')
const customDark = colorsFor({ id: 'custom', accent: '#7c4dff', secondary: '#00bcd4' }, 'dark')
assert(luminance(customDark.accent) > 0.35, 'custom dark accent stays visible')

assert(normalizeColorChoice('nope', '', '').id === 'mint', 'unknown theme falls back to mint')
assert(normalizeColorChoice('custom', 'zz', '#c4a574').accent === '#6d4b7a', 'bad custom accent uses the default')
assert(luminance(qrModuleColor('#6ee0c0')) < 0.2, 'a light accent still scans')
assert(luminance(qrModuleColor('#0e7a5f')) <= 0.18, 'a dark accent stays dark')
assert(qrModuleColor('#be123c') !== qrModuleColor('#1d4e89'), 'the QR keeps the theme hue')

console.log('ok')
