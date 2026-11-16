import { useEffect, useRef } from 'react'
import { useQrSvg } from '../lib/qr.js'
import { imageUrl } from '../sanity/image.js'
import './card.css'

/** Card props from the site content (useContent): same card on /card and the Contact page. */
export function cardData(card, site) {
  return {
    name: card.name,
    role: card.role,
    location: site.location,
    phone: site.phone,
    email: site.email,
    website: window.location.origin,
    photoUrl: card.photo ? imageUrl(card.photo).width(400).height(400).fit('crop').url() : null,
  }
}

const MAX_TILT = 14 // degrees

const host = (url = '') => url.replace(/^https?:\/\//, '').replace(/\/$/, '')

/**
 * A physical-feeling 3D business card.
 * Front: name & title. Back: QR code that opens the card page.
 * Tilts toward the pointer (or with the phone on Android), tap/click flips it.
 *
 * data: { name, role, location, phone, email, photoUrl, website }
 */
export default function BusinessCard({ data, qrUrl, flipped, onFlip, interactive = true }) {
  const stage = useRef(null)
  const qr = useQrSvg(qrUrl)

  useEffect(() => {
    const el = stage.current
    if (!el || !interactive) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0
    const set = (rx, ry, gx, gy) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--rx', rx.toFixed(2))
        el.style.setProperty('--ry', ry.toFixed(2))
        el.style.setProperty('--gx', `${gx.toFixed(1)}%`)
        el.style.setProperty('--gy', `${gy.toFixed(1)}%`)
      })
    }

    const move = (e) => {
      if (e.pointerType === 'touch') return
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width // 0..1
      const y = (e.clientY - r.top) / r.height
      el.classList.add('is-tilting')
      set((0.5 - y) * MAX_TILT * 2, (x - 0.5) * MAX_TILT * 2, x * 100, y * 100)
    }
    const leave = () => {
      el.classList.remove('is-tilting')
      set(0, 0, 50, 30)
    }

    // Android lets pages read the phone's angle without asking; iPhone needs a prompt, so it gets the idle float instead
    let base = null
    const orient = (e) => {
      if (e.beta == null || e.gamma == null) return
      base ??= { b: e.beta, g: e.gamma }
      const clamp = (v) => Math.max(-MAX_TILT, Math.min(MAX_TILT, v))
      const rx = clamp((base.b - e.beta) * 0.6)
      const ry = clamp((e.gamma - base.g) * 0.6)
      el.classList.add('is-tilting', 'is-gyro')
      set(rx, ry, 50 + ry * 3, 30 - rx * 3)
    }
    const canOrient = typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission !== 'function' && window.matchMedia('(hover: none)').matches

    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    if (canOrient) window.addEventListener('deviceorientation', orient)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      window.removeEventListener('deviceorientation', orient)
    }
  }, [interactive])

  const { name = '', role = '', location = '', phone = '', email = '', photoUrl, website = '' } = data
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

  return (
    <div className={`bc ${flipped ? 'is-flipped' : ''}`} ref={stage}>
      <div className="bc-float">
        <button
          type="button"
          className="bc-tilt"
          onClick={onFlip}
          aria-pressed={!!flipped}
        >
          {/* The button is named by the visible side's own text (screen readers skip the hidden side) */}
          <div className="bc-flip">
            {/* ---------- FRONT ---------- */}
            <div className="bc-face bc-front" aria-hidden={flipped}>
              <div className="bc-front__grain" />
              <span className="bc-monogram" aria-hidden="true">CS</span>
              <div className="bc-ruler" aria-hidden="true" />

              <div className="bc-front__top bc-z1">
                <span className="bc-logo">
                  <b>CS</b>DSGN
                </span>
                <span className="bc-photo bc-z2">
                  {photoUrl ? <img src={photoUrl} alt="" draggable="false" /> : <span>{initials || 'CS'}</span>}
                </span>
              </div>

              <div className="bc-front__body bc-z2">
                <span className="bc-name">{name}</span>
                <span className="bc-role">{role}</span>
              </div>

              <div className="bc-front__foot bc-z1">
                <span>{location}</span>
                <span className="bc-flipcue">
                  Flip <span aria-hidden="true">↻</span>
                  <span className="bc-sr"> to see the QR code</span>
                </span>
              </div>
              <div className="bc-glare" />
            </div>

            {/* ---------- BACK ---------- */}
            <div className="bc-face bc-back" aria-hidden={!flipped}>
              <div className="bc-ruler bc-ruler--ink" aria-hidden="true" />
              <div className="bc-qr bc-z2">
                <span className="bc-qr__code" dangerouslySetInnerHTML={{ __html: qr }} />
                <i className="bc-qr__corner bc-qr__corner--tl" />
                <i className="bc-qr__corner bc-qr__corner--br" />
              </div>
              <div className="bc-back__info bc-z1">
                <span className="bc-back__label">Scan for my contact card</span>
                <span className="bc-sr">Press to flip back to the front.</span>
                {phone ? <span>{phone}</span> : null}
                {email ? <span className="bc-back__email">{email}</span> : null}
                {website ? <span className="bc-back__web">{host(website)}</span> : null}
                <span className="bc-logo bc-logo--ink">
                  <b>CS</b>DSGN
                </span>
              </div>
              <div className="bc-glare bc-glare--paper" />
            </div>
          </div>
        </button>
      </div>
      <div className="bc-shadow" aria-hidden="true" />
    </div>
  )
}
