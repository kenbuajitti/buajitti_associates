import configPromise from '@payload-config'
import { getPayload } from 'payload'

export const runtime = 'nodejs'

const limits = { name: 120, company: 160, email: 254, subject: 200, message: 5000 } as const
const respond = (message: string, status: number) => Response.json({ message }, { status })

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return respond('Invalid request.', 403)
  try {
    const raw = await request.text()
    if (raw.length > 15000) return respond('Message is too large.', 413)
    const input = JSON.parse(raw)
    if (!input || typeof input !== 'object' || Array.isArray(input)) return respond('Invalid request.', 400)
    if (input.website) return respond('Invalid submission.', 400)
    const data: Record<string, string> = {}
    for (const [field, max] of Object.entries(limits)) {
      const value = input[field]
      if (typeof value !== 'string' || value.length > max || (field !== 'company' && !value.trim())) {
        return respond('Please check the required fields and message length.', 400)
      }
      data[field] = value.trim()
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || /[\r\n]/.test(data.subject)) {
      return respond('Please enter a valid email address and subject.', 400)
    }
    const payload = await getPayload({ config: configPromise })
    const forms = await payload.find({ collection: 'forms', where: { title: { equals: 'Company inquiry' } }, limit: 1, depth: 0, overrideAccess: true })
    const form = forms.docs[0]
    if (!form) return respond('Contact form is temporarily unavailable.', 503)
    const submission = await payload.create({ collection: 'form-submissions', overrideAccess: true, data: { form: form.id, submissionData: Object.entries(data).map(([field, value]) => ({ field, value })) } })
    // Save first; an email failure must not cause the visitor to submit again.
    try {
      const key = process.env.RESEND_API_KEY
      if (!key) throw new Error('Missing ResEND configuration')
      const result = await fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `company-inquiry-${submission.id}` },
        body: JSON.stringify({ from: 'Buajitti Associates Website <website@buajittiassociates.com>', to: ['kenb@buajittiassociates.com', 'ken_buajitti@hotmail.com'], reply_to: data.email, subject: `Website inquiry: ${data.subject}`, text: `Name: ${data.name}\nCompany: ${data.company}\nEmail: ${data.email}\nSubject: ${data.subject}\n\n${data.message}` }),
        signal: AbortSignal.timeout(10000),
      })
      if (!result.ok) throw new Error(`Resend HTTP ${result.status}`)
    } catch (error) {
      console.error('Inquiry saved; email notification failed', submission.id, error instanceof Error ? error.message : 'Unknown error')
    }
    return respond('Thank you for contacting us. Your inquiry has been received.', 200)
  } catch (error) {
    if (error instanceof SyntaxError) return respond('Invalid request.', 400)
    console.error('Company inquiry failed')
    return respond('Unable to save your inquiry. Please try again or contact us by email.', 500)
  }
}
