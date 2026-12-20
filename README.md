# Private Vault — backend prototype (0.5)

This is the **test-data-only** successor to the compact Private Vault frontend. It uses the existing single-spaced table, bulk selection/delete/activate/deactivate, date created, status filter, sortable headings, and the extensible record editor. It is an independent Next.js application for Vercel, not the existing public browser-only prototype.

## Architecture

- Next.js/Vercel hosts the existing interface and authenticated API.
- Payload CMS manages owner authentication and collections via its PostgreSQL adapter.
- Neon PostgreSQL is the intended production-like **test** database. Create a dedicated empty project/branch; never reuse the business website database.
- `users`: Payload-authenticated owner identity.
- `vaults`: a unique workspace per owner, revision, executor checklist and backup date.
- `vault-categories`: per-owner categories, identifiers and position.
- `vault-types`: extensible field definitions per record type.
- `vault-records`: individual records, searchable indexed metadata (title/status/type/date), and flexible JSONB data for type-specific fields.
- Composite unique owner/client-ID indexes prevent collisions. API validates the complete state and its category/type references.
- `GET /api/vault` loads the current owner workspace. `PUT /api/vault` applies one transaction, synchronizes records, and rejects stale revisions. The original single-line grid stays client-side for this small sample dataset.
- `POST /api/users/login`, `POST /api/users/logout`: Payload-managed sessions; all other REST and GraphQL requests are disabled. The optional Payload admin GUI is not included; the existing Private Vault UI is the management interface.
- The local-only setup script creates a single owner and seeds 43 fictional records, 27 record types and 12 categories. Re-running it preserves existing records.

## Identity document images (0.5)

Under **Personal & Identity**, open any Identity document record and select Edit record. Both **Front image / passport photo page** and **Back image / additional page** are optional and can be independently added, replaced, previewed or removed. The identity list includes fictional passport, driver’s license, green card (newly seeded workspaces), and birth certificate records. For passports, the main photo page belongs in the first field and the second is optional.

Choose a fictional JPEG, PNG or WebP (10 MB input maximum). In the browser the image is flattened and re-encoded as JPEG with a maximum dimension of 1,400 pixels and a maximum encoded binary size of 180 KB. Original resolution and image metadata are not retained. Both sample images are stored with the record in the authenticated JSONB data, and removed when the record is deleted. They are excluded from keyword search and Ask Vault. They are included in the owner's unencrypted sample backup and in the simulated executor preview only for executor-permitted records.

**Existing databases:** No new SQL migration is needed: the optional `identityImages.front` / `identityImages.back` properties use the existing record JSONB. Existing records and older sample backups without these properties remain valid. A green-card record can be created manually in an existing workspace; seeding never overwrites records. Do not reset a workspace just to add the image controls.

**Limits:** This is only a test-data image workflow. An entire vault save is still limited to a 2 MB JSON request, so it cannot store many image-bearing records. Before real deployment, replace these sample images with references to private, app-encrypted object storage, separate authenticated file endpoints, and independent executor authorization; never store real scans in this build.

## Local setup against Neon

1. Install Node.js 24 (at least the version in `package.json`) and pnpm 11.
2. Create a new empty Neon PostgreSQL project/branch dedicated to this test. Obtain its pooled connection string with TLS enabled.
3. From the extracted project root:

   ```sh
   pnpm install --frozen-lockfile
   cp .env.example .env.local
   ```

   Windows PowerShell: use `Copy-Item .env.example .env.local`.

4. Set `DATABASE_URL` to the dedicated Neon connection string. Generate a secret using:

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
   ```

   Put this value in `PAYLOAD_SECRET`. Set `VAULT_ORIGIN=http://localhost:3000`. Set `VAULT_OWNER_EMAIL` to your test login and `VAULT_OWNER_PASSWORD` to a long unique password (at least 16 characters) only while provisioning. Do not send these secrets in chat or commit them to Git.

