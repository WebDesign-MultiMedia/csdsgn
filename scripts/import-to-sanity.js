/**
 * One-time import of the existing site content into Sanity.
 *
 *   npx sanity exec scripts/import-to-sanity.js --with-user-token
 *
 * Safe to re-run: images are de-duplicated by Sanity, and documents are
 * replaced by fixed IDs. NOTE: re-running overwrites edits made in the admin.
 */
import { createReadStream, existsSync } from 'node:fs'
import { basename, join } from 'node:path'
import { getCliClient } from 'sanity/cli'
import { fallbackContent as c } from '../src/data/fallback.js'

const client = getCliClient({ apiVersion: '2025-01-01' })
const ROOT = process.cwd()
const cache = new Map()
let uploaded = 0

async function asset(img) {
  if (!img?.src) return null
  if (!cache.has(img.src)) {
    const file = join(ROOT, 'public', img.src)
    if (!existsSync(file)) throw new Error(`Missing file ${file}`)
    cache.set(
      img.src,
      client.assets.upload('image', createReadStream(file), { filename: basename(file) }).then((a) => {
        uploaded++
        if (uploaded % 10 === 0) console.log(`  …${uploaded} images uploaded`)
        return a._id
      })
    )
  }
  return cache.get(img.src)
}

const imageField = async (img) => {
  const id = await asset(img)
  return id ? { _type: 'image', asset: { _type: 'reference', _ref: id } } : undefined
}

// Run promises with limited concurrency
async function mapLimit(items, limit, fn) {
  const out = new Array(items.length)
  let i = 0
  const workers = Array.from({ length: limit }, async () => {
    while (i < items.length) {
      const n = i++
      out[n] = await fn(items[n], n)
    }
  })
  await Promise.all(workers)
  return out
}

const key = (prefix, i) => `${prefix}${String(i).padStart(3, '0')}`

async function main() {
  console.log(`Importing into project ${client.config().projectId}/${client.config().dataset}`)

  const projectDocs = []
  for (const [i, p] of c.projects.entries()) {
    console.log(`Project: ${p.title} (${p.images.length} images)`)
    const images = await mapLimit(p.images, 5, async (img, n) => ({
      _key: key('img', n),
      _type: 'galleryImage',
      image: await imageField(img),
      ...(img.title ? { title: img.title } : {}),
      ...(img.caption ? { caption: img.caption } : {}),
    }))
    projectDocs.push({
      _id: `project-${p.slug}`,
      _type: 'project',
      title: p.title,
      slug: { _type: 'slug', current: p.slug },
      category: p.category,
      blurb: p.blurb,
      order: i + 1,
      hidden: false,
      cover: await imageField(p.cover),
      images,
    })
  }

  console.log('Site settings & About page')
  const settings = {
    _id: 'siteSettings',
    _type: 'siteSettings',
    theme: c.theme,
    heroTitle: c.hero.title,
    heroLead: c.hero.lead,
    yearsLabel: c.hero.years,
    heroImages: (await Promise.all(c.hero.images.map(imageField))).map((im, i) => ({ ...im, _key: key('hero', i) })),
    clients: c.clients,
    services: c.services.map((s, i) => ({ _key: key('svc', i), _type: 'service', ...s })),
    quote: c.quote,
    email: c.site.email,
    phone: c.site.phone,
    location: c.site.location,
    socials: c.site.socials.map((s, i) => ({ _key: key('soc', i), _type: 'social', label: s.label, href: s.href })),
  }
  const about = {
    _id: 'aboutPage',
    _type: 'aboutPage',
    heading: c.about.heading,
    intro: c.about.intro,
    paragraphs: c.about.paragraphs,
    images: (await Promise.all(c.about.images.map(imageField))).map((im, i) => ({ ...im, _key: key('about', i) })),
    experience: c.about.experience.map((e, i) => ({ _key: key('job', i), _type: 'job', ...e })),
    tools: c.about.tools,
  }

  const tx = client.transaction()
  for (const d of [...projectDocs, settings, about]) tx.createOrReplace(d)
  await tx.commit()
  console.log(`Done. ${projectDocs.length} projects, ${cache.size} unique images, settings + about page.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
