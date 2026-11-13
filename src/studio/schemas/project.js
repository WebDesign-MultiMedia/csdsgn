import { defineArrayMember, defineField, defineType } from 'sanity'
import { ImagesIcon } from '../icons.jsx'

export const galleryImage = defineType({
  name: 'galleryImage',
  title: 'Photo',
  type: 'object',
  fields: [
    defineField({
      name: 'image',
      title: 'Image',
      type: 'image',
      options: { hotspot: true },
      validation: (r) => r.required(),
    }),
    defineField({ name: 'title', title: 'Title', type: 'string', description: 'Optional. Shown on hover and in the full-screen viewer.' }),
    defineField({ name: 'caption', title: 'Caption', type: 'text', rows: 3, description: 'Optional. Longer captions also appear as a note at the top of the project page.' }),
  ],
  preview: {
    select: { media: 'image', title: 'title', caption: 'caption' },
    prepare: ({ media, title, caption }) => ({ media, title: title || caption || 'Untitled photo' }),
  },
})

export const project = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  icon: ImagesIcon,
  groups: [
    { name: 'details', title: 'Details', default: true },
    { name: 'photos', title: 'Photos' },
  ],
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', group: 'details', validation: (r) => r.required() }),
    defineField({
      name: 'slug',
      title: 'Web address',
      type: 'slug',
      group: 'details',
      description: 'The end of the page link, e.g. /work/sound-throne',
      options: { source: 'title', maxLength: 60 },
      validation: (r) => r.required(),
    }),
    defineField({ name: 'category', title: 'Category', type: 'string', group: 'details', description: 'Short label, e.g. Retail, Furniture, Illustration' }),
    defineField({ name: 'blurb', title: 'Description', type: 'text', rows: 4, group: 'details', validation: (r) => r.max(400).warning('Keep it short. One or two sentences reads best.') }),
    defineField({ name: 'order', title: 'Position on the site', type: 'number', group: 'details', description: '1 shows first. Lower numbers come first.', initialValue: 99 }),
    defineField({ name: 'hidden', title: 'Hide this project', type: 'boolean', group: 'details', description: 'Hidden projects stay saved here but don’t appear on the website.', initialValue: false }),
    defineField({
      name: 'cover',
      title: 'Cover image',
      type: 'image',
      group: ['details', 'photos'],
      options: { hotspot: true },
      description: 'The picture shown on the project card. Click “Edit” on the image to set the focus point.',
    }),
    defineField({
      name: 'images',
      title: 'Photos',
      type: 'array',
      group: 'photos',
      description: 'Drag photos in to upload. Drag rows to reorder. Use the ⋯ menu on a photo to remove it.',
      of: [defineArrayMember({ type: 'galleryImage' })],
      options: { layout: 'grid' },
    }),
    // "Recently deleted" photos from the simple editor, so they can be restored
    defineField({ name: 'trash', title: 'Recently deleted', type: 'array', of: [defineArrayMember({ type: 'galleryImage' })], hidden: true }),
  ],
  orderings: [{ title: 'Position on the site', name: 'orderAsc', by: [{ field: 'order', direction: 'asc' }] }],
  preview: {
    select: { title: 'title', category: 'category', media: 'cover', hidden: 'hidden', images: 'images' },
    prepare: ({ title, category, media, hidden, images }) => ({
      title: hidden ? `${title} (hidden)` : title,
      subtitle: [category, `${images?.length || 0} photos`].filter(Boolean).join(' · '),
      media,
    }),
  },
})
