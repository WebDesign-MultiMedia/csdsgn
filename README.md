# CSDSGN — Chris Salucci

A React redesign of [chrissalucci.squarespace.com](https://chrissalucci.squarespace.com/): portfolio for a Brooklyn-based Display Artist, Carpenter & Set Builder.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build → dist/
npm run preview  # preview the build
```

## Structure

```
public/images/            All 168 portfolio images + original logo, organized by section
  displays/ graphics/ sketchbook/ vinyl-bike/ wheelhouse/ sound-throne/
src/
  data/projects.json      Sections, blurbs, image list (size, title, caption)
  data/site.js            Contact info, socials, clients, experience, services, cover picks
  components/             Header (mobile menu), Footer, Gallery (masonry), Lightbox, ProjectCard, Reveal
  pages/                  Home, Work, Project (/work/:slug), About, Contact, NotFound
  styles.css              Design tokens + all styles
```

## Editing content

- **Add images**: drop the file into `public/images/<section>/` and add an entry to that section in `src/data/projects.json`.
- **Change a cover**: edit `coverIndex` in `src/data/site.js`.
- **Contact / socials / bio lists**: `src/data/site.js`.
- **Brand colours**: `--accent` (CSDSGN orange) and friends at the top of `src/styles.css`.

Old Squarespace URLs (`/graphicsbranding`, `/soundthrone`, `/contact-skye`, …) redirect to their new pages.
`vercel.json` / `public/_redirects` handle SPA routing on Vercel / Netlify.

## Admin / CMS (Sanity)

The version with the admin portal is deployed separately so the original demo stays untouched:

| Link | What |
|---|---|
| https://csdsgn.vercel.app | Original redesign demo (static content, no admin) |
| https://csdsgn-cms.vercel.app | Same site, content loaded live from Sanity |
| https://csdsgn-cms.vercel.app/admin | **Simple editor** for Chris: password login, projects, photos, theme, homepage, about, contact |
| https://csdsgn-cms.vercel.app/studio | Full Sanity Studio (advanced). Log in with a Sanity account |

- Sanity project: `h28pekp8`, dataset `production` (public read; drafts stay private).
- Schemas: `src/studio/schemas/`. Admin config: `src/studio/sanity.config.js`.
- The site loads content via `src/data/content.jsx` and updates live when something is published.
  If Sanity is unreachable it falls back to the built-in copy in `src/data/fallback.js`.
- Theme colours: `src/sanity/themes.js` (orange / teal / red / blue / lime / violet), plus a custom colour (`customAccent`) with automatic button text and a readability check.

### Simple editor (/admin)

- Code: `src/admin/` (UI) and `api/admin.js` (Vercel serverless function).
- The function holds the Sanity write key, so the browser never sees it. Environment variables on the `csdsgn-cms` Vercel project:
  - `SANITY_WRITE_TOKEN`: Sanity token with the Editor role ("CSDSGN simple editor")
  - `ADMIN_PASSWORD`: the login password. Changing it logs everyone out.
- Edits auto-save as **drafts**. Nothing changes on the website until **Publish**. "Undo changes" throws the draft away.
- Deleted photos go to "Recently deleted" on the project page and can be restored.
- Locally, `npm run dev` serves the API too, reading `.env.local` (git-ignored).

### Digital business card (/card)

- `/card`: 3D business card (tilts with the mouse, flips to a QR code). `/card?qr` opens on the QR side.
- **Save contact** downloads a `.vcf` from `api/vcard.js`, built from the *published* settings (photo included). Format: `src/lib/vcard.js`.
- Edited in the simple editor under **Card** (name, title, intro, photo, show work). Phone/email/socials come from **Contact**.
- The editor's Card page also downloads the QR code as PNG/SVG for print. It encodes the current domain, so re-download it after moving to a custom domain.
- Card component: `src/components/BusinessCard.jsx` + `card.css`.

### Deploying

```bash
npm run build
vercel deploy --prod --project csdsgn-cms   # admin version  -> csdsgn-cms.vercel.app
```

⚠️ Plain `vercel deploy --prod` goes to the *original* demo project (`csdsgn`). Don't run it unless you mean to replace the original demo with the CMS version.
If you add a new domain, allow it in Sanity: `npx sanity cors add https://your-domain --credentials`.

### Scripts

- `npx sanity exec scripts/import-to-sanity.js --with-user-token`: one-time import of the original content. Re-running **overwrites** edits made in the admin.
- `npx sanity exec scripts/set-theme.js --with-user-token -- teal`: switch theme from the terminal.

To invite Chris as an editor: `npx sanity users invite <his-email> --role editor` (or via sanity.io/manage).
