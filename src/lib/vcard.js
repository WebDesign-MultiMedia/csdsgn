// Builds a vCard 3.0 (.vcf) contact file. Shared by the /api/vcard endpoint.
// 3.0 is the version iPhone, Android, Outlook and Google Contacts all import reliably.

const esc = (v = '') =>
  String(v)
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')

// Lines longer than 75 bytes must be folded (CRLF + one space)
function fold(line) {
  const bytes = Buffer.from(line, 'utf8')
  if (bytes.length <= 75) return line
  const out = []
  let start = 0
  let limit = 75
  while (start < bytes.length) {
    let end = Math.min(start + limit, bytes.length)
    // never split a multi-byte character
    while (end < bytes.length && (bytes[end] & 0xc0) === 0x80) end--
    out.push(bytes.subarray(start, end).toString('utf8'))
    start = end
    limit = 74 // continuation lines start with a space
  }
  return out.join('\r\n ')
}

/** 646.460.7718 -> +16464607718 (assumes US for 10-digit numbers) */
export function toE164(phone = '') {
  const d = String(phone).replace(/\D/g, '')
  if (!d) return ''
  if (d.length === 10) return `+1${d}`
  if (d.length === 11 && d.startsWith('1')) return `+${d}`
  return `+${d}`
}

export function buildVCard({ name, org, title, phone, email, location, url, note, socials = [], photo }) {
  const parts = String(name || '').trim().split(/\s+/)
  const last = parts.length > 1 ? parts.pop() : ''
  const first = parts.join(' ')
  const [city = '', region = ''] = String(location || '').split(',').map((s) => s.trim())

  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${esc(last)};${esc(first)};;;`, `FN:${esc(name)}`]
  if (org) lines.push(`ORG:${esc(org)}`)
  if (title) lines.push(`TITLE:${esc(title)}`)
  if (phone) lines.push(`TEL;TYPE=CELL,VOICE:${toE164(phone)}`)
  if (email) lines.push(`EMAIL;TYPE=INTERNET,PREF:${email}`)
  if (city || region) lines.push(`ADR;TYPE=WORK:;;;${esc(city)};${esc(region)};;`)
  if (url) lines.push(`URL:${url}`)
  socials
    .filter((s) => s?.href)
    .forEach((s, i) => {
      // item.X-ABLabel gives each link a readable name in iPhone Contacts
      lines.push(`item${i + 1}.URL:${s.href}`, `item${i + 1}.X-ABLabel:${esc(s.label || 'Link')}`)
    })
  if (note) lines.push(`NOTE:${esc(note)}`)
  if (photo) lines.push(`PHOTO;ENCODING=b;TYPE=JPEG:${photo}`)
  lines.push('END:VCARD')
  return lines.map(fold).join('\r\n') + '\r\n'
}
