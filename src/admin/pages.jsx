import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { contrastOnSite, CUSTOM, inkFor, makeReadable, MIN_CONTRAST, normalizeHex, themes } from '../sanity/themes.js'
import { PhotoManager, PhotoSlots } from './Photos.jsx'
import { newKey, slugify, useStore } from './store.jsx'
import { Field, Icon, Modal, PageHead, StatusPill, Switch, TextInput, thumb } from './ui.jsx'

const BackLink = () => (
  <Link to="/admin" className="a-back">
    <Icon name="back" size={18} /> All projects
  </Link>
)

/* ================= Dashboard ================= */
export function Dashboard() {
  const { projects, status, update, create, docs } = useStore()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')

  const move = (index, dir) => {
    const list = [...projects]
    const [p] = list.splice(index, 1)
    list.splice(index + dir, 0, p)
    list.forEach((proj, i) => {
      if (proj.order !== i + 1) update(proj._id, (d) => void (d.order = i + 1))
    })
  }

  const addProject = async () => {
    const name = title.trim()
    if (!name) return
    let slug = slugify(name)
    while (docs[`project-${slug}`]) slug = `${slug}-2`
    const id = `project-${slug}`
    setAdding(false)
    setTitle('')
    await create({
      _id: id,
      _type: 'project',
      title: name,
      slug: { _type: 'slug', current: slug },
      category: '',
      blurb: '',
      order: projects.length + 1,
      hidden: false,
      images: [],
    }).catch(() => {})
    navigate(`/admin/project/${id}`)
  }

  return (
    <>
      <PageHead title="Your projects" sub="Click a project to change its text and photos. Use the arrows to change the order on the website." ids={projects.map((p) => p._id)}>
        <button className="a-btn" onClick={() => setAdding(true)}>
          <Icon name="plus" size={18} /> New project
        </button>
      </PageHead>

      <ul className="a-projects">
        {projects.map((p, i) => {
          const st = status(p._id)
          return (
            <li key={p._id} className={`a-project ${p.hidden ? 'is-hidden' : ''}`}>
              <Link to={`/admin/project/${p._id}`} className="a-project__link">
                <div className="a-project__img">
                  {p.cover?.asset || p.images?.[0] ? <img src={thumb(p.cover?.asset ? p.cover : p.images[0].image, 640, 440)} alt="" loading="lazy" /> : <Icon name="photo" size={36} />}
                </div>
                <div className="a-project__body">
                  <h3>{p.title || 'Untitled project'}</h3>
                  <p>
                    {p.category ? `${p.category} · ` : ''}
                    {p.images?.length || 0} photos
                  </p>
                  <div className="a-project__pills">
                    {p.hidden ? <StatusPill status="hidden" /> : null}
                    {st !== 'live' ? <StatusPill status={st} /> : null}
                  </div>
                </div>
              </Link>
              <div className="a-project__order">
                <button className="a-iconbtn a-iconbtn--sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${p.title} earlier`} title="Move earlier">
                  <Icon name="up" size={16} />
                </button>
                <span>{i + 1}</span>
                <button className="a-iconbtn a-iconbtn--sm" disabled={i === projects.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${p.title} later`} title="Move later">
                  <Icon name="down" size={16} />
                </button>
              </div>
            </li>
          )
        })}
        <li>
          <button className="a-project a-project--add" onClick={() => setAdding(true)}>
            <Icon name="plus" size={32} />
            <span>Add a new project</span>
          </button>
        </li>
      </ul>

      {adding ? (
        <Modal
          title="New project"
          onClose={() => setAdding(false)}
          actions={
            <>
              <button className="a-btn a-btn--ghost" onClick={() => setAdding(false)}>
                Cancel
              </button>
              <button className="a-btn a-btn--primary" disabled={!title.trim()} onClick={addProject}>
                Create project
              </button>
            </>
          }
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              addProject()
            }}
          >
            <TextInput label="Project name" value={title} onChange={setTitle} placeholder="e.g. Saks Holiday Windows" hint="You can add photos and a description next. It won’t show on the website until you press Publish." />
          </form>
        </Modal>
      ) : null}
    </>
  )
}

/* ================= Project ================= */
export function ProjectEditor() {
  const { id } = useParams()
  const { get, status, update, remove, docs } = useStore()
  const navigate = useNavigate()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const doc = get(id)

  if (!doc)
    return (
      <div className="a-empty">
        <p>This project doesn’t exist anymore.</p>
        <BackLink />
      </div>
    )

  const neverPublished = !docs[id]?.published
  const set = (field) => (value) =>
    update(id, (d) => {
      d[field] = value
      // Until a project is first published, its web address follows the title
      if (field === 'title' && neverPublished) d.slug = { _type: 'slug', current: slugify(value) }
    })

  return (
    <>
      <PageHead
        back={<BackLink />}
        title={doc.title || 'Untitled project'}
        sub={doc.hidden || status(id) !== 'live' ? <StatusPill status={doc.hidden ? 'hidden' : status(id)} /> : null}
        ids={[id]}
        viewUrl={!neverPublished && !doc.hidden ? `/work/${doc.slug?.current}` : null}
      />

      <div className="a-columns">
        <section className="a-card">
          <h2>Details</h2>
          <TextInput label="Project name" value={doc.title} onChange={set('title')} />
          <TextInput label="Category" value={doc.category} onChange={set('category')} placeholder="e.g. Retail, Furniture, Illustration" hint="A short label shown above the project name." />
          <TextInput label="Description" multiline rows={5} value={doc.blurb} onChange={set('blurb')} max={400} hint="One or two sentences reads best." />
          <Switch checked={!doc.hidden} onChange={(v) => set('hidden')(!v)} label="Show on website" sub={doc.hidden ? 'Hidden. It stays saved here, but visitors won’t see it.' : 'Visitors can see this project.'} />
          <p className="a-hint">
            Web address: <code>/work/{doc.slug?.current}</code>
          </p>
        </section>

        <section className="a-card a-card--cover">
          <h2>Cover photo</h2>
          <div className="a-cover">{doc.cover?.asset ? <img src={thumb(doc.cover, 720, 500)} alt="" /> : <Icon name="photo" size={36} />}</div>
          <p className="a-hint">
            Shown on the project card. To change it, tap the <Icon name="star" size={14} /> on any photo below.
          </p>
        </section>
      </div>

      <PhotoManager id={id} doc={doc} />

      <section className="a-card a-card--danger">
        <div>
          <h2>Delete this project</h2>
          <p className="a-sub">Removes it from the website and from this editor. If you just want it off the site for now, switch off “Show on website” instead.</p>
        </div>
        <button className="a-btn a-btn--danger" onClick={() => setConfirmDelete(true)}>
          <Icon name="trash" size={18} /> Delete project
        </button>
      </section>

      {confirmDelete ? (
        <Modal
          title={`Delete “${doc.title}”?`}
          onClose={() => setConfirmDelete(false)}
          actions={
            <>
              <button className="a-btn a-btn--ghost" onClick={() => setConfirmDelete(false)}>
                Keep it
              </button>
              <button
                className="a-btn a-btn--danger-solid"
                onClick={async () => {
                  if (await remove(id)) navigate('/admin')
                }}
              >
                Yes, delete forever
              </button>
            </>
          }
        >
          <p>This removes the project and its {doc.images?.length || 0} photos from the website right away. It can’t be undone.</p>
        </Modal>
      ) : null}
    </>
  )
}

/* ================= helpers for list fields ================= */
function LinesField({ label, hint, value = [], onChange, rows = 6, separator = '\n' }) {
  const [text, setText] = useState(() => value.join(separator === '\n' ? '\n' : '\n\n'))
  return (
    <TextInput
      label={label}
      hint={hint}
      multiline
      rows={rows}
      value={text}
      onChange={(t) => {
        setText(t)
        const parts = separator === '\n' ? t.split('\n') : t.split(/\n\s*\n/)
        onChange(parts.map((s) => s.trim()).filter(Boolean))
      }}
    />
  )
}

function RowsField({ label, hint, rows = [], fields, onChange, addLabel, type }) {
  const edit = (fn) => onChange((list = []) => fn(structuredClone(list)) )
  return (
    <div className="a-field">
      <div className="a-field__top">
        <label>{label}</label>
      </div>
      <ul className="a-rows">
        {rows.map((row, i) => (
          <li key={row._key || i} className="a-rowitem">
            <div className="a-rowitem__fields">
              {fields.map((f) =>
                f.multiline ? (
                  <textarea key={f.name} className="a-input" rows={2} placeholder={f.label} aria-label={f.label} value={row[f.name] || ''} onChange={(e) => edit((l) => ((l[i][f.name] = e.target.value), l))} />
                ) : (
                  <input key={f.name} className="a-input" placeholder={f.label} aria-label={f.label} value={row[f.name] || ''} onChange={(e) => edit((l) => ((l[i][f.name] = e.target.value), l))} />
                )
              )}
            </div>
            <div className="a-rowitem__tools">
              <button className="a-iconbtn a-iconbtn--sm" disabled={i === 0} aria-label="Move up" onClick={() => edit((l) => (l.splice(i - 1, 0, l.splice(i, 1)[0]), l))}>
                <Icon name="up" size={16} />
              </button>
              <button className="a-iconbtn a-iconbtn--sm" disabled={i === rows.length - 1} aria-label="Move down" onClick={() => edit((l) => (l.splice(i + 1, 0, l.splice(i, 1)[0]), l))}>
                <Icon name="down" size={16} />
              </button>
              <button className="a-iconbtn a-iconbtn--sm a-iconbtn--danger" aria-label="Remove" onClick={() => edit((l) => l.filter((_, n) => n !== i))}>
                <Icon name="trash" size={16} />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button className="a-btn a-btn--small" onClick={() => edit((l) => [...l, { _key: newKey(), _type: type }])}>
        <Icon name="plus" size={16} /> {addLabel}
      </button>
      {hint ? <p className="a-hint">{hint}</p> : null}
    </div>
  )
}

/** Small hook: editing helpers for one singleton document */
function useDoc(id) {
  const { get, update } = useStore()
  const doc = get(id) || {}
  const set = (field) => (value) =>
    update(id, (d) => {
      d[field] = typeof value === 'function' ? value(d[field]) : value
    })
  return [doc, set]
}

/* ================= Theme ================= */
export function ThemePage() {
  const [doc, set] = useDoc('siteSettings')
  const { update } = useStore()
  const current = doc.theme || 'orange'
  // Pick a colour = select "Custom" and save the colour in one go
  const setCustom = (hex) =>
    update('siteSettings', (d) => {
      d.theme = CUSTOM
      d.customAccent = hex
    })
  return (
    <>
      <PageHead title="Theme colour" sub="Pick the accent colour for buttons, highlights and the “CS” in the logo." ids={['siteSettings']} viewUrl="/" />
      <div className="a-themes">
        {Object.entries(themes).map(([key, t]) => (
          <button key={key} className={`a-theme ${current === key ? 'is-on' : ''}`} onClick={() => set('theme')(key)} style={{ '--sw': t.accent }} aria-pressed={current === key}>
            <ThemePreview />
            <div className="a-theme__foot">
              <span className="a-theme__dot" />
              <strong>{t.label}</strong>
              {current === key ? (
                <span className="a-theme__check">
                  <Icon name="check" size={16} /> Selected
                </span>
              ) : null}
            </div>
          </button>
        ))}
        <CustomTheme selected={current === CUSTOM} value={doc.customAccent} onPick={setCustom} />
      </div>
      <p className="a-hint a-center">This editor already shows your choice. Press Publish to put it on the website.</p>
    </>
  )
}

function ThemePreview() {
  return (
    <div className="a-theme__preview">
      <div className="a-theme__logo">
        <b>CS</b>DSGN
      </div>
      <div className="a-theme__head">
        Display Artist <b>&amp;</b>
        <br />
        Set Builder.
      </div>
      <span className="a-theme__btn">See the work</span>
    </div>
  )
}

const CUSTOM_START = '#e4572e'

function CustomTheme({ selected, value, onPick }) {
  const saved = normalizeHex(value)
  const hex = saved || CUSTOM_START
  const [text, setText] = useState(hex)
  useEffect(() => setText(hex), [hex])

  const ratio = contrastOnSite(hex)
  const readable = ratio >= MIN_CONTRAST
  const ink = inkFor(hex)

  return (
    <div className={`a-theme a-theme--custom ${selected ? 'is-on' : ''}`} style={{ '--sw': hex, '--swink': ink }}>
      <button type="button" className="a-theme__pick" onClick={() => onPick(hex)} aria-pressed={selected} aria-label="Use your custom colour">
        <ThemePreview />
      </button>
      <div className="a-custom">
        <div className="a-custom__head">
          <strong>Custom colour</strong>
          {selected ? (
            <span className="a-theme__check">
              <Icon name="check" size={16} /> Selected
            </span>
          ) : (
            <button type="button" className="a-btn a-btn--small" onClick={() => onPick(hex)}>
              Use this colour
            </button>
          )}
        </div>
        <p className="a-sub">Match your brand exactly. Pick a colour or type its hex code.</p>
        <div className="a-custom__inputs">
          <label className="a-swatch" title="Open colour picker">
            <input type="color" value={hex} onChange={(e) => onPick(e.target.value)} aria-label="Colour picker" />
          </label>
          <input
            className="a-input a-hex"
            value={text}
            spellCheck="false"
            maxLength={7}
            aria-label="Hex colour code"
            onChange={(e) => {
              setText(e.target.value)
              const h = normalizeHex(e.target.value)
              if (h && e.target.value.replace('#', '').length === 6) onPick(h)
            }}
            onBlur={() => {
              const h = normalizeHex(text)
              if (h) onPick(h)
              else setText(hex)
            }}
          />
        </div>
        {readable ? (
          <p className="a-custom__ok">
            <Icon name="check" size={16} /> Easy to read on your site. Buttons get {ink === '#ffffff' ? 'white' : 'dark'} text automatically.
          </p>
        ) : (
          <div className="a-custom__warn" role="status">
            <p>This colour is hard to see on your dark background. Small text and highlights would be hard to read.</p>
            <button type="button" className="a-btn a-btn--small" onClick={() => onPick(makeReadable(hex))}>
              Make it readable
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/* ================= Homepage ================= */
export function HomePage() {
  const [doc, set] = useDoc('siteSettings')
  return (
    <>
      <PageHead title="Homepage" sub="The big headline, intro and photos at the top of your website." ids={['siteSettings']} viewUrl="/" />
      <div className="a-columns">
        <section className="a-card">
          <h2>Top of the page</h2>
          <TextInput label="Headline" multiline rows={3} value={doc.heroTitle} onChange={set('heroTitle')} hint="Each new line starts a new line on the site. Every “&” shows in your accent colour." />
          <TextInput label="Intro sentence" multiline rows={3} value={doc.heroLead} onChange={set('heroLead')} />
          <TextInput label="Years of experience" value={doc.yearsLabel} onChange={set('yearsLabel')} placeholder="11+" />
        </section>
        <section className="a-card">
          <h2>Photo collage</h2>
          <p className="a-sub">Three photos next to the headline. Tap one to replace it.</p>
          <PhotoSlots images={doc.heroImages} max={3} onChange={set('heroImages')} labels={['Large photo', 'Small top', 'Small bottom']} />
        </section>
      </div>
      <section className="a-card">
        <h2>Further down the page</h2>
        <RowsField label="What I do" rows={doc.services} onChange={set('services')} type="service" addLabel="Add a service" fields={[{ name: 'title', label: 'Title' }, { name: 'text', label: 'Short description', multiline: true }]} />
        <LinesField label="Clients (scrolling row)" hint="One client per line." value={doc.clients} onChange={set('clients')} rows={8} />
        <TextInput label="Quote" multiline rows={2} value={doc.quote} onChange={set('quote')} />
      </section>
    </>
  )
}

/* ================= About ================= */
export function AboutPage() {
  const [doc, set] = useDoc('aboutPage')
  return (
    <>
      <PageHead title="About page" sub="Your bio, photos, experience and skills." ids={['aboutPage']} viewUrl="/about" />
      <div className="a-columns">
        <section className="a-card">
          <h2>Your story</h2>
          <TextInput label="Heading" value={doc.heading} onChange={set('heading')} />
          <TextInput label="Intro (larger text)" multiline rows={3} value={doc.intro} onChange={set('intro')} />
          <LinesField label="Bio" separator="paragraph" rows={12} value={doc.paragraphs} onChange={set('paragraphs')} hint="Leave an empty line between paragraphs." />
        </section>
        <section className="a-card">
          <h2>Photos</h2>
          <PhotoSlots images={doc.images} max={2} onChange={set('images')} labels={['Photo 1', 'Photo 2']} />
        </section>
      </div>
      <section className="a-card">
        <h2>Experience &amp; skills</h2>
        <RowsField label="Experience" rows={doc.experience} onChange={set('experience')} type="job" addLabel="Add a job" fields={[{ name: 'company', label: 'Company' }, { name: 'role', label: 'Role' }]} />
        <LinesField label="Tools & skills" hint="One per line." value={doc.tools} onChange={set('tools')} rows={8} />
      </section>
    </>
  )
}

/* ================= Contact ================= */
export function ContactPage() {
  const [doc, set] = useDoc('siteSettings')
  return (
    <>
      <PageHead title="Contact details" sub="Shown on the Contact page and at the bottom of every page." ids={['siteSettings']} viewUrl="/contact" />
      <section className="a-card a-card--narrow">
        <TextInput label="Email" type="email" value={doc.email} onChange={set('email')} />
        <TextInput label="Phone" value={doc.phone} onChange={set('phone')} />
        <TextInput label="Location" value={doc.location} onChange={set('location')} />
        <RowsField label="Social links" rows={doc.socials} onChange={set('socials')} type="social" addLabel="Add a link" fields={[{ name: 'label', label: 'Name (e.g. Instagram)' }, { name: 'href', label: 'Link (https://…)' }]} />
      </section>
    </>
  )
}
