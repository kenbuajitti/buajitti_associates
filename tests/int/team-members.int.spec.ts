import { describe, expect, it } from 'vitest'
import { safeLinkedInUrl } from '../../src/utilities/teamMembers'

describe('Team member LinkedIn URL validation', () => {
  it('accepts HTTPS LinkedIn profile URLs', () => {
    expect(safeLinkedInUrl('https://www.linkedin.com/in/example')).toBe('https://www.linkedin.com/in/example')
    expect(safeLinkedInUrl('https://linkedin.com/in/example')).not.toBeNull()
  })
  it('rejects malformed, insecure, deceptive and credential-bearing URLs', () => {
    for (const value of [null, '', 'not-a-url', 'http://linkedin.com/in/example', 'javascript:alert(1)', 'https://linkedin.com.evil.example/', 'https://evil.example@linkedin.com/', 'https://evil.example/?url=linkedin.com']) {
      expect(safeLinkedInUrl(value)).toBeNull()
    }
  })
})
