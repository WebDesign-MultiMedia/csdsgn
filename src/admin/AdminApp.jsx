import { useCallback, useEffect, useState } from 'react'
import { NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { applyTheme } from '../sanity/themes.js'
import { api } from './api.js'
import CardEditor from './CardEditor.jsx'
import { AboutPage, ContactPage, Dashboard, HomePage, ProjectEditor, ThemePage } from './pages.jsx'
import { StoreProvider, useStore } from './store.jsx'
import { Icon, Toasts } from './ui.jsx'
import Welcome, { hasVisited, welcomeSeen } from './Welcome.jsx'
import './admin.css'

const NAV = [
  { to: '/admin', label: 'Projects', icon: 'grid', end: true },
  { to: '/admin/theme', label: 'Theme', icon: 'palette' },
  { to: '/admin/home', label: 'Homepage', icon: 'home' },
  { to: '/admin/about', label: 'About', icon: 'user' },
  { to: '/admin/contact', label: 'Contact', icon: 'mail' },
  { to: '/admin/card', label: 'Card', icon: 'card' },
]

// Last theme seen on this device, so the editor (and its welcome intro) opens
// in the right colour before the settings have loaded.
const THEME_KEY = 'cs_admin_theme'
function rememberTheme(theme, customAccent) {
  try {
    localStorage.setItem(THEME_KEY, JSON.stringify({ theme, customAccent: customAccent || '' }))
  } catch {
    /* storage blocked: the default colour shows until settings load */
  }
}
function applyRememberedTheme() {
  try {
    const t = JSON.parse(localStorage.getItem(THEME_KEY) || 'null')
    if (t?.theme) applyTheme(t.theme, t.customAccent)
  } catch {
    /* ignore */
  }
}

function Brand() {
  return (
    <span className="a-brand">
      <span className="a-brand__cs">CS</span>DSGN <small>Editor</small>
    </span>
  )
}

function Login({ onDone }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.login(password)
      onDone()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return (
    <div className="a-login">
      <form className="a-login__box" onSubmit={submit}>
        <Brand />
        <h1>{hasVisited() ? 'Welcome back' : 'Welcome'}</h1>
        <p className="a-sub">Enter your password to edit your website.</p>
        <label className="a-field">
          <span className="a-field__top">
            <span>Password</span>
          </span>
          <input className="a-input" type="password" autoComplete="current-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error ? <p className="a-error">{error}</p> : null}
        <button className="a-btn a-btn--primary a-btn--block" disabled={!password || busy}>
          {busy ? 'Checking…' : 'Log in'}
        </button>
        <a className="a-link a-center" href="/">
          ← Back to the website
        </a>
      </form>
    </div>
  )
}

function SaveIndicator() {
  const { saveState } = useStore()
  if (saveState === 'saving') return <span className="a-saving">Saving…</span>
  if (saveState === 'error') return <span className="a-saving is-error">Not saved</span>
  if (saveState === 'saved') return <span className="a-saving is-ok"><Icon name="check" size={16} /> Draft saved</span>
  return null
}

function PublishBar() {
  const { pending, publish, get } = useStore()
  const [busy, setBusy] = useState(false)
  if (!pending.length) return null
  const names = pending.map((id) => (id === 'siteSettings' ? 'Site settings' : id === 'aboutPage' ? 'About page' : get(id)?.title || 'Project'))
  return (
    <div className="a-publishbar" role="region" aria-label="Unpublished changes">
      <div>
        <strong>
          {pending.length} change{pending.length === 1 ? '' : 's'} not on the website yet
        </strong>
        <span>{names.join(', ')}</span>
      </div>
      <button
        className="a-btn a-btn--primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          await publish(pending)
          setBusy(false)
        }}
      >
        {busy ? 'Publishing…' : 'Publish all'}
      </button>
    </div>
  )
}

function Shell({ onLogout }) {
  const { docs, loadError, reload, get } = useStore()
  const settings = get('siteSettings')
  const theme = settings?.theme
  const customAccent = settings?.customAccent
  useEffect(() => {
    applyTheme(theme, customAccent)
    if (theme) rememberTheme(theme, customAccent)
  }, [theme, customAccent])

  return (
    <div className="a-shell">
      <header className="a-top">
        <div className="a-top__inner">
          <NavLink to="/admin" className="a-top__brand">
            <Brand />
          </NavLink>
          <nav className="a-nav" aria-label="Editor sections">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className="a-nav__link">
                <Icon name={n.icon} size={18} />
                <span>{n.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="a-top__right">
            <SaveIndicator />
            <a className="a-btn a-btn--ghost a-btn--small" href="/" target="_blank" rel="noreferrer">
              <Icon name="external" size={16} /> <span className="a-hide-sm">Website</span>
            </a>
            <button className="a-iconbtn" onClick={onLogout} aria-label="Log out" title="Log out">
              <Icon name="logout" />
            </button>
          </div>
        </div>
      </header>

      <main className="a-main">
        {loadError ? (
          <div className="a-empty">
            <p>Couldn’t load your content. {loadError}</p>
            <button className="a-btn" onClick={reload}>
              Try again
            </button>
          </div>
        ) : !docs ? (
          <div className="a-empty">
            <span className="a-spinner" />
          </div>
        ) : (
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="project/:id" element={<ProjectEditor />} />
            <Route path="theme" element={<ThemePage />} />
            <Route path="home" element={<HomePage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="card" element={<CardEditor />} />
            <Route path="*" element={<Dashboard />} />
          </Routes>
        )}
      </main>
      <PublishBar />
      <Toasts />
    </div>
  )
}

export default function AdminApp() {
  const [authed, setAuthed] = useState(null)
  const [welcome, setWelcome] = useState(false)
  const navigate = useNavigate()
  // Every login (and every new visit that plays the welcome) opens on Projects
  const startFresh = useCallback(() => {
    navigate('/admin', { replace: true })
    window.scrollTo(0, 0)
    setWelcome(true)
  }, [navigate])

  useEffect(() => {
    document.title = 'Editor — CSDSGN'
    document.body.classList.add('is-admin')
    applyRememberedTheme()
    api
      .session()
      .then((s) => {
        setAuthed(!!s.authed)
        if (s.authed && !welcomeSeen()) startFresh()
      })
      .catch(() => setAuthed(false))
    return () => document.body.classList.remove('is-admin')
  }, [])

  const lost = useCallback(() => setAuthed(false), [])
  const logout = async () => {
    await api.logout().catch(() => {})
    setAuthed(false)
  }

  return (
    <div className="adm">
      {authed === null ? (
        <div className="a-empty a-empty--full">
          <span className="a-spinner" />
        </div>
      ) : authed ? (
        <StoreProvider onAuthLost={lost}>
          <Shell onLogout={logout} />
          {welcome ? <Welcome onDone={() => setWelcome(false)} /> : null}
        </StoreProvider>
      ) : (
        <Login
          onDone={() => {
            setAuthed(true)
            startFresh()
          }}
        />
      )}
    </div>
  )
}
