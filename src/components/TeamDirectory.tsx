import config from '@payload-config'
import { getPayload } from 'payload'
import RichText from '@/components/RichText'
import { safeLinkedInUrl } from '@/utilities/teamMembers'

export async function TeamDirectory() {
  const payload = await getPayload({ config })
  const { docs: members } = await payload.find({
    collection: 'team-members',
    where: { active: { equals: true } },
    sort: ['displayOrder', 'name', 'id'],
    depth: 2,
    limit: 0,
    pagination: false,
    overrideAccess: false,
  })

  return (
    <section className="container corporate-team" aria-label="Management team">
      {members.length === 0 ? <p className="corporate-team-empty">No team profiles are currently available.</p> : (
        <div className="corporate-team-grid">
          {members.map((member) => {
            const photo = typeof member.photograph === 'object' ? member.photograph : null
            const linkedin = safeLinkedInUrl(member.linkedinUrl)
            return (
              <article key={member.id} className="corporate-team-card">
                {photo?.url && photo.mimeType?.startsWith('image/') && (
                  <div className="corporate-team-photo">
                    {/* Payload may return a Blob CDN URL or a relative media route. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.url} alt={photo.alt || member.name} width={photo.width || undefined}
                      height={photo.height || undefined} className="corporate-team-image" loading="lazy" />
                  </div>
                )}
                <div className="corporate-service-copy">
                  <h2>{member.name}</h2>
                  <p className="corporate-team-position">{member.position}</p>
                </div>
                {!!member.biography?.root.children.length && (
                  <RichText data={member.biography} enableGutter={false} className="corporate-service-copy" />
                )}
                {member.specializations && <p className="corporate-team-specializations"><strong>Specializations:</strong> {member.specializations}</p>}
                {linkedin && <a className="corporate-team-link" href={linkedin} target="_blank" rel="noopener noreferrer">LinkedIn profile</a>}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
