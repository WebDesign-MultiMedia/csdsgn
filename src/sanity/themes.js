// The accent colours offered in the admin "Theme" picker.
// Each works on the site's charcoal background with dark button text.
export const themes = {
  orange: { label: 'CSDSGN Orange', accent: '#f2a01e', accent2: '#ffb547' },
  teal: { label: 'Workshop Teal', accent: '#2ec4b6', accent2: '#5ad8cc' },
  red: { label: 'Signal Red', accent: '#f0524f', accent2: '#ff7a77' },
  blue: { label: 'Blueprint Blue', accent: '#4ea1ff', accent2: '#7dbbff' },
  lime: { label: 'Level Lime', accent: '#a3d936', accent2: '#bbe85f' },
  violet: { label: 'Spray Violet', accent: '#a98bff', accent2: '#c2adff' },
}

export const defaultTheme = 'orange'
export const CUSTOM = 'custom'

/* ---------- colour maths for the custom colour ---------- */

const BG = '#111111' // site background
const DARK_INK = '#141414'
const LIGHT_INK = '#ffffff'
export const MIN_CONTRAST = 4.5 // WCAG AA for normal text: accent text on the dark background

/** '#abc' / 'abc' / '#aabbcc' -> '#aabbcc', or null if it isn't a colour */
export function normalizeHex(value) {
  let h = String(value || '').trim().replace(/^#/, '').toLowerCase()
  if (/^[0-9a-f]{3}$/.test(h)) h = h.replace(/./g, (c) => c + c)
  return /^[0-9a-f]{6}$/.test(h) ? `#${h}` : null
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const toHex = (c) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`

function luminance(hex) {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

/** Mix a colour toward white by `amount` (0..1) */
const lighten = (hex, amount) => toHex(rgb(hex).map((v) => v + (255 - v) * amount))

/** Button text that reads best on this colour: dark or white */
export const inkFor = (hex) => (contrast(hex, DARK_INK) >= contrast(hex, LIGHT_INK) ? DARK_INK : LIGHT_INK)

/** How readable the colour is as text/highlights on the charcoal background */
export const contrastOnSite = (hex) => contrast(hex, BG)

/** Lighten just enough to be readable on the background */
export function makeReadable(hex) {
  let out = hex
  for (let i = 1; i <= 20 && contrastOnSite(out) < MIN_CONTRAST; i++) out = lighten(hex, i * 0.05)
  return out
}

/** Full palette for a theme key (and the custom colour, when the key is 'custom') */
export function resolveTheme(key, customAccent) {
  const custom = key === CUSTOM ? normalizeHex(customAccent) : null
  if (custom) return { accent: custom, accent2: lighten(custom, 0.22), ink: inkFor(custom) }
  const t = themes[key] || themes[defaultTheme]
  return { accent: t.accent, accent2: t.accent2, ink: DARK_INK }
}

export function applyTheme(key, customAccent) {
  const t = resolveTheme(key, customAccent)
  const root = document.documentElement
  root.style.setProperty('--accent', t.accent)
  root.style.setProperty('--accent-2', t.accent2)
  root.style.setProperty('--accent-ink', t.ink)
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', '#121212')
}
