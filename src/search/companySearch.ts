export type SearchDocument = {
  title: string
  slug: string
  meta?: { title?: string | null; description?: string | null } | null
  hero?: unknown
  layout?: unknown
  content?: unknown
}

// Read actual Lexical text, not serialized IDs, formatting or URLs.
export function extractText(value: unknown): string {
  if (Array.isArray(value)) return value.map(extractText).join(' ')
  if (!value || typeof value !== 'object') return ''
  const node = value as Record<string, unknown>
  if (node.type === 'text' && typeof node.text === 'string') return node.text
  return Object.values(node).map(extractText).filter(Boolean).join(' ')
}

const extraPageText: Record<string, string> = {
  about: 'Scalability. Return on investment. Innovation. Experience.',
}

export function searchDocuments(docs: SearchDocument[], query: string, kind: 'page' | 'post') {
  const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const phrase = normalize(query)
  const terms = phrase.split(' ').filter(Boolean)
  if (!terms.length) return []
  return docs.flatMap(doc => {
    if (!doc.slug) return []
    const body = [extractText(doc.hero), extractText(doc.layout), extractText(doc.content), kind === 'page' ? extraPageText[doc.slug] : ''].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
    const title = normalize(doc.title + ' ' + doc.slug)
    const meta = normalize([doc.meta?.title, doc.meta?.description].filter(Boolean).join(' '))
    const text = normalize(body)
    const all = [title, meta, text].join(' ')
    if (!terms.every(term => all.includes(term))) return []
    const score = terms.reduce((sum, term) => sum + (title.includes(term) ? 8 : 0) + (meta.includes(term) ? 3 : 0) + (text.includes(term) ? 1 : 0), 0) + (text.includes(phrase) ? 2 : 0)
    const at = body.toLowerCase().indexOf(query.toLowerCase())
    const termAt = terms.map(term => body.toLowerCase().indexOf(term)).filter(i => i >= 0)
    const matchAt = at >= 0 ? at : termAt.length ? Math.min(...termAt) : 0
    const start = Math.max(0, matchAt - 55)
    const snippet = body ? (start ? '…' : '') + body.slice(start, start + 230).trim() + (body.length > start + 230 ? '…' : '') : doc.meta?.description || ''
    return [{ title: doc.title, href: kind === 'post' ? '/posts/' + encodeURIComponent(doc.slug) : doc.slug === 'home' ? '/' : '/' + encodeURIComponent(doc.slug), kind, snippet, score }]
  })
}
