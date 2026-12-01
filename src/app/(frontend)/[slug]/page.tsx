import type { Metadata } from 'next'

import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload, type RequiredDataFromCollectionSlug } from 'payload'
import { draftMode } from 'next/headers'
import React, { cache } from 'react'
import { homeStatic } from '@/endpoints/seed/home-static'

import { RenderBlocks } from '@/blocks/RenderBlocks'
import Link from 'next/link'
import CompanyContact from '@/components/CompanyContact'
import { Building2, Workflow, Cloud, ChartNoAxesCombined, Plug, BrainCircuit } from 'lucide-react'
import RichText from '@/components/RichText'
import { Media } from '@/components/Media'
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

  const aboutColumn = decodedSlug === 'about' && layout?.[0]?.blockType === 'content'
    && layout[0].columns?.length === 1 && !layout[0].columns[0].enableLink
    ? layout[0].columns[0].richText : null
  const contactPage = decodedSlug === 'contact' && layout?.[0]?.blockType === 'content' && layout[1]?.blockType === 'formBlock'
  const teamCards = decodedSlug === 'team' ? getTeamCards(layout) : null
  const portfolioCards = decodedSlug === 'portfolio' ? getPortfolioCards(layout) : null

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
                ['va.webp', 'Department of Veterans Affairs'], ['portfolio-lam-research.webp', 'Lam Research'],
               ].map(([file, label]) => file === 'lam' ? (
                <span key={file} className="corporate-client-wordmark">{label}</span>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={file} src={`/company-clients/${file.endsWith('.webp') ? file : `${file}.png`}`} alt={label} loading="lazy" />
              ))}
            </div>
          </section>
        </>
      ) : <RenderHero {...hero} />}
      {contactPage ? (
        <>
          <section className="container corporate-contact" aria-label="Contact information and inquiry form">
            <div className="corporate-contact-info"><RenderBlocks blocks={layout.slice(0, 1)} /></div>
            <CompanyContact />
          </section>
          <RenderBlocks blocks={layout.slice(2)} />
        </>
      ) : expertiseSections && expertiseColumn ? (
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
      ) : aboutColumn ? (
        <>
          <section className="container corporate-about" aria-label="Our approach">
            <div className="corporate-about-intro">
              <RichText data={aboutColumn} enableGutter={false} className="corporate-service-copy" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/company-clients/about-analytics.webp" alt="Illustration of business analytics and collaboration" width={900} height={554} loading="eager" fetchPriority="high" />
            </div>
            <h2 className="corporate-about-heading">Our business principles</h2>
            <div className="corporate-about-grid">
              {aboutPrinciples.map(({ title, description, Icon }) => (
                <div key={title} className="corporate-service-card">
                  <span className="corporate-service-icon"><Icon size={28} aria-hidden="true" /></span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              ))}
            </div>
            <div className="corporate-expertise-contact">
              <Link href="/contact" className="corporate-cta">Discuss Your Project</Link>
            </div>
          </section>
          <RenderBlocks blocks={layout.slice(1)} />
        </>
      ) : teamCards ? (
        <section className="container corporate-team" aria-label="Management team">
          <div className="corporate-team-grid">
            {teamCards.map(({ copy, media }, index) => {
              const staticPhoto = media.alt ? teamPhotos[media.alt] : undefined
              return (
              <div key={index} className="corporate-team-card">
                <div className={`corporate-team-photo${index === 0 ? ' corporate-team-photo-tight' : ''}`}>
                  {staticPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={staticPhoto.src} alt={media.alt ?? ""} width={staticPhoto.width} height={staticPhoto.height} className="corporate-team-image" loading="eager" fetchPriority="high" />
                  ) : <Media resource={media} imgClassName="corporate-team-image" size="(max-width: 640px) 240px, 280px" />}
                </div>
                <RichText data={copy} enableGutter={false} className="corporate-service-copy" />
              </div>
              )
            })}
          </div>
        </section>
      ) : portfolioCards ? (
        <section className="container corporate-portfolio" aria-label="Selected client engagements">
          <div className="corporate-portfolio-grid">
            {portfolioCards.cards.map(({ copy, client, media }, index) => (
              <div key={index} className="corporate-portfolio-card">
                <div className="corporate-portfolio-logo">
                  {client.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={client.logo} alt={client.name} loading="eager" decoding="async" />
                  ) : media ? (
                    <Media resource={media} size="240px" />
                  ) : <span className="corporate-client-wordmark">{client.name}</span>}
                </div>
                {client.industry && <p className="corporate-portfolio-industry">{client.industry}</p>}
                <h2 className="corporate-portfolio-name">{client.name}</h2>
                <RichText data={copy} enableGutter={false} className="corporate-service-copy" />
              </div>
            ))}
          </div>
          <RenderBlocks blocks={portfolioCards.extras} />
          <div className="corporate-expertise-contact">
            <Link href="/contact" className="corporate-cta">Discuss Your Project</Link>
          </div>
        </section>
      ) : <RenderBlocks blocks={remainingBlocks} />}
    </article>
  )
}

