// Built-in copy of the content. Used if Sanity can't be reached, and as the
// source for the one-time import into Sanity (scripts/import-to-sanity.js).
import projects from './projects.json'
import { clients, experience, services, site, tools } from './site.js'

const coverIndex = { displays: 1, graphics: 7, sketchbook: 4, 'vinyl-bike': 0, wheelhouse: 14, 'sound-throne': 29 }
const displays = projects.find((p) => p.slug === 'displays').images

export const fallbackContent = {
  theme: 'orange',
  site: {
    name: site.name,
    tagline: site.tagline,
    email: site.email,
    phone: site.phone,
    location: site.location,
    socials: site.socials.map(({ label, href }) => ({ label, href })),
  },
  hero: {
    title: 'Display Artist,\nCarpenter &\nSet Builder.',
    lead: 'Custom window and retail displays, props and sets for showrooms and special events — taken from the first sketch to the finished installation.',
    years: '11+',
    images: [displays[1], displays[10], displays[23]],
  },
  card: {
    name: site.name,
    role: 'Display Artist · Carpenter · Set Builder',
    intro: 'Windows, showrooms, props and sets, from the first sketch to the finished install.',
    photo: null,
    showWork: true,
    qrLink: '',
  },
  clients,
  services,
  quote: 'I’m organized, reliable and I enjoy solving problems through creative design solutions.',
  about: {
    heading: 'Hi! I’m Chris.',
    intro: 'I am a Brooklyn based Display Artist / Carpenter and Set Builder with a background in Graphic Design and a Bachelor’s Degree in Packaging Design.',
    paragraphs: [
      'I’m passionate about my design work and am very comfortable working on a project from original concept or sketch to the finished product or installation. I have experience building and designing custom window and retail displays and props for showrooms and special events, as well as experience ordering materials, installing displays and allocating expenses.',
      'I have over 11 years of hands-on display build / design and install experience and am very comfortable working with circular, chop and table saws, sanders, hand tools and pneumatic tools — as well as cleanly painting displays and sets. I’m also proficient in Adobe Illustrator, Photoshop and InDesign.',
      'I am comfortable working under tight deadlines, independently or with a team. I am organized, reliable and I enjoy solving problems through creative design solutions.',
    ],
    images: [displays[10], displays[2]],
    experience,
    tools,
  },
  projects: projects.map((p) => ({ ...p, cover: p.images[coverIndex[p.slug] ?? 0] })),
}
