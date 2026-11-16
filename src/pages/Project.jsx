import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import Gallery from '../components/Gallery.jsx'
import Img from '../components/Img.jsx'
import NotFound from './NotFound.jsx'
import { useContent } from '../data/content.jsx'

export default function Project() {
  const { slug } = useParams()
  const { projects } = useContent()
  const project = projects.find((p) => p.slug === slug)

  useEffect(() => {
    if (project) document.title = `${project.title} — Chris Salucci`
  }, [project])

  if (!project) return <NotFound />

  const idx = projects.indexOf(project)
  const next = projects[(idx + 1) % projects.length]
  const featured = project.images.filter((i) => i.caption && i.caption.length > 120)

  return (
    <article className="page">
      <div className="container">
        <nav className="crumbs fade-up" aria-label="Breadcrumb">
          <Link to="/work">Work</Link> <span aria-hidden="true">/</span> <span>{project.title}</span>
        </nav>

        <header className="project__head">
          <div>
            <p className="eyebrow fade-up" style={{ '--d': '40ms' }}>
              {String(idx + 1).padStart(2, '0')}{project.category ? ` — ${project.category}` : ''}
            </p>
            <h1 className="h1 fade-up" style={{ '--d': '80ms' }}>{project.title}</h1>
          </div>
          <div className="project__aside fade-up" style={{ '--d': '160ms' }}>
            {project.blurb && <p className="lead">{project.blurb}</p>}
            <dl className="project__facts">
              {project.category && <div><dt>Category</dt><dd>{project.category}</dd></div>}
              <div><dt>Images</dt><dd>{project.images.length}</dd></div>
              <div><dt>Studio</dt><dd>CSDSGN, Brooklyn</dd></div>
            </dl>
          </div>
        </header>

        {featured.map((f) => (
          <aside key={f.src} className="note fade-up">
            {f.title && <h2 className="note__title">{f.title}</h2>}
            {f.caption.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
          </aside>
        ))}

        <Gallery images={project.images} title={project.title} />

        {next && next !== project && (
          <Link to={`/work/${next.slug}`} className="next">
            <div className="next__text">
              <span className="eyebrow">Next Project</span>
              <span className="next__title">{next.title} <span className="accent">→</span></span>
            </div>
            <div className="next__media">
              <Img img={next.cover || next.images[0]} cover loading="lazy" aspect={16 / 10} sizes="(max-width: 680px) 100vw, 600px" />
            </div>
          </Link>
        )}
      </div>
    </article>
  )
}
