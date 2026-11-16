import { createClient } from '@sanity/client'
import { apiVersion, dataset, projectId } from './env.js'

// Public, read-only client. Only *published* content is ever visible here;
// drafts saved in the admin stay private until the editor hits Publish.
// The public site only loads this for live updates, after the page is shown.
export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false, // always fresh, so a Publish shows up immediately
  perspective: 'published',
})

export { imageUrl, toImg } from './image.js'
