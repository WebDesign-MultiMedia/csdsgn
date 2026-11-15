import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import BusinessCard, { cardData } from '../components/BusinessCard.jsx'
import { useContent } from '../data/content.jsx'

const I = {
  save: 'M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14',
  phone: 'M6.6 3h3l1.5 4.5-2.2 1.4a12 12 0 0 0 6.2 6.2l1.4-2.2L21 14.4v3A2.6 2.6 0 0 1 18.4 20 15.4 15.4 0 0 1 4 5.6 2.6 2.6 0 0 1 6.6 3Z',
  mail: 'M3.5 6h17v12h-17zM3.5 7l8.5 6.5L20.5 7',
  share: 'M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7',
  check: 'm5 12 5 5 9-10',
  flip: 'M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4',
}
const Svg = ({ d, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

const CARD_MAX = 560 // matches .bc max-width
const CARD_MIN = 240 // never shrink the card below this; scroll instead
const RATIO = 1.75 // card width / height

/**
 * When everything on the page can fit on one screen, shrink the card just
 * enough that it does, so the page doesn't scroll. With the "Selected work"
 * grid shown, the page is meant to scroll, so the card stays full size.
 */
function useFitToScreen(ref, enabled, deps) {
  useLayoutEffect(() => {
    const page = ref.current
    if (!page) return
    let frame
    const fit = () => {
      page.style.setProperty('--cp-card-w', `${CARD_MAX}px`)
      if (!enabled) return
      const card = page.querySelector('.bc')
      const overflow = page.scrollHeight - window.innerHeight
      if (!card || overflow <= 0) return
      const width = card.getBoundingClientRect().width
      const next = Math.max(CARD_MIN, Math.floor(width - overflow * RATIO))
      page.style.setProperty('--cp-card-w', `${next}px`)
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(fit)
    }
    fit()
    window.addEventListener('resize', schedule)
    document.fonts?.ready.then(schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedule)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps])
}

export default function CardPage() {
  const { card, site, projects } = useContent()
  // /card?qr opens on the QR side, handy for showing your phone to someone
  const [flipped, setFlipped] = useState(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('qr'))
  const [shared, setShared] = useState(false)
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const cardUrl = `${origin}/card`
  const tel = `tel:+1${site.phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '')}`

  useEffect(() => {
    document.title = `${card.name} | Business card`
    document.body.classList.add('is-cardpage')
    return () => document.body.classList.remove('is-cardpage')
  }, [card.name])

  const share = async () => {
    const data = { title: `${card.name} | ${card.role}`, text: card.intro, url: cardUrl }
    try {
      if (navigator.share) return await navigator.share(data)
      await navigator.clipboard.writeText(cardUrl)
      setShared(true)
      setTimeout(() => setShared(false), 2000)
    } catch {
      /* closed the share sheet */
    }
  }

  const work = card.showWork ? projects.filter((p) => p.cover?.src).slice(0, 4) : []
  const pageRef = useRef(null)
  useFitToScreen(pageRef, !work.length, [card, site])

  return (
    <div className="cardpage" ref={pageRef}>
      <div className="cp-bg" aria-hidden="true" />

      <header className="cp-top">
        <Link to="/" className="cp-brand" aria-label="CSDSGN home">
          <b>CS</b>DSGN
        </Link>
        <Link to="/work" className="cp-toplink">
          Portfolio <span aria-hidden="true">→</span>
        </Link>
      </header>

      <main className="cp-main">
        <h1 className="cp-sr">
          {card.name}: {card.role}
        </h1>

        <div className="cp-card">
          <BusinessCard
            data={cardData(card, site)}
            qrUrl={card.qrLink || cardUrl}
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
          />
        </div>

        <button type="button" className="cp-fliphint" onClick={() => setFlipped((f) => !f)}>
          <Svg d={I.flip} size={16} />
          {flipped ? 'Show the front' : 'Tap the card to show the QR code'}
        </button>

        <div className="cp-actions">
          <a className="cp-save" href="/api/vcard" download>
            <Svg d={I.save} />
            Save contact
          </a>
          <div className="cp-quick">
            <a className="cp-round" href={tel}>
              <Svg d={I.phone} />
              <span>Call</span>
            </a>
            <a className="cp-round" href={`mailto:${site.email}`}>
              <Svg d={I.mail} />
              <span>Email</span>
            </a>
            <button type="button" className="cp-round" onClick={share}>
              <Svg d={shared ? I.check : I.share} />
              <span aria-live="polite">{shared ? 'Copied' : 'Share'}</span>
            </button>
          </div>
        </div>

        {card.intro ? <p className="cp-intro">{card.intro}</p> : null}

        {site.socials?.length ? (
          <ul className="cp-socials">
            {site.socials.map((s) => (
              <li key={s.href}>
                <a href={s.href} target="_blank" rel="noreferrer">
                  {s.label} <span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        ) : null}

        {work.length ? (
          <section className="cp-work" aria-labelledby="cp-work-h">
            <div className="cp-work__head">
              <h2 id="cp-work-h">Selected work</h2>
              <Link to="/work">
                See all <span aria-hidden="true">→</span>
              </Link>
            </div>
            <ul className="cp-work__grid">
              {work.map((p) => (
                <li key={p.slug}>
                  <Link to={`/work/${p.slug}`} className="cp-tile">
                    <img src={p.cover.src} srcSet={p.cover.srcSet} sizes="(max-width: 600px) 45vw, 260px" alt="" loading="lazy" style={{ objectPosition: p.cover.pos }} />
                    <span>{p.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>

      <footer className="cp-foot">
        <Link to="/">
          © {new Date().getFullYear()} {site.name} · CSDSGN
        </Link>
      </footer>
    </div>
  )
}