const aboutPrinciples = [
  { title: 'Scalability', description: 'Design solutions that can adapt as your organization and its requirements grow.', Icon: Building2 },
  { title: 'Return on investment', description: 'Focus technology decisions on business value, operational efficiency and reduced manual effort.', Icon: ChartNoAxesCombined },
  { title: 'Innovation', description: 'Combine established Microsoft technologies with emerging artificial intelligence capabilities.', Icon: BrainCircuit },
  { title: 'Experience', description: 'Draw on enterprise consulting experience across financial services, industrial distribution and government.', Icon: Workflow },
]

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

type PortfolioClient = { name: string; industry: string; logo?: string }
const portfolioClients: PortfolioClient[] = [
  { name: 'Lam Research', industry: 'Semiconductor Technology', logo: '/company-clients/portfolio-lam-research.webp' },
  { name: 'Navy Federal Credit Union', industry: 'Financial Services', logo: '/company-clients/portfolio-navy-federal.webp' },
  { name: 'Wesco International', industry: 'Industrial Distribution', logo: '/company-clients/portfolio-wesco.webp' },
  { name: 'Department of Veterans Affairs', industry: 'Federal Government', logo: '/company-clients/portfolio-veterans-affairs.webp' },
]

function portfolioText(node: unknown): string {
  if (!node || typeof node !== 'object') return ''
  const n = node as { text?: unknown; children?: unknown[] }
  return typeof n.text === 'string' ? n.text : Array.isArray(n.children) ? n.children.map(portfolioText).join('') : ''
}

function normalizePortfolioLabel(label: string) {
  return label.normalize('NFKC').toLowerCase().replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
}

function matchPortfolioClient(label: string, allowPrefix = false) {
  const name = normalizePortfolioLabel(label)
  const patterns = [
    /^lam research(?: nasdaq lrcx)?/,
    /^(?:navy federal(?: credit union)?(?: nfcu)?|nfcu)/,
    /^wesco(?: international)?(?: nyse wcc)?/,
    /^(?:(?:us |u s )?(?:department of )?veterans affairs(?: va)?|va)/,
  ]
  return portfolioClients.find((_, index) => {
    const match = name.match(patterns[index])
    return !!match && (match[0] === name || (allowPrefix && name[match[0].length] === ' '))
  })
}

