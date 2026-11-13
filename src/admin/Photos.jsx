import { useRef, useState } from 'react'
import { api, prepareImage } from './api.js'
import { newKey, useStore } from './store.jsx'
import { Icon, Modal, TextInput, thumb } from './ui.jsx'

const imageFromAsset = (assetId) => ({ _type: 'image', asset: { _type: 'reference', _ref: assetId } })

/** Upload files (3 at a time), showing a placeholder tile for each while it goes up. */
export function useUploader() {
  const { handleError } = useStore()
  const [uploads, setUploads] = useState([])

  async function uploadFiles(fileList, onEach) {
    const files = [...fileList].filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name))
    if (!files.length) return
    const items = files.map((file) => ({ key: newKey(), file, name: file.name, preview: URL.createObjectURL(file) }))
    setUploads((u) => [...u, ...items])
    let i = 0
    const worker = async () => {
      while (i < items.length) {
        const item = items[i++]
        try {
          const blob = await prepareImage(item.file)
          const asset = await api.upload(blob, item.name.replace(/\.(heic|heif)$/i, '.jpg'))
          onEach(imageFromAsset(asset._id))
        } catch (err) {
          handleError(new Error(`Couldn’t upload “${item.name}”. ${err.message}`))
        } finally {
          URL.revokeObjectURL(item.preview)
          setUploads((u) => u.filter((x) => x.key !== item.key))
        }
      }
    }
    await Promise.all([worker(), worker(), worker()])
  }
  return { uploads, uploadFiles }
}

function DropZone({ onFiles, compact, label = 'Add photos' }) {
  const input = useRef(null)
  const [over, setOver] = useState(false)
  return (
    <div
      className={`a-drop ${over ? 'is-over' : ''} ${compact ? 'a-drop--compact' : ''}`}
      onDragOver={(e) => {
        if (![...e.dataTransfer.types].includes('Files')) return
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return
        e.preventDefault()
        setOver(false)
        onFiles(e.dataTransfer.files)
      }}
    >
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => (onFiles(e.target.files), (e.target.value = ''))} />
      <button type="button" className="a-btn a-btn--primary" onClick={() => input.current.click()}>
        <Icon name="upload" size={18} /> {label}
      </button>
      {!compact ? <p>or drag photos from your computer and drop them here</p> : null}
    </div>
  )
}

