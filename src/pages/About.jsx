import { Fragment, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal.jsx'
import Img from '../components/Img.jsx'
import { useContent } from '../data/content.jsx'

/** Colour the last word of the heading, e.g. "Hi! I’m <Chris.>" */
function Heading({ text }) {
  const i = text.trim().lastIndexOf(' ')
  if (i < 0) return <span className="accent">{text}</span>
  return (
    <Fragment>
      {text.slice(0, i + 1)}
      <span className="accent">{text.slice(i + 1)}</span>
    </Fragment>
  )
}

export default function About() {
  const { about, site } = useContent()
  const [a, b] = about.images

  useEffect(() => {
    document.title = 'About — Chris Salucci'
  }, [])

  return (
    <section className="page">
      <div className="container">
        <div className="about">
          <div className="about__copy">
            <p className="eyebrow fade-up">About</p>
            <h1 className="h1 fade-up" style={{ '--d': '80ms' }}>
              <Heading text={about.heading} />
            </h1>
            <div className="prose fade-up" style={{ '--d': '160ms' }}>
              {about.intro && <p className="lead">{about.intro}</p>}
              {about.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </div>

          <div className="about__media fade-up" style={{ '--d': '200ms' }}>
            {a && <figure className="about__img about__img--a"><Img img={a} cover alt="Display build" sizes="(max-width: 960px) 80vw, 480px" /></figure>}
            {b && <figure className="about__img about__img--b"><Img img={b} cover alt="Display detail" sizes="(max-width: 960px) 50vw, 300px" /></figure>}
          </div>
        </div>

        <div className="about__grid">
          <Reveal>
            <h2 className="h3">Experience</h2>
            <ul className="timeline">
              {about.experience.map((e, i) => (
                <li key={e.company + i}>
                  <strong>{e.company}</strong>
                  <span className="muted">{e.role}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={120}>
            <h2 className="h3">Tools &amp; Skills</h2>
            <ul className="chips">
              {about.tools.map((t) => <li key={t}>{t}</li>)}
            </ul>

            <div className="contact-card">
              <p className="eyebrow">Get in touch</p>
              <p className="contact-card__name">{site.name}</p>
              <a href={`mailto:${site.email}`}>{site.email}</a>
              {site.phone && <a href={`tel:+1${site.phone.replace(/\D/g, '')}`}>{site.phone}</a>}
              <Link to="/contact" className="btn">Let’s Collaborate</Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
