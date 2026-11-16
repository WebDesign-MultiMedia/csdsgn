import { createContext, useContext, useEffect, useState } from 'react'
import { applyTheme } from '../sanity/themes.js'
import { toImg } from '../sanity/image.js'
import { fallbackContent } from './fallback.js'
import { QUERY_URL } from './query.js'

// Content is fetched with a plain request to the same URL index.html preloads,
// so the browser can reuse that response instead of starting from scratch.
async function fetchContent() {
  const res = await fetch(QUERY_URL)
  if (!res.ok) throw new Error(`Sanity responded ${res.status}`)
  return (await res.json()).result
}

// The last content this visitor saw, so a repeat visit shows instantly while
// fresh content loads in the background.
const CACHE_KEY = 'cs_content_v1'
function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    return raw ? normalize(JSON.parse(raw)) : null
  } catch {
    return null
  }
}
function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data))
  } catch {
    /* storage full or blocked: fine, it's only a speed-up */
  }
}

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
  const [state, setState] = useState(() => {
    const cached = readCache()
    return cached ? { content: cached, status: 'cached' } : { content: null, status: 'loading' }
  })

  useEffect(() => {
    let alive = true
    const load = () =>
      fetchContent()
        .then((data) => {
          if (!alive) return
          writeCache(data)
          setState({ content: normalize(data), status: 'live' })
        })
        .catch((err) => {
          console.warn('[content] Sanity unavailable, using built-in content', err)
          if (alive) setState((s) => (s.content ? s : { content: fallbackContent, status: 'fallback' }))
        })

    load()
    // Never leave visitors on a blank screen if the network is slow
    const timeout = setTimeout(() => alive && setState((s) => (s.content ? s : { content: fallbackContent, status: 'fallback' })), 5000)

    // Live updates: when something is published in the admin, refresh. The
    // Sanity client is only needed for this, so it loads after the page is up.
    let timer
    let sub
    const startListening = () =>
      import('../sanity/client.js').then(({ client }) => {
        if (!alive) return
        sub = client
          .listen('*[_type in ["project", "siteSettings", "aboutPage"]]', {}, { visibility: 'query', includeResult: false })
          .subscribe({
            next: () => {
              clearTimeout(timer)
              timer = setTimeout(load, 600)
            },
            error: () => {},
          })
      })
    const idle = window.requestIdleCallback ? requestIdleCallback(startListening, { timeout: 4000 }) : setTimeout(startListening, 2500)

    return () => {
      alive = false
      clearTimeout(timeout)
      clearTimeout(timer)
      if (window.cancelIdleCallback) cancelIdleCallback(idle)
      else clearTimeout(idle)
      sub?.unsubscribe()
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