5. Run the generated schema migration and initialize the owner:

   ```sh
   pnpm migrate
   pnpm seed:owner
   pnpm dev
   ```

   Visit http://localhost:3000, sign in, add a fictional record, refresh, and verify it persists. Remove the owner password from the local env file after seeding (the owner's password is stored by Payload as a password hash). Never commit the .env.local file.

## Vercel deployment

1. Create a new **private** GitHub repository called `private-vault`, import this project, and connect it to a separate Vercel project. The root directory is the extracted project root, not the public prototype.
2. Select Next.js and Node.js 24. Set install command `pnpm install --frozen-lockfile` and build command `pnpm build`.
3. Add Vercel environment variables for the dedicated Neon `DATABASE_URL`, the exact same random `PAYLOAD_SECRET`, and the exact deployed HTTPS URL without a trailing slash as `VAULT_ORIGIN`. Do not add the owner password to Vercel; run migration and owner seeding locally as above before first use. Use separate DB branches and secrets for preview deployments; do not expose a preview URL with production-like data.
4. Deploy; test sign-in, table edits, refresh, bulk changes, sign-out, and test recovery.
5. Run `pnpm migrate` intentionally against the targeted database before deploying future schema changes. `pnpm ci` (migrate then build) is available if deliberately configured, but avoid running migrations against a shared or live database from arbitrary preview builds.

## Tests

```sh
pnpm test
pnpm typecheck
pnpm build
```

For a disposable initialized test database only, set/export `VAULT_ORIGIN`, `VAULT_OWNER_EMAIL`, `VAULT_OWNER_PASSWORD` and start the app. In another shell:

```sh
node scripts/smoke-test.mjs
```

The smoke test signs in, changes two statuses, updates and deletes records, adds a type and record, checks persistence, stale-revision rejection and origin checks, then restores the original sample records and checks sign-out. Never run it against real data.

## Important security and functional limits

This is a prototype, not a secure production vault. Only use fictional information.

- Password-protected, owner-scoped access is implemented. Additional security review, MFA, independent executor accounts, audit logs, rate limiting, recovery authorization, key rotation, tested encrypted storage and secure document handling are still required.
- Database JSONB fields and JSON backup exports are not application-encrypted. Database service encryption at rest is not a substitute for vault-specific encryption or key management.
- The simulated 2-of-3 recovery controls do not reconstruct or store any actual key, verify a death, or grant legal executor access. The executor preview is a filter within the owner session.
- No real passwords, full account/routing numbers, identification numbers, sensitive documents or personal records should be imported. Keep password manager references only.
- Ask Vault remains deterministic keyword search in the authenticated browser; no external LLM sees records. Ordinary attachments are references only; identity document records additionally support small fictional image previews.
- Data sync accepts a validated complete snapshot (limited to 3,000 records and 2 MB request body), suitable for a prototype; larger installations should move to paginated, per-record endpoints.
- Existing local browser-only demo edits do not migrate automatically. You may restore a **fictional** JSON backup through the authenticated prototype. This action replaces all records and definitions.

## Verification of the original 0.4 backend

- Generated and applied the initial migration against a disposable local PostgreSQL 17.7 database.
- Seeded the sample owner and 43 fictional records successfully.
- TypeScript check, five automated schema tests and optimized Next.js production build passed.
- HTTP smoke test passed against the compiled app, including authentication, private access, edit and bulk-status persistence, deletion, new type/category/record, stale revision, origin protection, restore and logout.
- A live Neon/Vercel deployment was not performed; connected cloud credentials and project setup remain outstanding.

## 0.5 verification

All seven schema tests passed, TypeScript check passed, and the optimized Next.js production build passed. The browser image workflow passed with mocked authenticated vault GET/PUT responses, including independent upload, preview, reload, enlarge, removal, cancellation, and passport front-only behavior. Run the updated HTTP smoke test against a disposable initialized database to verify database integration; no live Neon or Vercel deployment was performed for this revision.

Optional reproducible browser check (requires Python Playwright and its Chromium installation, or set `CHROMIUM_EXECUTABLE` to a compatible executable): `python tests/browser_identity_images.py`.
