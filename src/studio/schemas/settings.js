import { defineArrayMember, defineField, defineType } from 'sanity'
import { CogIcon, UserIcon } from '../icons.jsx'
import ThemeInput from '../ThemeInput.jsx'
import { CUSTOM, themes } from '../../sanity/themes.js'

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  icon: CogIcon,
  groups: [
    { name: 'look', title: 'Theme', default: true },
    { name: 'home', title: 'Homepage' },
    { name: 'contact', title: 'Contact & social' },
    { name: 'card', title: 'Business card' },
  ],
  fields: [
    defineField({
      name: 'theme',
      title: 'Accent colour',
      type: 'string',
      group: 'look',
      description: 'Changes buttons, highlights and the CS in the logo across the whole site.',
      options: { list: [...Object.entries(themes).map(([value, t]) => ({ value, title: t.label })), { value: CUSTOM, title: 'Custom colour' }] },
      initialValue: 'orange',
      components: { input: ThemeInput },
    }),
    defineField({
      name: 'customAccent',
      title: 'Custom colour',
      type: 'string',
      group: 'look',
      description: 'Hex code, e.g. #e4572e. Used when the accent colour is set to “Custom colour”.',
      hidden: ({ document }) => document?.theme !== CUSTOM,
      validation: (r) => r.regex(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i, { name: 'hex colour' }),
    }),
    defineField({ name: 'heroTitle', title: 'Headline', type: 'text', rows: 3, group: 'home', description: 'Each line break starts a new line. The “&” is shown in the accent colour.' }),
    defineField({ name: 'heroLead', title: 'Intro sentence', type: 'text', rows: 3, group: 'home' }),
    defineField({ name: 'yearsLabel', title: 'Years of experience', type: 'string', group: 'home', description: 'Shown in the orange badge and stats, e.g. 11+' }),
    defineField({
      name: 'heroImages',
      title: 'Homepage collage (3 photos)',
      type: 'array',
      group: 'home',
      of: [defineArrayMember({ type: 'image', options: { hotspot: true } })],
      validation: (r) => r.max(3),
      options: { layout: 'grid' },
    }),
    defineField({ name: 'clients', title: 'Client names (scrolling row)', type: 'array', group: 'home', of: [defineArrayMember({ type: 'string' })] }),
    defineField({
      name: 'services',
      title: 'What I Do',
      type: 'array',
      group: 'home',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'service',
          fields: [
            defineField({ name: 'title', type: 'string', title: 'Title' }),
            defineField({ name: 'text', type: 'text', rows: 2, title: 'Text' }),
          ],
        }),
      ],
    }),
    defineField({ name: 'quote', title: 'Homepage quote', type: 'text', rows: 2, group: 'home' }),
    defineField({ name: 'email', title: 'Email', type: 'string', group: 'contact' }),
    defineField({ name: 'phone', title: 'Phone', type: 'string', group: 'contact' }),
    defineField({ name: 'location', title: 'Location', type: 'string', group: 'contact' }),
    defineField({
      name: 'socials',
      title: 'Social links',
      type: 'array',
      group: 'contact',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'social',
          fields: [
            defineField({ name: 'label', type: 'string', title: 'Name' }),
            defineField({ name: 'href', type: 'url', title: 'Link' }),
          ],
          preview: { select: { title: 'label', subtitle: 'href' } },
        }),
      ],
    }),
    defineField({
      name: 'card',
      title: 'Digital business card (/card)',
      type: 'object',
      group: 'card',
      description: 'Phone, email, location and social links come from “Contact & social”.',
      fields: [
        defineField({ name: 'name', title: 'Name on the card', type: 'string' }),
        defineField({ name: 'role', title: 'Title', type: 'string', description: 'e.g. Display Artist · Carpenter · Set Builder' }),
        defineField({ name: 'intro', title: 'Short intro', type: 'text', rows: 2, validation: (r) => r.max(140) }),
        defineField({ name: 'photo', title: 'Photo', type: 'image', options: { hotspot: true } }),
        defineField({ name: 'showWork', title: 'Show featured work under the card', type: 'boolean', initialValue: true }),
        defineField({ name: 'qrLink', title: 'QR code link', type: 'url', description: 'Where the QR code points. Leave empty for the card page (/card).' }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: 'Site settings' }) },
})

export const aboutPage = defineType({
  name: 'aboutPage',
  title: 'About page',
  type: 'document',
  icon: UserIcon,
  fields: [
    defineField({ name: 'heading', title: 'Heading', type: 'string', initialValue: 'Hi! I’m Chris.' }),
    defineField({ name: 'intro', title: 'Intro (larger text)', type: 'text', rows: 3 }),
    defineField({ name: 'paragraphs', title: 'Bio paragraphs', type: 'array', of: [defineArrayMember({ type: 'text', rows: 4 })] }),
    defineField({
      name: 'images',
      title: 'Photos (2)',
      type: 'array',
      of: [defineArrayMember({ type: 'image', options: { hotspot: true } })],
      validation: (r) => r.max(2),
      options: { layout: 'grid' },
    }),
    defineField({
      name: 'experience',
      title: 'Experience',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'job',
          fields: [
            defineField({ name: 'company', type: 'string', title: 'Company' }),
            defineField({ name: 'role', type: 'string', title: 'Role' }),
          ],
          preview: { select: { title: 'company', subtitle: 'role' } },
        }),
      ],
    }),
    defineField({ name: 'tools', title: 'Tools & skills', type: 'array', of: [defineArrayMember({ type: 'string' })], options: { layout: 'tags' } }),
  ],
  preview: { prepare: () => ({ title: 'About page' }) },
})
