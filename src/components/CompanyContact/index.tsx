'use client'

import { useState, type FormEvent } from 'react'

export default function CompanyContact() {
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    const values = Object.fromEntries(new FormData(event.currentTarget))
    try {
      const response = await fetch('/api/company-inquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Unable to submit inquiry.')
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit inquiry.')
    } finally { setBusy(false) }
  }
  return <div className="corporate-contact-form">
    <h2>Send us a message</h2>
    {success ? <p role="status">Thank you for contacting us. Your inquiry has been received.</p> :
      <form onSubmit={submit}>
        <label>Name<input name="name" autoComplete="name" required maxLength={120} /></label>
        <label>Company (optional)<input name="company" autoComplete="organization" maxLength={160} /></label>
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <label>Subject<input name="subject" required maxLength={200} /></label>
        <label>Message<textarea name="message" rows={6} required maxLength={5000} /></label>
        <div hidden aria-hidden="true"><label>Leave blank<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        {error && <p role="alert">{error}</p>}
        <button className="corporate-cta" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
      </form>}
  </div>
}
