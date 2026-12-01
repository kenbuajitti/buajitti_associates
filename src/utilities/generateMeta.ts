import type { Metadata } from 'next'
import type { Media, Page, Post, Config } from '../payload-types'
import { mergeOpenGraph } from './mergeOpenGraph'
import { getServerSideURL } from './getURL'

const siteName = 'Buajitti & Associates'
const defaultDescription = 'Enterprise technology consulting in Microsoft Dynamics 365, Power Platform, Azure, business intelligence and artificial intelligence.'

const getImageURL = (image?: Media | Config['db']['defaultIDType'] | null) => {
  const serverUrl = getServerSideURL()
  const path = image && typeof image === 'object' ? image.sizes?.og?.url || image.url : null
  return new URL(path || '/company-clients/company-og.png', serverUrl).href
}

export const generateMeta = async (args: {
  doc: Partial<Page> | Partial<Post> | null
  collection?: 'pages' | 'posts'
}): Promise<Metadata> => {
  const { doc, collection = 'pages' } = args
  const title = doc?.meta?.title?.trim() || (doc?.title ? `${doc.title} | ${siteName}` : siteName)
  const description = doc?.meta?.description?.trim() || defaultDescription
  const ogImage = getImageURL(doc?.meta?.image)
  const slug = doc?.slug
  const path = collection === 'posts' && slug ? `/posts/${slug}` : slug && slug !== 'home' ? `/${slug}` : '/'
  const url = new URL(path, getServerSideURL()).href

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: mergeOpenGraph({ title, description, url, images: [{ url: ogImage }] }),
    twitter: { card: 'summary_large_image', title, description, images: [ogImage] },
    ...(doc ? {} : { robots: { index: false, follow: false } }),
  }
}
