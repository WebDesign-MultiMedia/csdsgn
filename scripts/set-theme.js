// Usage: npx sanity exec scripts/set-theme.js --with-user-token -- teal
import { getCliClient } from 'sanity/cli'
const theme = process.argv[process.argv.length - 1]
const client = getCliClient({ apiVersion: '2025-01-01' })
const doc = await client.patch('siteSettings').set({ theme }).commit()
console.log('theme is now', doc.theme)
