import type { Metadata } from 'next'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import Link from 'next/link'
import React from 'react'
import PageClient from './page.client'
import { searchDocuments } from '@/search/companySearch'

type Args = { searchParams: Promise<{ q?: string | string[] }> }

export default async function Page({ searchParams }: Args) {
  const { q } = await searchParams
  const query = (Array.isArray(q) ? q[0] || '' : q || '').trim().slice(0, 200)
  let results: ReturnType<typeof searchDocuments> = []
  if (query) {
    const payload = await getPayload({ config: configPromise })
    const [pages, posts] = await Promise.all([
      payload.find({ collection: 'pages', draft: false, overrideAccess: false, depth: 0, pagination: false, where: { _status: { equals: 'published' } }, select: { title: true, slug: true, hero: true, layout: true, meta: true } }),
      payload.find({ collection: 'posts', draft: false, overrideAccess: false, depth: 0, pagination: false, where: { _status: { equals: 'published' } }, select: { title: true, slug: true, content: true, meta: true } }),
    ])
    results = [...searchDocuments(pages.docs, query, 'page'), ...searchDocuments(posts.docs, query, 'post')].sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
  }
  return (
    <main className="container py-16 lg:py-24">
      <PageClient />
      <div className="mx-auto max-w-4xl">
        <h1 className="text-4xl font-bold mb-4">Search our website</h1>
        <p className="mb-6">Find our services, client engagements, team and articles.</p>
        <form action="/search" method="get" role="search" className="corporate-contact-form mb-8">
          <label htmlFor="company-search">Search keywords</label>
          <input key={query} id="company-search" name="q" type="search" defaultValue={query} placeholder="e.g. Dynamics 365, Lam Research, Azure" maxLength={200} required />
          <button type="submit" className="corporate-cta">Search</button>
        </form>
        {!query ? <p>Enter a keyword to get started.</p> : (
          <section aria-label="Search results">
            <h2 className="text-xl font-semibold mb-5">{results.length} {results.length === 1 ? 'result' : 'results'} for “{query}”</h2>
            {results.length === 0 ? <p>No results found. Try a different keyword.</p> : (
              <div className="grid gap-4">
                {results.slice(0, 50).map(result => (
                  <article key={result.href} className="corporate-portfolio-card border rounded-xl p-5">
                    <p className="text-sm uppercase opacity-70 mb-2">{result.kind === 'page' ? 'Company page' : 'Article'}</p>
                    <h3 className="corporate-portfolio-name"><Link href={result.href} className="hover:underline">{result.title}</Link></h3>
                    <p className="mb-3">{result.snippet}</p>
                    <Link href={result.href} className="underline">View {result.kind === 'page' ? 'page' : 'article'}</Link>
                  </article>
                ))}
                {results.length > 50 && <p>Showing the first 50 results. Refine your search for more specific matches.</p>}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  )
}

export function generateMetadata(): Metadata {
  return { title: 'Search | Buajitti & Associates', robots: { index: false, follow: true } }
}
