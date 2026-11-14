import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { imageUrl } from '../sanity/client.js'
import { useStore } from './store.jsx'

/* ---------- icons (inline, 24px grid, stroke) ---------- */
const PATHS = {
  plus: 'M12 5v14M5 12h14',
  upload: 'M12 16V4m0 0L7 9m5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3',
  star: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9L12 3Z',
  edit: 'M4 20h4L19 9l-4-4L4 16v4ZM14 6l4 4',
  back: 'M15 18l-6-6 6-6',
  up: 'M12 19V5m0 0-6 6m6-6 6 6',
  down: 'M12 5v14m0 0-6-6m6 6 6-6',
  left: 'M19 12H5m0 0 6-6m-6 6 6 6',
  right: 'M5 12h14m0 0-6-6m6 6-6 6',
  external: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'm5 12 5 5 9-10',
  undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  eyeOff: 'M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7c1.6 0 3-.4 4.3-1',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  palette: 'M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.5 0-1.2-1-1.5-1-2.5S13.3 15 14.5 15H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8ZM7.5 11.5h.01M10 7.5h.01M15 7.5h.01',
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-8Z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0',
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  photo: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9.5h.01',
  drag: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  card: 'M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11ZM7 10h5M7 14h3M15.5 11.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM13.5 15a2 2 0 0 1 4 0',
  copy: 'M9 9h10v10H9zM5 15V5h10',
  download: 'M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14',
}
export function Icon({ name, size = 20, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d={PATHS[name]} />
    </svg>
  )
}

/* ---------- images ---------- */
export const thumb = (img, w = 480, h = w) => {
  if (!img?.asset?._ref) return null
  const b = imageUrl(img).width(w)
  return (h ? b.height(h).fit('crop') : b).url()
}

/* ---------- form bits ---------- */
export function Field({ label, hint, children, count, max }) {
  const id = useId()
  return (
    <div className="a-field">
      <div className="a-field__top">
        <label htmlFor={id}>{label}</label>
        {max ? <span className={`a-count ${count > max ? 'is-over' : ''}`}>{count}/{max}</span> : null}
      </div>
      {typeof children === 'function' ? children(id) : children}
      {hint ? <p className="a-hint">{hint}</p> : null}
    </div>
  )
}

export function TextInput({ label, hint, value, onChange, multiline, rows = 3, max, placeholder, type = 'text' }) {
  return (
    <Field label={label} hint={hint} count={(value || '').length} max={max}>
      {(id) =>
        multiline ? (
          <textarea id={id} className="a-input" rows={rows} value={value || ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        ) : (
          <input id={id} className="a-input" type={type} value={value || ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        )
      }
    </Field>
  )
}

export function Switch({ checked, onChange, label, sub }) {
  return (
    <label className="a-switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="a-switch__track" aria-hidden="true">
        <span className="a-switch__dot" />
      </span>
      <span>
        <strong>{label}</strong>
        {sub ? <small>{sub}</small> : null}
      </span>
    </label>
  )
}

/* ---------- modal ---------- */
export function Modal({ title, onClose, children, actions, wide }) {
  const box = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  // Runs once when the popup opens (not on every keystroke), so typing never loses focus
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && closeRef.current()
    document.addEventListener('keydown', onKey)
    const first = box.current?.querySelector('.a-modal__body input, .a-modal__body textarea') || box.current?.querySelector('.a-modal__actions button')
    first?.focus()
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [])
  return createPortal(
    <div className="adm a-modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`a-modal__box ${wide ? 'a-modal__box--wide' : ''}`} ref={box}>
        <div className="a-modal__head">
          <h2>{title}</h2>
          <button className="a-iconbtn" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        <div className="a-modal__body">{children}</div>
        {actions ? <div className="a-modal__actions">{actions}</div> : null}
      </div>
    </div>,
    document.body
  )
}

/* ---------- toasts ---------- */
export function Toasts() {
  const { toasts, dismissToast } = useStore()
  return (
    <div className="a-toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`a-toast a-toast--${t.tone || 'info'}`}>
          {t.tone === 'success' ? <Icon name="check" /> : null}
          <span>{t.message}</span>
          {t.action ? (
            <button
              className="a-toast__action"
              onClick={() => {
                t.action.run()
                dismissToast(t.id)
              }}
            >
              {t.action.label}
            </button>
          ) : null}
        </div>
      ))}
    </div>
  )
}

/* ---------- status pill ---------- */
const STATUS = {
  live: ['Live on website', 'live'],
  changed: ['Unpublished changes', 'changed'],
  new: ['Not on website yet', 'new'],
  hidden: ['Hidden from website', 'hidden'],
}
export function StatusPill({ status }) {
  const [label, tone] = STATUS[status] || STATUS.live
  return <span className={`a-pill a-pill--${tone}`}>{label}</span>
}

/* ---------- page header with publish controls ---------- */
export function PageHead({ title, sub, ids, back, viewUrl, children }) {
  const { status, publish, discard } = useStore()
  const changed = ids.filter((id) => ['changed', 'new'].includes(status(id)))
  return (
    <header className="a-pagehead">
      <div className="a-pagehead__main">
        {back}
        <h1>{title}</h1>
        {sub ? <p className="a-sub">{sub}</p> : null}
      </div>
      <div className="a-pagehead__actions">
        {children}
        {viewUrl ? (
          <a className="a-btn a-btn--ghost" href={viewUrl} target="_blank" rel="noreferrer">
            <Icon name="external" size={18} /> View on site
          </a>
        ) : null}
        {changed.length ? (
          <>
            {changed.every((id) => status(id) === 'changed') ? (
              <button className="a-btn a-btn--ghost" onClick={() => changed.forEach(discard)}>
                <Icon name="undo" size={18} /> Undo changes
              </button>
            ) : null}
            <button className="a-btn a-btn--primary" onClick={() => publish(changed)}>
              Publish
            </button>
          </>
        ) : (
          <span className="a-live">
            <Icon name="check" size={18} /> Live on website
          </span>
        )}
      </div>
    </header>
  )
}
