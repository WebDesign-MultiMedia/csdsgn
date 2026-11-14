import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import BusinessCard, { cardData } from '../components/BusinessCard.jsx'
import { useContent } from '../data/content.jsx'

const projectTypes = ['Window / Retail Display', 'Showroom or Event Build', 'Props / Set', 'Graphic Design', 'Custom Build', 'Something else']

export default function Contact() {
  const { site, card } = useContent()
  const [flipped, setFlipped] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', type: projectTypes[0], message: '' })
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    document.title = 'Contact — Chris Salucci'
  }, [])

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  // No backend: compose a pre-filled email in the visitor's mail app.
  const submit = (e) => {
    e.preventDefault()
    const subject = `${form.type} — inquiry from ${form.name}`
    const body = `${form.message}\n\n— ${form.name}\n${form.email}`
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <section className="page">
      <div className="container contact">
        <div className="contact__intro">
          <p className="eyebrow fade-up">Contact</p>
          <h1 className="h1 fade-up" style={{ '--d': '80ms' }}>
            Let’s <span className="accent">Collaborate!</span>
          </h1>
          <p className="lead muted fade-up" style={{ '--d': '160ms' }}>
            Windows, showrooms, props, sets or graphics — tell me what you’re building and
            I’ll get back to you.
          </p>

          <div className="contact__lines fade-up" style={{ '--d': '220ms' }}>
            <div className="contact__line">
              <span className="eyebrow">Email</span>
              <div className="contact__row">
                <a href={`mailto:${site.email}`}>{site.email}</a>
                <button className="chip-btn" onClick={copy}>{copied ? 'Copied ✓' : 'Copy'}</button>
              </div>
            </div>
            <div className="contact__line">
              <span className="eyebrow">Phone</span>
              <a href={`tel:+1${site.phone.replace(/\D/g, '')}`}>{site.phone}</a>
            </div>
            <div className="contact__line">
              <span className="eyebrow">Studio</span>
              <span>{site.location}</span>
            </div>
            <div className="contact__line">
              <span className="eyebrow">Social</span>
              <div className="contact__socials">
                {site.socials.map((s) => (
                  <a key={s.label} href={s.href} target="_blank" rel="noreferrer">{s.label} ↗</a>
                ))}
              </div>
            </div>
          </div>

          <div className="contact-bcard fade-up" style={{ '--d': '280ms' }}>
            <BusinessCard data={cardData(card, site)} qrUrl={card.qrLink || `${window.location.origin}/card`} flipped={flipped} onFlip={() => setFlipped((f) => !f)} />
            <div className="contact-bcard__side">
              <div>
                <p className="eyebrow">Digital card</p>
                <p className="muted contact-bcard__text">Save my details to your phone, or tap the card for a QR code.</p>
              </div>
              <div className="contact-bcard__btns">
                <a className="btn btn--small" href="/api/vcard" download>
                  Save contact
                </a>
                <Link className="link-arrow" to="/card">
                  Open card <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        <form className="form fade-up" style={{ '--d': '200ms' }} onSubmit={submit}>
          <div className="field">
            <label htmlFor="name">Name</label>
            <input id="name" required value={form.name} onChange={update('name')} autoComplete="name" />
          </div>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" required value={form.email} onChange={update('email')} autoComplete="email" />
          </div>
          <fieldset className="field">
            <legend>Project type</legend>
            <div className="pills">
              {projectTypes.map((t) => (
                <label key={t} className={`pill ${form.type === t ? 'pill--on' : ''}`}>
                  <input type="radio" name="type" value={t} checked={form.type === t} onChange={update('type')} />
                  {t}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="field">
            <label htmlFor="message">Tell me about the project</label>
            <textarea id="message" rows={5} required value={form.message} onChange={update('message')} />
          </div>
          <button className="btn btn--full" type="submit">Send Message →</button>
          <p className="form__note muted">Opens your email app with your message ready to send.</p>
        </form>
      </div>
    </section>
  )
}
