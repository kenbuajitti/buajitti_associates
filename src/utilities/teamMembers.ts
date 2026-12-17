/** Treat CMS URLs as untrusted, including records imported outside validation. */
export function safeLinkedInUrl(value?: string | null): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && (url.hostname === 'linkedin.com' || url.hostname.endsWith('.linkedin.com')) && !url.username && !url.password) return url.href
  } catch { /* Invalid URL. */ }
  return null
}