type PortfolioLayout = RequiredDataFromCollectionSlug<'pages'>['layout']
type PortfolioCard = { copy: ExpertiseRichText; client: PortfolioClient; media?: import('@/payload-types').Media }
function getPortfolioCards(layout: PortfolioLayout) {
  const cards: PortfolioCard[] = []
  const extras: PortfolioLayout = []
  const mediaBlocks: import('@/payload-types').Media[] = []
  for (const original of layout) {
    const block: PortfolioLayout[number] = original.blockType === 'cta' && original.richText
      ? { blockType: 'content' as const, blockName: original.blockName, columns: [{ richText: original.richText }] }
      : original
    if (block.blockType === 'mediaBlock') {
      if (block.media && typeof block.media === 'object' && block.media.mimeType?.startsWith('image/')) mediaBlocks.push(block.media)
      continue
    }
    if (block.blockType !== 'content' || !block.columns?.length) {
      extras.push(block)
      continue
    }
    const unusedColumns: NonNullable<typeof block.columns> = []
    for (const col of block.columns) {
      const copy = col.richText
      if (!copy) continue
      const nodes = copy.root.children
      // Look across the entire column, not only its first heading or paragraph.
      const fullText = normalizePortfolioLabel(nodes.map(portfolioText).join(' '))
      const signatures = [/\blam research\b/, /\b(?:navy federal|nfcu)\b/, /\bwesco\b/, /\b(?:veterans affairs)\b/]
      const candidates = portfolioClients.filter((_, i) => signatures[i].test(fullText))
      const explicit = matchPortfolioClient(block.blockName ?? '')
      const soleClient = explicit ?? (candidates.length === 1 ? candidates[0] : undefined)
      if (soleClient) {
        const body = nodes.filter((node) => {
          const label = portfolioText(node).trim()
          return label.length > 0 && matchPortfolioClient(label) !== soleClient
        })
        const existing = cards.find((card) => card.client.name === soleClient.name)
        if (existing) existing.copy.root.children.push(...body)
        else cards.push({ client: soleClient, copy: { ...copy, root: { ...copy.root, children: body } } })
        continue
      }
      let current: PortfolioCard | undefined
      let matched = false
      const unassigned: typeof copy.root.children = []
      for (const node of nodes) {
        const label = portfolioText(node).trim()
        if (!label) continue
        const heading = node.type === 'heading'
        const exact = matchPortfolioClient(label)
        const known = exact ?? ((!current || heading) ? matchPortfolioClient(label, true) : undefined)
        if (known || (!current && heading)) {
          const client = known ?? { name: label, industry: '' }
          current = cards.find((card) => card.client.name === client.name)
          if (!current) {
            current = { client, copy: { ...copy, root: { ...copy.root, children: [] } } }
            cards.push(current)
          }
          matched = true
          if (known && !exact) current.copy.root.children.push(node)
          if (unassigned.length) current.copy.root.children.push(...unassigned.splice(0))
        } else if (current) {
          current.copy.root.children.push(node)
        } else {
          unassigned.push(node)
        }
      }
      if (!matched) unusedColumns.push(col)
    }
    if (unusedColumns.length) extras.push({ ...block, columns: unusedColumns })
  }
  if (!cards.length) return null
  // Use the known static logos. For future clients, only accept explicitly named media.
  // Never display orphaned media blocks (e.g. an accidentally selected team portrait).
  for (const card of cards) {
    if (card.client.logo) continue
    const name = normalizePortfolioLabel(card.client.name)
    if (!name) continue
    card.media = mediaBlocks.find((media) => {
      const alt = normalizePortfolioLabel(media.alt ?? '')
      const filename = normalizePortfolioLabel((media.filename ?? '').replace(/\.[^.]+$/, ''))
      return alt === name || alt === `${name} logo` || filename === name || filename === `${name} logo`
    })
  }
  const rank = (card: PortfolioCard) => {
    const index = portfolioClients.findIndex((client) => client.name === card.client.name)
    return index < 0 ? portfolioClients.length : index
  }
  cards.sort((a, b) => rank(a) - rank(b))
  return { cards, extras }
}

const teamPhotos: Record<string, { src: string; width: number; height: number }> = {
  'Ken Buajitti': { src: '/company-clients/ken-portrait.webp', width: 578, height: 765 },
  'Sanjeev Bastodkar': { src: '/company-clients/sanjeev-portrait.webp', width: 516, height: 640 },
}

function getTeamCards(layout: RequiredDataFromCollectionSlug<'pages'>['layout']) {
  if (!layout.length || layout.length % 2 !== 0) return null
  const cards: { copy: ExpertiseRichText; media: import('@/payload-types').Media }[] = []
  for (let i = 0; i < layout.length; i += 2) {
    const block = layout[i]
    const photo = layout[i + 1]
    if (block?.blockType !== 'content' || block.columns?.length !== 1 || block.columns[0].enableLink) return null
    const copy = block.columns[0].richText
    if (!copy || photo?.blockType !== 'mediaBlock' || !photo.media || typeof photo.media !== 'object') return null
    if (!photo.media.mimeType?.startsWith('image/')) return null
    cards.push({ copy, media: photo.media })
  }
  return cards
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
