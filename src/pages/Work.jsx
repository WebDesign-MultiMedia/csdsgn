import { useEffect } from 'react'
import ProjectCard from '../components/ProjectCard.jsx'
import { useContent } from '../data/content.jsx'

export default function Work() {
  const { projects } = useContent()

  useEffect(() => {
    document.title = 'Work — Chris Salucci'
  }, [])

  return (
    <section className="page">
      <div className="container">
        <header className="page__head">
          <p className="eyebrow fade-up">Portfolio</p>
          <h1 className="h1 fade-up" style={{ '--d': '80ms' }}>
            The <span className="accent">Work.</span>
          </h1>
          <p className="lead muted fade-up" style={{ '--d': '160ms' }}>
            Displays, installations, graphics, illustration and custom builds.
            Pick a collection to dive in.
          </p>
        </header>

        <div className="cards">
          {projects.map((p, i) => (
            <ProjectCard key={p.slug} project={p} index={i} delay={(i % 2) * 100} level={2} />
          ))}
        </div>
      </div>
    </section>
  )
}
