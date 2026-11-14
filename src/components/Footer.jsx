import { Link } from 'react-router-dom'
import Logo from './Logo.jsx'
import { useContent } from '../data/content.jsx'

export default function Footer() {
  const { projects, site } = useContent()
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__cta">
          <p className="eyebrow">Have a project in mind?</p>
          <Link className="footer__big" to="/contact">
            Let’s Collaborate <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="footer__grid">
          <div>
            <Logo className="logo--footer" />
            <p className="muted footer__tag">{site.tagline}.</p>
          </div>
          <div>
            <h3 className="footer__h">Work</h3>
            <ul>
              {projects.map((p) => (
                <li key={p.slug}><Link to={`/work/${p.slug}`}>{p.title}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="footer__h">Contact</h3>
            <ul>
              <li><a href={`mailto:${site.email}`}>{site.email}</a></li>
              <li><a href={`tel:+1${site.phone.replace(/\D/g, '')}`}>{site.phone}</a></li>
              <li className="muted">{site.location}</li>
              <li>
                <a href="/api/vcard" download className="footer__save">
                  Save my contact <span aria-hidden="true">→</span>
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="footer__h">Follow</h3>
            <ul>
              {site.socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noreferrer">{s.label} ↗</a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer__bottom muted">
          <span>© {new Date().getFullYear()} {site.name}. All rights reserved.</span>
          <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  )
}
