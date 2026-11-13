import { useState } from 'react'
import Lightbox from './Lightbox.jsx'
import Reveal from './Reveal.jsx'
import Img from './Img.jsx'

export default function Gallery({ images, title }) {
  const [active, setActive] = useState(null)

  return (
    <>
      <div className="masonry">
        {images.map((img, i) => (
          <Reveal key={img.src} className="masonry__item" delay={(i % 3) * 80}>
            <button className="tile" onClick={() => setActive(i)} aria-label={`Open image ${i + 1}${img.title ? `: ${img.title}` : ''}`}>
              <Img
                img={img}
                alt={img.title || `${title} — image ${i + 1}`}
                loading={i < 4 ? 'eager' : 'lazy'}
                sizes="(max-width: 680px) 50vw, 420px"
              />
              {img.title && <span className="tile__label">{img.title}</span>}
            </button>
          </Reveal>
        ))}
      </div>
      {active !== null && (
        <Lightbox images={images} index={active} projectTitle={title} onChange={setActive} onClose={() => setActive(null)} />
      )}
    </>
  )
}
