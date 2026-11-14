/**
 * GET /api/vcard  ->  downloadable contact file (.vcf) for the business card.
 *
 * Reads the *published* site settings from Sanity (public, no token needed),
 * so whatever is published in the editor is what people save to their phone.
 * Served from the server (not built in the browser) because iPhones only show
 * the "Add to Contacts" screen for a real text/vcard response.
 */
import { createClient } from '@sanity/client'
import { createImageUrlBuilder } from '@sanity/image-url'
import { buildVCard } from '../src/lib/vcard.js'
import { site as fallback } from '../src/data/site.js'

const PROJECT_ID = 'h28pekp8'
const DATASET = 'production'

const client = createClient({ projectId: PROJECT_ID, dataset: DATASET, apiVersion: '2025-01-01', useCdn: true, perspective: 'published' })
const images = createImageUrlBuilder({ projectId: PROJECT_ID, dataset: DATASET })

const or = (v, fb) => (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) ? fb : v)

async function photoBase64(photo) {
  if (!photo?.asset) return null
  try {
    const url = images.image(photo).width(400).height(400).fit('crop').format('jpg').quality(80).url()
    const res = await fetch(url)
    if (!res.ok) return null
    return Buffer.from(await res.arrayBuffer()).toString('base64')
  } catch {
    return null
  }
}

export async function GET(request) {
  let s = {}
  try {
    s = (await client.fetch('*[_id == "siteSettings"][0]{email, phone, location, socials, card}')) || {}
  } catch (err) {
    console.warn('[vcard] Sanity unavailable, using built-in details', err?.message)
  }
  const card = s.card || {}
  const name = or(card.name, fallback.name)
  const origin = new URL(request.url).origin

  const vcf = buildVCard({
    name,
    org: fallback.brand,
    title: or(card.role, 'Display Artist · Carpenter · Set Builder'),
    phone: or(s.phone, fallback.phone),
    email: or(s.email, fallback.email),
    location: or(s.location, fallback.location),
    url: `${origin}/`,
    note: card.intro || '',
    socials: or(s.socials?.filter((x) => x?.href), fallback.socials),
    photo: await photoBase64(card.photo),
  })

  const file = name.replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || 'contact'
  return new Response(vcf, {
    headers: {
      'content-type': 'text/vcard; charset=utf-8',
      'content-disposition': `attachment; filename="${file}.vcf"`,
      'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
    },
  })
}
