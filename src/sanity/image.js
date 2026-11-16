// Image URL helpers. Kept apart from the Sanity client so public pages don't
// have to download the whole client just to build image links.
import { createImageUrlBuilder } from '@sanity/image-url'
import { dataset, projectId } from './env.js'

const builder = createImageUrlBuilder({ projectId, dataset })

export const imageUrl = (source) => builder.image(source).auto('format').fit('max')

const WIDTHS = [320, 480, 640, 800, 1200, 1600]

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
    // Use the editor's chosen focal point when an image is cropped by CSS
    pos: image.hotspot ? `${Math.round(image.hotspot.x * 100)}% ${Math.round(image.hotspot.y * 100)}%` : undefined,
  }
}
