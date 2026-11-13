import { useEffect } from 'react'
import { Studio } from 'sanity'
import config from './sanity.config.js'

export default function StudioRoute() {
  useEffect(() => {
    document.title = 'Admin — CSDSGN'
    document.body.classList.add('is-studio')
    return () => document.body.classList.remove('is-studio')
  }, [])
  return (
    <div className="studio-root">
      <Studio config={config} />
    </div>
  )
}
