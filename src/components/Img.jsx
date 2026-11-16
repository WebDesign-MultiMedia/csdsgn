import { cropImg } from '../sanity/image.js'

/**
 * <img> that understands both Sanity images (srcSet, focal point) and local ones.
 * `aspect` (width / height): for images shown cropped, download them pre-cropped.
 */
export default function Img({ img: original, sizes = '100vw', alt = '', cover = false, aspect, style, ...rest }) {
  const img = aspect ? cropImg(original, aspect) : original
  if (!img?.src) return null
  return (
    <img
      src={img.src}
      srcSet={img.srcSet}
      sizes={img.srcSet ? sizes : undefined}
      width={img.w}
      height={img.h}
      alt={alt}
      decoding="async"
      style={{ ...(cover && img.pos ? { objectPosition: img.pos } : null), ...style }}
      {...rest}
    />
  )
}
