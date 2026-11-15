import { useCallback, useEffect, useRef, useState } from 'react'
import { site } from '../data/site.js'
import { useStore } from './store.jsx'
import './welcome.css'

// How long the intro plays before it hands over to the editor (ms).
// The exit animation (EXIT) runs at the end of TOTAL.
const TOTAL = 3500
const EXIT = 550
const REDUCED_TOTAL = 1100

const LETTERS = [
  { ch: 'C', cs: true },
  { ch: 'S', cs: true },
  { ch: 'D' },
  { ch: 'S' },
  { ch: 'G' },
  { ch: 'N' },
]

const reducedMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/** Remember for this browser tab that the intro has already played */
const SEEN_KEY = 'cs_welcome_seen'
export function welcomeSeen() {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}
function markSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, '1')
  } catch {
    /* private mode: the intro may play again, which is fine */
  }
}

/**
 * Has this device opened the editor before? The very first visit says
 * "Welcome", every visit after that says "Welcome back".
 */
const VISITED_KEY = 'cs_admin_visited'
export function hasVisited() {
  try {
    return localStorage.getItem(VISITED_KEY) === '1'
  } catch {
    return true // storage blocked: assume a returning visitor
  }
}
function markVisited() {
  try {
    localStorage.setItem(VISITED_KEY, '1')
  } catch {
    /* ignore */
  }
}

/**
 * Full-screen 3D welcome shown right after logging in. It sits on top of the
 * editor, so projects load underneath while it plays.
 */
export default function Welcome({ onDone }) {
  const { docs, get, projects } = useStore()
  const [leaving, setLeaving] = useState(false)
  const done = useRef(false)
  const reduced = useRef(reducedMotion()).current
  const returning = useRef(hasVisited()).current

  const cardName = get('siteSettings')?.card?.name
  const first = String(cardName || site.name).trim().split(/\s+/)[0] || 'there'
  const count = projects.filter((p) => p && !p.trash).length

  const finish = useCallback(() => {
    if (done.current) return
    done.current = true
    setLeaving(true)
    setTimeout(onDone, reduced ? 250 : EXIT)
  }, [onDone, reduced])

  useEffect(() => {
    markSeen()
    markVisited()
    const t = setTimeout(finish, (reduced ? REDUCED_TOTAL : TOTAL) - (reduced ? 250 : EXIT))
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finish()
    }
    window.addEventListener('keydown', onKey)
    document.body.classList.add('is-welcome')
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('is-welcome')
    }
  }, [finish, reduced])

  return (
    <div
      className={`wl${leaving ? ' is-leaving' : ''}${reduced ? ' is-reduced' : ''}`}
      style={{ '--wl-total': `${TOTAL - EXIT}ms` }}
      onClick={finish}
      role="status"
      aria-live="polite"
    >
      <div className="wl-stage" aria-hidden="true">
        <div className="wl-floor" />
        <div className="wl-glow" />
      </div>

      <div className="wl-center">
        <div className="wl-scene" aria-hidden="true">
          <div className="wl-logo">
            {LETTERS.map((l, i) => (
              <span key={i} className={`wl-l${l.cs ? ' wl-l--cs' : ''}`} style={{ '--i': i }}>
                {l.ch}
              </span>
            ))}
          </div>
          <div className="wl-ruler">
            <span className="wl-ruler__tick" />
            <span className="wl-ruler__tick" />
          </div>
          <div className="wl-shadow" />
        </div>

        <h1 className="wl-title">
          {returning ? 'Welcome back' : 'Welcome'}, <span>{first}</span>
        </h1>
        <p className="wl-sub">
          {docs ? `Your workshop is ready${count ? ` · ${count} project${count === 1 ? '' : 's'}` : ''}` : 'Setting up your workshop…'}
        </p>
        <div className="wl-bar" aria-hidden="true">
          <span />
        </div>
      </div>

      <button
        type="button"
        className="wl-skip"
        onClick={(e) => {
          e.stopPropagation()
          finish()
        }}
      >
        Skip
      </button>
    </div>
  )
}
