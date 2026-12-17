import type { CollectionConfig } from 'payload'
import { FixedToolbarFeature, HeadingFeature, InlineToolbarFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { authenticated } from '../access/authenticated'
import { safeLinkedInUrl } from '@/utilities/teamMembers'

export const TeamMembers: CollectionConfig<'team-members'> = {
  slug: 'team-members',
  labels: { singular: 'Team Member', plural: 'Team Members' },
  access: {
    read: ({ req: { user } }) => user ? true : { active: { equals: true } },
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'position', 'displayOrder', 'active'],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'position', type: 'text', required: true },
    {
      name: 'biography', type: 'richText',
      editor: lexicalEditor({ features: ({ rootFeatures }) => [
        ...rootFeatures, HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
        FixedToolbarFeature(), InlineToolbarFeature(),
      ] }),
    },
    {
      name: 'photograph', type: 'upload', relationTo: 'media',
      filterOptions: { mimeType: { contains: 'image/' } },
    },
    {
      name: 'linkedinUrl', label: 'LinkedIn URL', type: 'text',
      validate: (value: unknown) => !value || (typeof value === 'string' && safeLinkedInUrl(value)) ? true : 'Enter a valid https:// LinkedIn URL.',
    },
    { name: 'specializations', type: 'text' },
    {
      name: 'displayOrder', type: 'number', required: true, defaultValue: 100, min: 0,
      validate: (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
        ? true : 'Enter a non-negative whole number.',
      admin: { description: 'Lower numbers appear first on the Team page.' },
    },
    { name: 'active', type: 'checkbox', defaultValue: true, required: true,
      admin: { description: 'Uncheck to hide this profile from the public website.' } },
  ],
}
