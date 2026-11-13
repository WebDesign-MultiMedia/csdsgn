import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api, AuthError } from './api.js'

/**
 * Holds every editable document. Each one has a `published` version (what the
 * website shows) and an optional `draft` (changes not on the website yet).
 * Edits are saved as drafts automatically; Publish makes them live.
 */
const StoreContext = createContext(null)
export const useStore = () => useContext(StoreContext)

export const newKey = () => Math.random().toString(36).slice(2, 10)
export const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'project'

export function StoreProvider({ onAuthLost, children }) {
  const [docs, setDocs] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [saveState, setSaveState] = useState('idle') // idle | saving | saved | error
  const [toasts, setToasts] = useState([])
  const ref = useRef({})
  const timers = useRef({})
  const queues = useRef({})
  const inFlight = useRef(0)

  const commit = (next) => {
    ref.current = next
    setDocs(next)
  }

  const toast = useCallback((message, opts = {}) => {
    const id = newKey()
    setToasts((t) => [...t, { id, message, ...opts }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), opts.duration || (opts.action ? 7000 : 3500))
  }, [])
  const dismissToast = (id) => setToasts((t) => t.filter((x) => x.id !== id))

  const handleError = useCallback(
    (err) => {
      if (err instanceof AuthError) return onAuthLost()
      console.error(err)
      toast(err.message || 'Something went wrong.', { tone: 'error' })
    },
    [onAuthLost, toast]
  )

  const load = useCallback(async () => {
    try {
      setLoadError(null)
      const { docs } = await api.content()
      commit(docs)
    } catch (err) {
      if (err instanceof AuthError) return onAuthLost()
      setLoadError(err.message)
    }
  }, [onAuthLost])

  useEffect(() => {
    load()
  }, [load])

  /* ----- saving ----- */

  const flush = useCallback(
    (id) => {
      clearTimeout(timers.current[id])
      delete timers.current[id]
      const doc = ref.current[id]?.draft
      if (!doc) return queues.current[id] || Promise.resolve()
      inFlight.current++
      setSaveState('saving')
      const run = (queues.current[id] || Promise.resolve())
        .then(() => api.save(doc))
        .then(() => {
          if (--inFlight.current === 0 && !Object.keys(timers.current).length) setSaveState('saved')
        })
        .catch((err) => {
          inFlight.current--
          setSaveState('error')
          handleError(err)
          throw err
        })
      queues.current[id] = run.catch(() => {})
      return run
    },
    [handleError]
  )

  const flushAll = useCallback(async () => {
    const ids = new Set([...Object.keys(timers.current), ...Object.keys(queues.current)])
    await Promise.all([...ids].map((id) => (timers.current[id] ? flush(id) : queues.current[id])))
  }, [flush])

  /** Change a document. `fn` receives a copy to modify. Saved as a draft shortly after. */
  const update = useCallback(
    (id, fn) => {
      const entry = ref.current[id] || { published: null, draft: null }
      const base = entry.draft || entry.published
      if (!base) return
      const copy = structuredClone(base)
      const result = fn(copy)
      const next = result === undefined ? copy : result
      commit({ ...ref.current, [id]: { ...entry, draft: next } })
      clearTimeout(timers.current[id])
      setSaveState('saving')
      timers.current[id] = setTimeout(() => flush(id), 900)
    },
    [flush]
  )

  const create = useCallback(
    (doc) => {
      commit({ ...ref.current, [doc._id]: { published: null, draft: doc } })
      return flush(doc._id)
    },
    [flush]
  )

  const publish = useCallback(
    async (ids) => {
      try {
        await flushAll()
        await api.publish(ids)
        const next = { ...ref.current }
        for (const id of ids) if (next[id]?.draft) next[id] = { published: next[id].draft, draft: null }
        commit(next)
        toast(ids.length > 1 ? 'Published! Your changes are live on the website.' : 'Published! It’s live on the website.', { tone: 'success' })
        return true
      } catch (err) {
        handleError(err)
        return false
      }
    },
    [flushAll, handleError, toast]
  )

  const discard = useCallback(
    async (id) => {
      try {
        clearTimeout(timers.current[id])
        delete timers.current[id]
        await queues.current[id]
        await api.discard(id)
        const entry = ref.current[id]
        const next = { ...ref.current }
        if (entry?.published) next[id] = { published: entry.published, draft: null }
        else delete next[id]
        commit(next)
        toast('Changes undone.')
      } catch (err) {
        handleError(err)
      }
    },
    [handleError, toast]
  )

  const remove = useCallback(
    async (id) => {
      try {
        clearTimeout(timers.current[id])
        delete timers.current[id]
        await queues.current[id]
        await api.remove(id)
        const next = { ...ref.current }
        delete next[id]
        commit(next)
        toast('Project deleted.')
        return true
      } catch (err) {
        handleError(err)
        return false
      }
    },
    [handleError, toast]
  )

  // Warn before closing the tab while a save is still running
  useEffect(() => {
    const onLeave = (e) => {
      if (inFlight.current || Object.keys(timers.current).length) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', onLeave)
    return () => window.removeEventListener('beforeunload', onLeave)
  }, [])

  const value = useMemo(() => {
    const get = (id) => (docs?.[id] ? docs[id].draft || docs[id].published : null)
    const status = (id) => {
      const e = docs?.[id]
      if (!e) return 'missing'
      if (!e.published) return 'new'
      if (e.draft) return 'changed'
      return 'live'
    }
    const projects = docs
      ? Object.keys(docs)
          .filter((id) => id.startsWith('project-'))
          .map(get)
          .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.title.localeCompare(b.title))
      : []
    const pending = docs ? Object.keys(docs).filter((id) => docs[id].draft) : []
    return { docs, loadError, reload: load, get, status, projects, pending, update, create, publish, discard, remove, saveState, toast, toasts, dismissToast, handleError }
  }, [docs, loadError, load, update, create, publish, discard, remove, saveState, toast, toasts, handleError])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
