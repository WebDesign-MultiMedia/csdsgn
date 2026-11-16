/**
 * /sitemap.xml (rewritten here in vercel.json): the public pages plus one entry
 * per published project, read live from Sanity so new projects appear on their own.
 */
import { site } from '../src/data/site.js'

const PROJECT_ID = 'h28pekp8'
const DATASET = 'production'
const QUERY = '*[_type == "project" && hidden != true && defined(slug.current)] | order(order asc){ "slug": slug.current, _updatedAt }'
const PAGES = ['/', '/work', '/about', '/contact', '/card']

const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export async function GET(request) {
  const origin = new URL(request.url).origin
  let projects = []
  try {
    const url = `https://${PROJECT_ID}.apicdn.sanity.io/v2025-01-01/data/query/${DATASET}?query=${encodeURIComponent(QUERY)}`
    projects = (await (await fetch(url)).json()).result || []
  } catch {
    /* Sanity unreachable: still list the main pages */
  }
  const rows = [
    ...PAGES.map((p) => `  <url><loc>${xml(origin + p)}</loc></url>`),
    ...projects.map((p) => `  <url><loc>${xml(`${origin}/work/${p.slug}`)}</loc>${p._updatedAt ? `<lastmod>${xml(p._updatedAt.slice(0, 10))}</lastmod>` : ''}</url>`),
  ]
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<!-- ${xml(site.name)} -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, s-maxage=3600' } })
}
