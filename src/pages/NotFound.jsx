import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <section className="page page--center">
      <div className="container">
        <p className="eyebrow">404</p>
        <h1 className="h1">This page is still <span className="accent">under construction.</span></h1>
        <p className="lead muted">The page you’re looking for doesn’t exist or has moved.</p>
        <Link to="/" className="btn">Back home</Link>
      </div>
    </section>
  )
}
