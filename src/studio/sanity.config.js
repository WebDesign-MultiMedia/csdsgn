import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { CogIcon, ImagesIcon, StudioLogo, UserIcon } from './icons.jsx'
import { apiVersion, dataset, projectId } from '../sanity/env.js'
import { galleryImage, project } from './schemas/project.js'
import { aboutPage, siteSettings } from './schemas/settings.js'

const SINGLETONS = ['siteSettings', 'aboutPage']

export default defineConfig({
  name: 'csdsgn',
  title: 'CSDSGN Admin',
  projectId,
  dataset,
  basePath: '/studio',
  icon: StudioLogo,
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Website')
          .items([
            S.listItem().title('Site settings & theme').icon(CogIcon).child(S.document().schemaType('siteSettings').documentId('siteSettings').title('Site settings')),
            S.listItem().title('About page').icon(UserIcon).child(S.document().schemaType('aboutPage').documentId('aboutPage').title('About page')),
            S.divider(),
            S.listItem()
              .title('Projects')
              .icon(ImagesIcon)
              .child(
                S.documentTypeList('project')
                  .title('Projects')
                  .apiVersion(apiVersion)
                  .defaultOrdering([{ field: 'order', direction: 'asc' }])
              ),
          ]),
    }),
  ],
  schema: {
    types: [project, galleryImage, siteSettings, aboutPage],
    // Singletons can't be created again from the "new document" menu
    templates: (templates) => templates.filter(({ schemaType }) => !SINGLETONS.includes(schemaType)),
  },
  document: {
    // Singletons: no duplicate / delete
    actions: (actions, { schemaType }) =>
      SINGLETONS.includes(schemaType) ? actions.filter(({ action }) => !['duplicate', 'delete', 'unpublish'].includes(action)) : actions,
    productionUrl: async (prev, { document }) => {
      if (document._type === 'project' && document.slug?.current) return `${window.location.origin}/work/${document.slug.current}`
      if (document._type === 'aboutPage') return `${window.location.origin}/about`
      if (document._type === 'siteSettings') return `${window.location.origin}/`
      return prev
    },
  },
})
