import { useCallback, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

export default function Lightbox({ images, index, onClose, onChange, projectTitle }) {
  const img = images[index]
  const touch = useRef(null)
  const closeBtn = useRef(null)

  const prev = useCallback(() => onChange((index - 1 + images.length) % images.length), [index, images.length, onChange])
  const next = useCallback(() => onChange((index + 1) % images.length), [index, images.length, onChange])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtn.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose, prev, next])

  // Preload neighbours
  useEffect(() => {
    ;[index - 1, index + 1].forEach((i) => {
      const n = images[(i + images.length) % images.length]
      if (n) new Image().src = n.src
    })
  }, [index, images])

  if (!img) return null

  return createPortal(
    <div
      className="site lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`${projectTitle} — image ${index + 1} of ${images.length}`}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return
        const dx = e.changedTouches[0].clientX - touch.current
        if (Math.abs(dx) > 50) (dx > 0 ? prev() : next())
        touch.current = null
      }}
    >
      <div className="lightbox__top">
        <span className="lightbox__count">
          {String(index + 1).padStart(2, '0')} <span className="muted">/ {String(images.length).padStart(2, '0')}</span>
        </span>
        <button ref={closeBtn} className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
      </div>

      <button className="lightbox__nav lightbox__nav--prev icon-btn" onClick={prev} aria-label="Previous image">←</button>
      <figure className="lightbox__figure" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <img key={img.src} src={img.src} srcSet={img.srcSet} sizes="100vw" alt={img.title || `${projectTitle} ${index + 1}`} />
        {(img.title || img.caption) && (
          <figcaption>
            {img.title && <strong>{img.title}</strong>}
            {img.caption && <span>{img.caption}</span>}
          </figcaption>
        )}
      </figure>
      <button className="lightbox__nav lightbox__nav--next icon-btn" onClick={next} aria-label="Next image">→</button>
    </div>,
    document.body
  )
}
