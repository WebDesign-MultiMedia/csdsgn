/** <img> that understands both Sanity images (srcSet, focal point) and local ones. */
export default function Img({ img, sizes = '100vw', alt = '', cover = false, style, ...rest }) {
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
