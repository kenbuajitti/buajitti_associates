import type { Metadata } from 'next'

import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload, type RequiredDataFromCollectionSlug } from 'payload'
import { draftMode } from 'next/headers'
import React, { cache } from 'react'
import { homeStatic } from '@/endpoints/seed/home-static'

import { RenderBlocks } from '@/blocks/RenderBlocks'
import Link from 'next/link'
import { Building2, Workflow, Cloud, ChartNoAxesCombined, Plug, BrainCircuit } from 'lucide-react'
import RichText from '@/components/RichText'
import { RenderHero } from '@/heros/RenderHero'
import { generateMeta } from '@/utilities/generateMeta'
import PageClient from './page.client'
import { LivePreviewListener } from '@/components/LivePreviewListener'

export async function generateStaticParams() {
  const payload = await getPayload({ config: configPromise })
  const pages = await payload.find({
    collection: 'pages',
    draft: false,
    limit: 1000,
    overrideAccess: false,
    pagination: false,
    select: {
      slug: true,
    },
  })

  const params = pages.docs
    ?.filter((doc) => {
      return doc.slug !== 'home'
    })
    .map(({ slug }) => {
      return { slug }
    })

  return params
}

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export default async function Page({ params: paramsPromise }: Args) {
  const { isEnabled: draft } = await draftMode()
  const { slug = 'home' } = await paramsPromise
  // Decode to support slugs with special characters
  const decodedSlug = decodeURIComponent(slug)
  const url = '/' + decodedSlug
  let page: RequiredDataFromCollectionSlug<'pages'> | null

  page = await queryPageBySlug({
    slug: decodedSlug,
  })

  // Remove this code once your website is seeded
  if (!page && slug === 'home') {
    page = homeStatic
  }

  if (!page) {
    return <PayloadRedirects url={url} />
  }

  const { hero, layout } = page
  // Keep the imported hero layout, but serve the original illustration as a static asset.
  const firstBlock = layout?.[0]
  const heroMedia = firstBlock?.blockType === 'mediaBlock' ? firstBlock.media : null
  const corporateHome = decodedSlug === 'home' && hero.type === 'lowImpact' &&
    !!hero.richText && !!heroMedia && typeof heroMedia === 'object'
  const remainingBlocks = corporateHome ? layout.slice(1) : layout

  const expertiseColumn = decodedSlug === 'expertise' && layout?.[0]?.blockType === 'content'
    && layout[0].columns?.length === 1 && !layout[0].columns[0].enableLink
    ? layout[0].columns[0].richText : null
  const expertiseSections = expertiseColumn ? splitExpertise(expertiseColumn) : null

  return (
    <article className={corporateHome ? "pb-24" : "pt-16 pb-24"}>
      <PageClient />
      {/* Allows redirects for valid pages too */}
      <PayloadRedirects disableNotFound url={url} />

      {draft && <LivePreviewListener />}

      {corporateHome ? (
        <>
          <section className="corporate-hero">
            <div className="container corporate-hero-grid">
              <div>
                {hero.richText && <RichText data={hero.richText} enableGutter={false} className="corporate-hero-copy" />}
                <Link href="/expertise" className="corporate-cta">Explore Our Services</Link>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/company-clients/hero.webp"
                alt="Enterprise technology solutions illustration"
                width={780}
                height={646}
                loading="eager"
                fetchPriority="high"
                className="corporate-hero-image"
              />
            </div>
          </section>
          <section className="corporate-clients" aria-label="Selected client engagements">
            <div className="container corporate-client-grid">
              {[
                ['wesco', 'WESCO'], ['nvisionkc', 'nVisionKC'],
                ['in', 'State of Indiana'], ['nfcu', 'Navy Federal Credit Union'],
              ].map(([file, label]) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={file} src={`/company-clients/${file}.png`} alt={label} loading="lazy" />
              ))}
            </div>
          </section>
        </>
      ) : <RenderHero {...hero} />}
      {expertiseSections && expertiseColumn ? (
        <>
          <section className="container corporate-expertise" aria-label="Our expertise">
            <div className="corporate-expertise-grid">
              {expertiseSections.slice(0, 6).map((section, index) => {
                const Icon = expertiseIcons[index]
                return (
                  <div key={index} className="corporate-service-card">
                    <span className="corporate-service-icon"><Icon size={28} aria-hidden="true" /></span>
                    <RichText data={{ ...expertiseColumn, root: { ...expertiseColumn.root, children: section } }} enableGutter={false} className="corporate-service-copy" />
                  </div>
                )
              })}
            </div>
            {expertiseSections.slice(6).map((section, index) => (
              <div key={index} className="corporate-initiative">
                <RichText data={{ ...expertiseColumn, root: { ...expertiseColumn.root, children: section } }} enableGutter={false} className="corporate-service-copy" />
              </div>
            ))}
            <div className="corporate-expertise-contact">
              <Link href="/contact" className="corporate-cta">Discuss Your Project</Link>
            </div>
          </section>
          <RenderBlocks blocks={layout.slice(1)} />
        </>
      ) : <RenderBlocks blocks={remainingBlocks} />}
    </article>
  )
}

const expertiseIcons = [Building2, Workflow, Cloud, ChartNoAxesCombined, Plug, BrainCircuit]
const expertiseHeadings = ['Enterprise applications', 'Business automation', 'Cloud solutions', 'Business intelligence', 'Enterprise integration', 'Emerging AI capabilities']
type ExpertiseRichText = NonNullable<NonNullable<import('@/payload-types').ContentBlock['columns']>[number]['richText']>
function splitExpertise(data: ExpertiseRichText) {
  const sections: (typeof data.root.children)[] = []
  const headings: string[] = []
  for (const node of data.root.children) {
    if (node.type === 'heading' && 'tag' in node && node.tag === 'h2') {
      const label = 'children' in node && Array.isArray(node.children)
        ? node.children.map((child) => 'text' in child ? child.text : '').join('') : ''
      headings.push(label)
      sections.push([node])
    } else {
      if (!sections.length) return null
      sections[sections.length - 1].push(node)
    }
  }
  // Fall back to the normal CMS renderer if the content structure changes.
  if (sections.length < 6 || !expertiseHeadings.every((heading, i) => headings[i] === heading)) return null
  return sections
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = 'home' } = await paramsPromise
  // Decode to support slugs with special characters
  const decodedSlug = decodeURIComponent(slug)
  const page = await queryPageBySlug({
    slug: decodedSlug,
  })

  return generateMeta({ doc: page })
}

const queryPageBySlug = cache(async ({ slug }: { slug: string }) => {
  const { isEnabled: draft } = await draftMode()

  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'pages',
    draft,
    limit: 1,
    pagination: false,
    overrideAccess: draft,
    where: {
      slug: {
        equals: slug,
      },
    },
  })

  return result.docs?.[0] || null
})
