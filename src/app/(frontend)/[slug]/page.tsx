import type { Metadata } from 'next'

import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload, type RequiredDataFromCollectionSlug } from 'payload'
import { draftMode } from 'next/headers'
import React, { cache } from 'react'
import { homeStatic } from '@/endpoints/seed/home-static'

import { RenderBlocks } from '@/blocks/RenderBlocks'
import Link from 'next/link'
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
      <RenderBlocks blocks={remainingBlocks} />
    </article>
  )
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
