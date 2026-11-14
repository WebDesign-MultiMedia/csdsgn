import { createContext, useContext, useEffect, useState } from 'react'
import { client, toImg } from '../sanity/client.js'
import { applyTheme } from '../sanity/themes.js'
import { fallbackContent } from './fallback.js'

const asset = `asset->{_id, url, metadata{dimensions, lqip}}`
const QUERY = `{
  "settings": *[_id == "siteSettings"][0]{..., heroImages[]{..., ${asset}}, card{..., photo{..., ${asset}}}},
  "about": *[_id == "aboutPage"][0]{..., images[]{..., ${asset}}},
  "projects": *[_type == "project" && hidden != true && defined(slug.current)] | order(order asc, title asc){
    title, "slug": slug.current, category, blurb,
    cover{..., ${asset}},
    images[]{_key, title, caption, image{..., ${asset}}}
  }
}`

const or = (v, fb) => (v === undefined || v === null || (Array.isArray(v) && v.length === 0) || v === '' ? fb : v)

function normalize(data) {
  const fb = fallbackContent
  const s = data?.settings || {}
  const a = data?.about || {}
  const projects = (data?.projects || []).map((p) => {
    const images = (p.images || [])
      .map((i) => (i.image ? { ...toImg(i.image), title: i.title || '', caption: i.caption || '' } : null))
      .filter((i) => i?.src)
    return { ...p, images, cover: toImg(p.cover, 1200) || images[0] || null }
  })
  return {
    theme: s.theme || fb.theme,
    customAccent: s.customAccent || '',
    site: {
      ...fb.site,
      email: or(s.email, fb.site.email),
      phone: or(s.phone, fb.site.phone),
      location: or(s.location, fb.site.location),
      socials: or(s.socials?.filter((x) => x.href), fb.site.socials),
    },
    hero: {
      title: or(s.heroTitle, fb.hero.title),
      lead: or(s.heroLead, fb.hero.lead),
      years: or(s.yearsLabel, fb.hero.years),
      images: or((s.heroImages || []).map((i) => toImg(i, 1200)).filter(Boolean), fb.hero.images),
    },
    card: {
      name: or(s.card?.name, fb.card.name),
      role: or(s.card?.role, fb.card.role),
      intro: or(s.card?.intro, fb.card.intro),
      photo: s.card?.photo?.asset ? s.card.photo : null,
      showWork: s.card?.showWork !== false,
      qrLink: /^https?:\/\//i.test(s.card?.qrLink || '') ? s.card.qrLink.trim() : '',
    },
    clients: or(s.clients, fb.clients),
    services: or(s.services, fb.services),
    quote: or(s.quote, fb.quote),
    about: {
      heading: or(a.heading, fb.about.heading),
      intro: or(a.intro, fb.about.intro),
      paragraphs: or(a.paragraphs, fb.about.paragraphs),
      images: or((a.images || []).map((i) => toImg(i, 1200)).filter(Boolean), fb.about.images),
      experience: or(a.experience, fb.about.experience),
      tools: or(a.tools, fb.about.tools),
    },
    projects: projects.length ? projects : fb.projects,
  }
}

const ContentContext = createContext({ content: fallbackContent, status: 'fallback' })

export function ContentProvider({ children }) {
  const [state, setState] = useState({ content: null, status: 'loading' })

  useEffect(() => {
    let alive = true
    const load = () =>
      client
        .fetch(QUERY)
        .then((data) => alive && setState({ content: normalize(data), status: 'live' }))
        .catch((err) => {
          console.warn('[content] Sanity unavailable, using built-in content', err)
          if (alive) setState((s) => (s.content ? s : { content: fallbackContent, status: 'fallback' }))
        })

    load()
    // Never leave visitors on a blank screen if the network is slow
    const timeout = setTimeout(() => alive && setState((s) => (s.content ? s : { content: fallbackContent, status: 'fallback' })), 5000)

    // Live updates: when something is published in the admin, refresh.
    let timer
    const sub = client
      .listen('*[_type in ["project", "siteSettings", "aboutPage"]]', {}, { visibility: 'query', includeResult: false })
      .subscribe({
        next: () => {
          clearTimeout(timer)
          timer = setTimeout(load, 600)
        },
        error: () => {},
      })

    return () => {
      alive = false
      clearTimeout(timeout)
      clearTimeout(timer)
      sub.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (state.content) applyTheme(state.content.theme, state.content.customAccent)
  }, [state.content])

  if (!state.content) return <div className="boot" aria-label="Loading" />
  return <ContentContext.Provider value={state}>{children}</ContentContext.Provider>
}

export const useContent = () => useContext(ContentContext).content
export const useProject = (slug) => useContent().projects.find((p) => p.slug === slug)
