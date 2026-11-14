import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import BusinessCard from '../components/BusinessCard.jsx'
import { fallbackContent } from '../data/fallback.js'
import { qrFiles } from '../lib/qr.js'
import { imageUrl } from '../sanity/client.js'
import { PhotoSlots } from './Photos.jsx'
import { useStore } from './store.jsx'
import { Icon, PageHead, Switch, TextInput } from './ui.jsx'

const fb = fallbackContent.card

// Live address of the site. Used when the editor runs locally, so the QR never points at localhost.
const PRODUCTION = 'https://csdsgn-cms.vercel.app'
const isWebLink = (v = '') => /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v.trim())

export default function CardEditor() {
  const { get, update, toast } = useStore()
  const doc = get('siteSettings') || {}
  const card = doc.card || {}
  const [flipped, setFlipped] = useState(false)
  const [files, setFiles] = useState(null)

  // Default: the card page on the domain the editor is open on (or the live site when working locally)
  const origin = /localhost|127\.0\.0\.1/.test(window.location.hostname) ? PRODUCTION : window.location.origin
  const cardLink = `${origin}/card`
  const link = (card.qrLink || '').trim()
  const linkOk = !link || isWebLink(link)
  const qrUrl = link && linkOk ? link : cardLink

  useEffect(() => {
    setFiles(null)
    const t = setTimeout(() => qrFiles(qrUrl).then(setFiles).catch(() => {}), 350)
    return () => clearTimeout(t)
  }, [qrUrl])

  const setCard = (field) => (value) =>
    update('siteSettings', (d) => {
      const c = d.card || {}
      d.card = { ...c, [field]: typeof value === 'function' ? value(c[field]) : value }
    })

  // PhotoSlots works with lists; the card has a single photo
  const setPhoto = (fn) =>
    setCard('photo')((current) => {
      const list = typeof fn === 'function' ? fn(current ? [current] : []) : fn
      const img = list?.[list.length - 1]
      if (!img) return undefined
      const { _key, ...rest } = img
      return rest
    })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(qrUrl)
      toast('Link copied')
    } catch {
      toast('Couldn’t copy. Select the link and copy it by hand.')
    }
  }

  const preview = {
    name: card.name || fb.name,
    role: card.role || fb.role,
    location: doc.location || '',
    phone: doc.phone || '',
    email: doc.email || '',
    website: window.location.origin,
    photoUrl: card.photo?.asset ? imageUrl(card.photo).width(400).height(400).fit('crop').url() : null,
  }

  return (
    <>
      <PageHead
        title="Business card"
        sub="Your digital card. People scan the QR code or open the link, then tap “Save contact” to add you to their phone."
        ids={['siteSettings']}
        viewUrl="/card"
      />

      <div className="a-columns a-columns--card">
        <section className="a-card">
          <h2>On the card</h2>
          <TextInput label="Name" value={card.name} onChange={setCard('name')} placeholder={fb.name} />
          <TextInput label="Title" value={card.role} onChange={setCard('role')} placeholder={fb.role} hint="Use · between roles to keep it on one line." />
          <TextInput label="Short intro" multiline rows={2} max={140} value={card.intro} onChange={setCard('intro')} placeholder={fb.intro} hint="Shown under the buttons, and saved in the contact’s notes." />

          <div className="a-cardphoto">
            <PhotoSlots images={card.photo?.asset ? [card.photo] : []} max={1} onChange={setPhoto} labels={['Photo or logo']} />
            <p className="a-hint">A square photo works best. Without one, the card shows your initials.</p>
          </div>

          <Switch checked={card.showWork !== false} onChange={setCard('showWork')} label="Show selected work" sub="Four project photos under the card, linking to your portfolio." />

          <div className="a-note">
            <Icon name="mail" size={18} />
            <p>
              Phone, email, location and social links come from your{' '}
              <Link to="/admin/contact" className="a-inlinelink">
                Contact details
              </Link>
              , so you only update them in one place.
            </p>
          </div>
        </section>

        <div className="a-cardside">
          <section className="a-card a-cardpreview">
            <div className="a-cardpreview__head">
              <h2>Preview</h2>
              <button className="a-btn a-btn--small a-btn--ghost" onClick={() => setFlipped((f) => !f)}>
                <Icon name="undo" size={16} /> Flip
              </button>
            </div>
            <div className="a-cardpreview__stage">
              <BusinessCard data={preview} qrUrl={qrUrl} flipped={flipped} onFlip={() => setFlipped((f) => !f)} />
            </div>
            <p className="a-hint a-center">Move your mouse over the card. On the website it tilts in 3D and flips when tapped.</p>
          </section>

          <section className="a-card">
            <h2>QR code for print</h2>
            <div className="a-qr">
              <div className="a-qr__img">{files ? <img src={files.png} alt="QR code that opens your business card" /> : <span className="a-spinner" />}</div>
              <div className="a-qr__side">
                <p className="a-sub">Put it on printed cards, flyers, your van or a sign at an install. It always opens your latest card.</p>
                <div className="a-field">
                  <div className="a-field__top">
                    <label htmlFor="qr-link">QR code opens</label>
                  </div>
                  <div className="a-qr__link">
                    <input
                      id="qr-link"
                      className="a-input"
                      type="url"
                      inputMode="url"
                      spellCheck="false"
                      value={card.qrLink ?? ''}
                      placeholder={cardLink}
                      onChange={(e) => setCard('qrLink')(e.target.value)}
                    />
                    <button className="a-iconbtn a-iconbtn--sm" onClick={copy} aria-label="Copy link" title="Copy link">
                      <Icon name="copy" size={16} />
                    </button>
                  </div>
                  {!linkOk ? <p className="a-error">That doesn’t look like a web link. Start it with https:// (the QR code uses your card link until it’s fixed).</p> : null}
                  <div className="a-qr__linkbtns">
                    <button className="a-btn a-btn--small" onClick={() => setCard('qrLink')(cardLink)} disabled={link === cardLink}>
                      <Icon name="card" size={16} /> Use card link
                    </button>
                    <a className="a-link" href={qrUrl} target="_blank" rel="noreferrer">
                      <Icon name="external" size={16} /> Test link
                    </a>
                  </div>
                </div>
                <div className="a-qr__btns">
                  <a className={`a-btn a-btn--small ${files ? '' : 'is-disabled'}`} href={files?.png} download="csdsgn-card-qr.png">
                    <Icon name="download" size={16} /> PNG
                  </a>
                  <a className={`a-btn a-btn--small ${files ? '' : 'is-disabled'}`} href={files?.svg} download="csdsgn-card-qr.svg">
                    <Icon name="download" size={16} /> SVG (for print)
                  </a>
                </div>
              </div>
            </div>
            <p className="a-hint">
              “Use card link” fills in <code>{cardLink}</code>. The same code is on the back of your card. After changing the link, press Publish and download the code again.
            </p>
          </section>
        </div>
      </div>
    </>
  )
}
