import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal.jsx'
import ProjectCard from '../components/ProjectCard.jsx'
import Img from '../components/Img.jsx'
import { useContent } from '../data/content.jsx'

/** Render the headline, keeping line breaks and colouring every "&". */
function Headline({ text }) {
  return text.split('\n').map((line, i, arr) => (
    <Fragment key={i}>
      {line.split('&').map((part, j, parts) => (
        <Fragment key={j}>
          {part}
          {j < parts.length - 1 && <span className="accent">&amp;</span>}
        </Fragment>
      ))}
      {i < arr.length - 1 && <br />}
    </Fragment>
  ))
}

export default function Home() {
  const { projects, site, hero, clients, services, quote } = useContent()
  const totalImages = projects.reduce((n, p) => n + p.images.length, 0)
  const first = projects[0]?.images || []
  const strip = [1, 3, 9, 17, 23, 25, 28, 7, 13, 39].map((i) => first[i]).filter(Boolean)
  const stripImgs = strip.length >= 6 ? strip : first.slice(0, 10)

  return (
    <>
      {/* HERO */}
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            <p className="eyebrow hero__eyebrow fade-up">{site.name} — {site.location}</p>
            <h1 className="hero__title fade-up" style={{ '--d': '80ms' }}>
              <Headline text={hero.title} />
            </h1>
            <p className="hero__lead fade-up" style={{ '--d': '160ms' }}>{hero.lead}</p>
            <div className="hero__actions fade-up" style={{ '--d': '240ms' }}>
              <Link to="/work" className="btn">View the Work</Link>
              <Link to="/contact" className="btn btn--ghost">Let’s Collaborate</Link>
            </div>
          </div>

          <div className="hero__stack" aria-hidden="true">
            {hero.images.slice(0, 3).map((img, i) => (
              <figure key={img.src} className={`hero__img hero__img--${i + 1}`}>
                <Img img={img} cover loading="eager" aspect={[1, 4 / 3, 1][i]} sizes={i === 0 ? '(max-width: 960px) 80vw, 560px' : '(max-width: 960px) 50vw, 320px'} />
              </figure>
            ))}
            {hero.years && (
              <span className="hero__badge">
                <strong>{hero.years}</strong> years building
              </span>
            )}
          </div>
        </div>
      </section>

      {/* CLIENT MARQUEE */}
      {clients.length > 0 && (
        <section className="marquee" aria-label="Selected clients and collaborators">
          <div className="marquee__track">
            {[...clients, ...clients].map((c, i) => (
              <span key={i} className="marquee__item" aria-hidden={i >= clients.length}>
                {c}<span className="marquee__dot">●</span>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* SELECTED WORK */}
      <section className="section">
        <div className="container">
          <Reveal className="section__head">
            <div>
              <p className="eyebrow">Selected Work</p>
              <h2 className="h2">Built by hand, <span className="accent">designed with intent.</span></h2>
            </div>
            <Link to="/work" className="link-arrow">All projects →</Link>
          </Reveal>

          <div className="cards cards--home">
            {projects.map((p, i) => (
              <ProjectCard
                key={p.slug}
                project={p}
                index={i}
                delay={(i % 2) * 100}
                size={i === 0 || (i === projects.length - 1 && projects.length % 2 === 0) ? 'card--wide' : ''}
              />
            ))}
          </div>
        </div>
      </section>

      {/* IMAGE STRIP */}
      {stripImgs.length > 0 && (
        <section className="strip" aria-label="Display highlights">
          <div className="strip__track">
            {[...stripImgs, ...stripImgs].map((img, i) => (
              <Img key={i} img={img} loading="lazy" aria-hidden="true" aspect={1} sizes="(max-width: 818px) 180px, 300px" />
            ))}
          </div>
        </section>
      )}

      {/* SERVICES */}
      <section className="section">
        <div className="container split">
          <Reveal className="split__intro">
            <p className="eyebrow">What I Do</p>
            <h2 className="h2">From concept or sketch <span className="accent">to install.</span></h2>
            <p className="muted lead">
              I’m comfortable owning a project end to end — designing, ordering materials,
              building in the shop, cleanly painting, installing on site and allocating
              expenses along the way. Independently or with a team, under tight deadlines.
            </p>
            <div className="stats">
              {hero.years && <div><strong>{hero.years}</strong><span>Years of build, design &amp; install</span></div>}
              <div><strong>{projects.length}</strong><span>Project collections</span></div>
              <div><strong>{totalImages}</strong><span>Images of work</span></div>
            </div>
          </Reveal>

          <ol className="services">
            {services.map((s, i) => (
              <Reveal as="li" key={s.title + i} className="service" delay={i * 80}>
                <span className="service__num">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p className="muted">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ABOUT TEASER */}
      {quote && (
        <section className="section section--alt">
          <div className="container about-teaser">
            <Reveal className="about-teaser__quote">
              <p className="eyebrow">Hi! I’m Chris</p>
              <blockquote>“{quote}”</blockquote>
              <Link to="/about" className="link-arrow">More about me →</Link>
            </Reveal>
          </div>
        </section>
      )}
    </>
  )
}
