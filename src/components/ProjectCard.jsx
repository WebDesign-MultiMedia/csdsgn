import { Link } from 'react-router-dom'
import Reveal from './Reveal.jsx'
import Img from './Img.jsx'

// `level`: heading level for the title, so the page outline doesn't skip levels
export default function ProjectCard({ project, index, delay = 0, size = '', level = 3 }) {
  const Title = `h${level}`
  const cover = project.cover || project.images[0]
  return (
    <Reveal className={`card ${size}`} delay={delay}>
      <Link to={`/work/${project.slug}`} className="card__link">
        <div className="card__media">
          <Img
            img={cover}
            cover
            alt={`${project.title} cover`}
            loading="lazy"
            aspect={size ? undefined : 4 / 3}
            sizes={size ? '(max-width: 680px) 100vw, 1200px' : '(max-width: 680px) 100vw, 600px'}
          />
          <span className="card__count">{project.images.length} images</span>
        </div>
        <div className="card__meta">
          <span className="card__num">{String(index + 1).padStart(2, '0')}</span>
          <div>
            <Title className="card__title">{project.title}</Title>
            <p className="card__cat">{project.category}</p>
          </div>
          <span className="card__arrow" aria-hidden="true">→</span>
        </div>
      </Link>
    </Reveal>
  )
}
