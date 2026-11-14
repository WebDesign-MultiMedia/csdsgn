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

export function applyTheme(key) {
  const t = themes[key] || themes[defaultTheme]
  const root = document.documentElement
  root.style.setProperty('--accent', t.accent)
  root.style.setProperty('--accent-2', t.accent2)
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', '#121212')
}
