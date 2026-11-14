import { useEffect, useState } from 'react'

// The QR library is only downloaded on pages that show a code
const lib = () => import('qrcode').then((m) => m.default || m)

/** SVG markup for a QR code, or '' while it's being made. */
export function useQrSvg(text, { dark = '#141414', light = '#00000000' } = {}) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    if (!text) return
    let alive = true
    lib()
      .then((QR) => QR.toString(text, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark, light } }))
      .then((s) => alive && setSvg(s))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [text, dark, light])
  return svg
}

/** Print-ready files for the editor's download buttons. */
export async function qrFiles(text) {
  const QR = await lib()
  const opts = { margin: 2, errorCorrectionLevel: 'M', color: { dark: '#141414', light: '#ffffff' } }
  const [png, svg] = await Promise.all([QR.toDataURL(text, { ...opts, width: 1200 }), QR.toString(text, { ...opts, type: 'svg' })])
  return { png, svg: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` }
}
