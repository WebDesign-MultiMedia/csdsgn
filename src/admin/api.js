// Small wrapper around /api/admin (see api/admin.js)

export class AuthError extends Error {}

async function call(action, { method = 'GET', body, headers, query = '' } = {}) {
  const res = await fetch(`/api/admin?action=${action}${query}`, {
    method,
    credentials: 'same-origin',
    headers: body instanceof Blob ? headers : { 'content-type': 'application/json', ...headers },
    body: body instanceof Blob ? body : body ? JSON.stringify(body) : undefined,
  })
  let data = {}
  try {
    data = await res.json()
  } catch {
    /* empty */
  }
  if (res.status === 401 && action !== 'login') throw new AuthError(data.error || 'Please log in again.')
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data
}

export const api = {
  session: () => call('session'),
  login: (password) => call('login', { method: 'POST', body: { password } }),
  logout: () => call('logout', { method: 'POST' }),
  content: () => call('content'),
  save: (doc) => call('save', { method: 'POST', body: { doc } }),
  publish: (ids) => call('publish', { method: 'POST', body: { ids } }),
  discard: (id) => call('discard', { method: 'POST', body: { id } }),
  remove: (id) => call('delete', { method: 'POST', body: { id } }),
  upload: (blob, filename) =>
    call('upload', { method: 'POST', body: blob, headers: { 'content-type': blob.type }, query: `&filename=${encodeURIComponent(filename)}` }),
}

/**
 * Shrink big phone photos before upload (max 2400px on the long edge),
 * so uploads are fast and stay under the server's size limit.
 */
export async function prepareImage(file) {
  const MAX = 2400
  const LIMIT = 4 * 1024 * 1024
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    if (file.size < LIMIT && /image\/(jpeg|png|webp|gif)/.test(file.type)) return file
    throw new Error(`“${file.name}” isn’t a photo format we can read. Try a JPG or PNG.`)
  }
  const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height))
  const isPng = file.type === 'image/png'
  // Small files that don't need resizing go up untouched (keeps PNG transparency, GIF animation)
  if (scale === 1 && file.size < LIMIT && /image\/(jpeg|png|webp|gif)/.test(file.type)) return file
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const toBlob = (type, q) => new Promise((r) => canvas.toBlob(r, type, q))
  let blob = isPng ? await toBlob('image/png') : null
  if (!blob || blob.size > LIMIT) blob = await toBlob('image/jpeg', 0.86)
  if (blob.size > LIMIT) blob = await toBlob('image/jpeg', 0.72)
  return blob
}
