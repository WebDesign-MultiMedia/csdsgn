import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Logo from './Logo.jsx'
import { useContent } from '../data/content.jsx'

export default function Header() {
  const { projects, site } = useContent()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className={`header ${scrolled ? 'header--scrolled' : ''} ${open ? 'header--open' : ''}`}>
      <div className="header__inner container">
        <Link to="/" className="header__brand" aria-label="CSDSGN — home">
          <Logo />
        </Link>

        <nav className="header__nav" aria-label="Primary">
          <NavLink to="/work">Work</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/contact" className="btn btn--small">Let’s Collaborate</NavLink>
        </nav>

        <button
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          <span />
          <span />
        </button>
      </div>

      <div id="mobile-menu" className="menu" hidden={!open}>
        <div className="container menu__inner">
          <p className="eyebrow">Projects</p>
          <ul className="menu__projects">
            {projects.map((p, i) => (
              <li key={p.slug} style={{ '--i': i }}>
                <NavLink to={`/work/${p.slug}`}>
                  <span className="menu__num">{String(i + 1).padStart(2, '0')}</span>
                  {p.title}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="menu__links">
            <NavLink to="/work">All Work</NavLink>
            <NavLink to="/about">About</NavLink>
            <NavLink to="/contact">Contact</NavLink>
          </div>
          <a className="menu__mail" href={`mailto:${site.email}`}>{site.email}</a>
        </div>
      </div>
    </header>
  )
}
