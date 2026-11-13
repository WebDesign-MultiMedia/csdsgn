import { createClient } from '@sanity/client'
import { createImageUrlBuilder } from '@sanity/image-url'
import { apiVersion, dataset, projectId } from './env.js'

// Public, read-only client. Only *published* content is ever visible here;
// drafts saved in the admin stay private until the editor hits Publish.
export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false, // always fresh, so a Publish shows up immediately
  perspective: 'published',
})

const builder = createImageUrlBuilder({ projectId, dataset })

export const imageUrl = (source) => builder.image(source).auto('format').fit('max')

const WIDTHS = [480, 800, 1200, 1600]

/** Turn a Sanity image into { src, srcSet, w, h } for <img>. */
export function toImg(image, maxWidth = 1600) {
  if (!image?.asset) return null
  const dims = image.asset.metadata?.dimensions || { width: 1, height: 1 }
  const widths = WIDTHS.filter((w) => w <= Math.max(maxWidth, 480))
  return {
    src: imageUrl(image).width(Math.min(maxWidth, 1600)).quality(82).url(),
    srcSet: widths.map((w) => `${imageUrl(image).width(w).quality(80).url()} ${w}w`).join(', '),
    w: dims.width,
    h: dims.height,
    lqip: image.asset.metadata?.lqip,
    // Use the editor's chosen focal point when an image is cropped by CSS
    pos: image.hotspot ? `${Math.round(image.hotspot.x * 100)}% ${Math.round(image.hotspot.y * 100)}%` : undefined,
  }
}