/* ---------- the photo grid on a project page ---------- */
export function PhotoManager({ id, doc }) {
  const { update, toast } = useStore()
  const { uploads, uploadFiles } = useUploader()
  const [editing, setEditing] = useState(null) // index
  const [dragFrom, setDragFrom] = useState(null)
  const [dragOver, setDragOver] = useState(null)
  const [showTrash, setShowTrash] = useState(false)
  const images = doc.images || []
  const trash = doc.trash || []
  const coverRef = doc.cover?.asset?._ref

  const add = (image) =>
    update(id, (d) => {
      d.images = [...(d.images || []), { _key: newKey(), _type: 'galleryImage', image }]
      if (!d.cover?.asset) d.cover = image
    })

  const remove = (index) => {
    const photo = images[index]
    update(id, (d) => {
      const [gone] = d.images.splice(index, 1)
      d.trash = [gone, ...(d.trash || [])].slice(0, 40)
    })
    setEditing(null)
    toast('Photo deleted.', {
      action: {
        label: 'Undo',
        run: () =>
          update(id, (d) => {
            d.trash = (d.trash || []).filter((t) => t._key !== photo._key)
            d.images.splice(Math.min(index, d.images.length), 0, photo)
          }),
      },
    })
  }

  const restore = (key) =>
    update(id, (d) => {
      const photo = d.trash.find((t) => t._key === key)
      d.trash = d.trash.filter((t) => t._key !== key)
      d.images = [...(d.images || []), photo]
    })

  const move = (from, to) => {
    if (to < 0 || to >= images.length || from === to) return
    update(id, (d) => {
      const [p] = d.images.splice(from, 1)
      d.images.splice(to, 0, p)
    })
    if (editing === from) setEditing(to)
  }

  const makeCover = (index) => {
    update(id, (d) => {
      d.cover = { _type: 'image', asset: d.images[index].image.asset }
    })
    toast('Cover photo updated.')
  }

  const setText = (index, field, value) =>
    update(id, (d) => {
      d.images[index][field] = value
    })

  const current = editing !== null ? images[editing] : null

  return (
    <section className="a-card">
      <div className="a-card__head">
        <div>
          <h2>Photos</h2>
          <p className="a-sub">
            {images.length} photo{images.length === 1 ? '' : 's'} · Drag to change the order · <Icon name="star" size={14} /> marks the cover photo
          </p>
        </div>
        <DropZone onFiles={(f) => uploadFiles(f, add)} compact />
      </div>

      {images.length === 0 && !uploads.length ? <DropZone onFiles={(f) => uploadFiles(f, add)} /> : null}

      <ul className="a-grid">
        {images.map((p, i) => {
          const isCover = p.image?.asset?._ref === coverRef
          return (
            <li
              key={p._key}
              className={`a-tile ${dragFrom === i ? 'is-dragging' : ''} ${dragOver === i && dragFrom !== i ? 'is-target' : ''}`}
              draggable
              onDragStart={(e) => {
                setDragFrom(i)
                e.dataTransfer.effectAllowed = 'move'
              }}
              onDragOver={(e) => {
                if (dragFrom === null) return
                e.preventDefault()
                setDragOver(i)
              }}
              onDrop={(e) => {
                e.preventDefault()
                if (dragFrom !== null) move(dragFrom, i)
                setDragFrom(null)
                setDragOver(null)
              }}
              onDragEnd={() => {
                setDragFrom(null)
                setDragOver(null)
              }}
            >
              <button className="a-tile__img" onClick={() => setEditing(i)} aria-label={`Edit photo ${i + 1}`}>
                <img src={thumb(p.image, 360)} alt={p.title || ''} loading="lazy" draggable={false} />
                {p.title || p.caption ? <span className="a-tile__label">{p.title || p.caption}</span> : null}
              </button>
              <span className="a-tile__num">{i + 1}</span>
              {isCover ? (
                <span className="a-tile__cover">
                  <Icon name="star" size={12} fill="currentColor" /> Cover
                </span>
              ) : null}
              <div className="a-tile__tools">
                <button className={`a-iconbtn a-iconbtn--sm ${isCover ? 'is-on' : ''}`} title={isCover ? 'This is the cover photo' : 'Make cover photo'} aria-label="Make cover photo" onClick={() => makeCover(i)}>
                  <Icon name="star" size={16} fill={isCover ? 'currentColor' : 'none'} />
                </button>
                <button className="a-iconbtn a-iconbtn--sm" title="Edit caption" aria-label="Edit caption" onClick={() => setEditing(i)}>
                  <Icon name="edit" size={16} />
                </button>
                <button className="a-iconbtn a-iconbtn--sm a-iconbtn--danger" title="Delete photo" aria-label="Delete photo" onClick={() => remove(i)}>
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </li>
          )
        })}
        {uploads.map((u) => (
          <li key={u.key} className="a-tile a-tile--uploading">
            <div className="a-tile__img">
              <img src={u.preview} alt="" />
              <span className="a-spinner" />
            </div>
          </li>
        ))}
      </ul>

      {trash.length ? (
        <div className="a-trash">
          <button className="a-link" onClick={() => setShowTrash((s) => !s)}>
            <Icon name="trash" size={16} /> Recently deleted ({trash.length}) {showTrash ? '▴' : '▾'}
          </button>
          {showTrash ? (
            <ul className="a-grid a-grid--small">
              {trash.map((p) => (
                <li key={p._key} className="a-tile a-tile--trash">
                  <div className="a-tile__img">
                    <img src={thumb(p.image, 240)} alt="" loading="lazy" />
                  </div>
                  <button className="a-btn a-btn--small" onClick={() => restore(p._key)}>
                    <Icon name="undo" size={16} /> Restore
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {current ? (
        <Modal
          title={`Photo ${editing + 1} of ${images.length}`}
          wide
          onClose={() => setEditing(null)}
          actions={
            <>
              <button className="a-btn a-btn--danger" onClick={() => remove(editing)}>
                <Icon name="trash" size={18} /> Delete photo
              </button>
              <span className="a-spacer" />
              <button className="a-btn a-btn--primary" onClick={() => setEditing(null)}>
                Done
              </button>
            </>
          }
        >
          <div className="a-photoedit">
            <div className="a-photoedit__img">
              <img src={thumb(current.image, 1000, 0) || ''} alt="" />
            </div>
            <div className="a-photoedit__fields">
              <TextInput label="Title (optional)" value={current.title} onChange={(v) => setText(editing, 'title', v)} placeholder="e.g. Holiday window, 2023" />
              <TextInput label="Caption (optional)" multiline rows={4} value={current.caption} onChange={(v) => setText(editing, 'caption', v)} placeholder="A sentence about this photo" />
              <div className="a-row">
                <button className="a-btn" disabled={editing === 0} onClick={() => move(editing, editing - 1)}>
                  <Icon name="left" size={18} /> Move earlier
                </button>
                <button className="a-btn" disabled={editing === images.length - 1} onClick={() => move(editing, editing + 1)}>
                  Move later <Icon name="right" size={18} />
                </button>
              </div>
              <button className={`a-btn ${current.image?.asset?._ref === coverRef ? 'is-on' : ''}`} onClick={() => makeCover(editing)}>
                <Icon name="star" size={18} fill={current.image?.asset?._ref === coverRef ? 'currentColor' : 'none'} />
                {current.image?.asset?._ref === coverRef ? 'This is the cover photo' : 'Use as cover photo'}
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </section>
  )
}

/* ---------- fixed photo slots (homepage collage, about photos) ---------- */
export function PhotoSlots({ images = [], max, onChange, labels = [] }) {
  const { uploads, uploadFiles } = useUploader()
  const inputs = useRef([])
  const slots = Array.from({ length: max }, (_, i) => images[i] || null)

  // onChange receives a function of the latest list, so slow uploads never overwrite newer edits
  const put = (index, image) =>
    onChange((list = []) => {
      const next = [...list]
      next[Math.min(index, next.length)] = { ...image, _key: newKey() }
      return next.filter(Boolean)
    })

  return (
    <div className="a-slots">
      {slots.map((img, i) => (
        <div className="a-slot" key={i}>
          <input
            type="file"
            accept="image/*"
            hidden
            ref={(el) => (inputs.current[i] = el)}
            onChange={(e) => {
              uploadFiles(e.target.files, (image) => put(i, image))
              e.target.value = ''
            }}
          />
          <button className="a-slot__img" onClick={() => inputs.current[i].click()} aria-label={img ? `Replace ${labels[i] || 'photo'}` : `Add ${labels[i] || 'photo'}`}>
            {img ? <img src={thumb(img, 420, 520)} alt="" /> : uploads.length && i >= images.length ? <span className="a-spinner" /> : <Icon name="plus" size={28} />}
            <span className="a-slot__hint">{img ? 'Replace' : 'Add photo'}</span>
          </button>
          <div className="a-slot__foot">
            <span>{labels[i] || `Photo ${i + 1}`}</span>
            {img ? (
              <button className="a-iconbtn a-iconbtn--sm a-iconbtn--danger" aria-label="Remove photo" onClick={() => onChange((list = []) => list.filter((_, n) => n !== i))}>
                <Icon name="trash" size={16} />
              </button>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  )
}
