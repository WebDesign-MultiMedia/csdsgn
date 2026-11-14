/**
 * Backend for the simple editor at /admin.
 *
 * Runs as a Vercel serverless function. The Sanity write token and the admin
 * password live only in Vercel environment variables, never in the browser:
 *   SANITY_WRITE_TOKEN   Sanity API token with the Editor role
 *   ADMIN_PASSWORD       the password Chris types on the login screen
 *
 * Every request is   /api/admin?action=<name>
 */
import { createHmac, createHash, timingSafeEqual } from 'node:crypto'
import { createClient } from '@sanity/client'

const PROJECT_ID = 'h28pekp8'
const DATASET = 'production'
const COOKIE = 'cs_admin'
const SESSION_DAYS = 30

const client = () =>
  createClient({
    projectId: PROJECT_ID,
    dataset: DATASET,
    apiVersion: '2025-01-01',
    token: process.env.SANITY_WRITE_TOKEN,
    useCdn: false,
    perspective: 'raw', // see drafts and published side by side
  })

/* ---------- helpers ---------- */

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  })

const fail = (message, status = 400) => json({ error: message }, status)

const secret = () =>
  createHash('sha256')
    .update(`${process.env.ADMIN_PASSWORD}|${process.env.SANITY_WRITE_TOKEN}`)
    .digest()

const sign = (value) => createHmac('sha256', secret()).update(value).digest('base64url')

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a))
  const y = Buffer.from(String(b))
  return x.length === y.length && timingSafeEqual(x, y)
}

function readCookie(request, name) {
  const header = request.headers.get('cookie') || ''
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return decodeURIComponent(v.join('='))
  }
  return null
}

function isAuthed(request) {
  const token = readCookie(request, COOKIE)
  if (!token) return false
  const [exp, sig] = token.split('.')
  if (!exp || !sig || Number(exp) < Date.now()) return false
  return safeEqual(sig, sign(exp))
}

function sessionCookie(request, clear = false) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : ''
  if (clear) return `${COOKIE}=; Path=/api; HttpOnly; SameSite=Strict; Max-Age=0${secure}`
  const exp = String(Date.now() + SESSION_DAYS * 864e5)
  return `${COOKIE}=${exp}.${sign(exp)}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}${secure}`
}

/* ---------- what the editor is allowed to write ---------- */

const FIELDS = {
  project: ['title', 'slug', 'category', 'blurb', 'order', 'hidden', 'cover', 'images', 'trash'],
  siteSettings: ['theme', 'heroTitle', 'heroLead', 'yearsLabel', 'heroImages', 'clients', 'services', 'quote', 'email', 'phone', 'location', 'socials', 'card', 'customAccent'],
  aboutPage: ['heading', 'intro', 'paragraphs', 'images', 'experience', 'tools'],
}

function typeForId(id) {
  if (id === 'siteSettings' || id === 'aboutPage') return id
  if (/^project-[a-z0-9-]{1,80}$/.test(id)) return 'project'
  return null
}

function clean(doc) {
  const id = doc?._id
  const type = typeForId(id)
  if (!type || doc._type !== type) throw new Error('Unknown document')
  const out = { _id: id, _type: type }
  for (const f of FIELDS[type]) if (doc[f] !== undefined && doc[f] !== null) out[f] = doc[f]
  return out
}

const stripSystem = ({ _rev, _createdAt, _updatedAt, ...rest }) => rest

async function readBody(request) {
  try {
    return await request.json()
  } catch {
    return {}
  }
}

/* ---------- actions ---------- */

async function getContent() {
  const docs = await client().fetch('*[_type in ["project","siteSettings","aboutPage"]]')
  const byId = {}
  for (const d of docs) {
    const draft = d._id.startsWith('drafts.')
    const id = draft ? d._id.slice(7) : d._id
    byId[id] ??= { published: null, draft: null }
    byId[id][draft ? 'draft' : 'published'] = stripSystem({ ...d, _id: id })
  }
  return json({ docs: byId })
}

