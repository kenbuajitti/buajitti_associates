import type { Metadata } from 'next'
import { getServerSideURL } from './getURL'

const defaultOpenGraph: Metadata['openGraph'] = {
  type: 'website',
  description: 'Enterprise technology consulting in Microsoft Dynamics 365, Power Platform, Azure, business intelligence and artificial intelligence.',
  images: [
    {
      url: `${getServerSideURL()}/company-clients/company-og.png`,
    },
  ],
  siteName: 'Buajitti & Associates',
  title: 'Buajitti & Associates',
}

export const mergeOpenGraph = (og?: Metadata['openGraph']): Metadata['openGraph'] => {
  return {
    ...defaultOpenGraph,
    ...og,
    images: og?.images ? og.images : defaultOpenGraph.images,
  }
}
