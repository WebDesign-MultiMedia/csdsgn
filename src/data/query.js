// The one query the public site runs. Shared by the app (src/data/content.jsx)
// and vite.config.js, which adds a <link rel="preload"> for it to index.html so
// the browser starts fetching content while the JavaScript is still downloading.
import { apiVersion, dataset, projectId } from '../sanity/env.js'

// Only what the pages use: image size for layout (no blur previews; they're not shown)
const asset = `asset->{_id, url, metadata{dimensions}}`
export const QUERY = `{
  "settings": *[_id == "siteSettings"][0]{..., heroImages[]{..., ${asset}}, card{..., photo{..., ${asset}}}},
  "about": *[_id == "aboutPage"][0]{..., images[]{..., ${asset}}},
  "projects": *[_type == "project" && hidden != true && defined(slug.current)] | order(order asc, title asc){
    title, "slug": slug.current, category, blurb,
    cover{..., ${asset}},
    images[]{_key, title, caption, image{..., ${asset}}}
  }
}`

// Not the CDN: a Publish in the editor shows up immediately
export const SANITY_API = `https://${projectId}.api.sanity.io`
export const QUERY_URL = `${SANITY_API}/v${apiVersion}/data/query/${dataset}?query=${encodeURIComponent(QUERY)}&perspective=published`