async function save(request) {
  const { doc } = await readBody(request)
  const d = clean(doc)
  await client().createOrReplace({ ...d, _id: `drafts.${d._id}` })
  return json({ ok: true })
}

async function publish(request) {
  const { ids } = await readBody(request)
  const list = (Array.isArray(ids) ? ids : []).filter(typeForId)
  const c = client()
  const drafts = await c.fetch('*[_id in $ids]', { ids: list.map((id) => `drafts.${id}`) })
  if (!drafts.length) return json({ ok: true, published: 0 })
  const tx = c.transaction()
  for (const d of drafts) {
    const id = d._id.slice(7)
    tx.createOrReplace(clean({ ...stripSystem(d), _id: id }))
    tx.delete(d._id)
  }
  await tx.commit()
  return json({ ok: true, published: drafts.length })
}

async function discard(request) {
  const { id } = await readBody(request)
  if (!typeForId(id)) return fail('Unknown document')
  await client().delete(`drafts.${id}`)
  return json({ ok: true })
}

async function removeProject(request) {
  const { id } = await readBody(request)
  if (typeForId(id) !== 'project') return fail('Only projects can be deleted')
  await client().transaction().delete(id).delete(`drafts.${id}`).commit()
  return json({ ok: true })
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

async function upload(request) {
  const type = (request.headers.get('content-type') || '').split(';')[0]
  if (!IMAGE_TYPES.includes(type)) return fail('Please upload a JPG, PNG, WebP or GIF image.')
  const buf = Buffer.from(await request.arrayBuffer())
  if (!buf.length) return fail('Empty file')
  const filename = (new URL(request.url).searchParams.get('filename') || 'photo').replace(/[^\w.\- ]+/g, '').slice(0, 100)
  const asset = await client().assets.upload('image', buf, { filename, contentType: type })
  return json({ _id: asset._id, width: asset.metadata?.dimensions?.width, height: asset.metadata?.dimensions?.height })
}

/* ---------- router ---------- */

async function handle(request) {
  if (!process.env.SANITY_WRITE_TOKEN || !process.env.ADMIN_PASSWORD) {
    return fail('The editor is not set up yet (missing environment variables).', 500)
  }
  const action = new URL(request.url).searchParams.get('action')
  const method = request.method

  if (action === 'login' && method === 'POST') {
    const { password } = await readBody(request)
    if (!password || !safeEqual(password, process.env.ADMIN_PASSWORD)) {
      await new Promise((r) => setTimeout(r, 800)) // slow down guessing
      return fail('That password didn’t work. Try again.', 401)
    }
    return json({ ok: true }, 200, { 'set-cookie': sessionCookie(request) })
  }
  if (action === 'logout') return json({ ok: true }, 200, { 'set-cookie': sessionCookie(request, true) })
  if (action === 'session') return json({ authed: isAuthed(request) })

  if (!isAuthed(request)) return fail('Please log in again.', 401)

  // Simple CSRF guard: writes must come from this site
  if (method === 'POST') {
    const origin = request.headers.get('origin')
    if (origin && origin !== new URL(request.url).origin) return fail('Bad origin', 403)
  }

  if (action === 'content' && method === 'GET') return getContent()
  if (method === 'POST') {
    if (action === 'save') return save(request)
    if (action === 'publish') return publish(request)
    if (action === 'discard') return discard(request)
    if (action === 'delete') return removeProject(request)
    if (action === 'upload') return upload(request)
  }
  return fail('Unknown action', 404)
}

async function safeHandle(request) {
  try {
    return await handle(request)
  } catch (err) {
    console.error(err)
    return fail(err?.message === 'Unknown document' ? err.message : 'Something went wrong on the server.', 500)
  }
}

export const GET = safeHandle
export const POST = safeHandle
