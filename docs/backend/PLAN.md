# Phase 2 backend plan

Status · Proposal for owner review, 2026-12-16. Phase 1 remains a static prototype. No hosted resources, credentials, migrations or runtime endpoints are deployed by this proposal.

## Recommendation

Evaluate Supabase Postgres, Auth, private Storage and Edge Functions as the first candidate. Keep the GitHub Pages frontend static. Browser requests use a publishable key and the user's access token where needed. Privileged operations run in trusted functions with server-only credentials. A separate worker may be needed for malware scanning and archive inspection.

Alternatives remain viable if the owner prefers a different hosting or moderation model. Confirm region, data retention, authentication methods, budget and operational ownership before provisioning.

## Data model

The [draft SQL](drafts/20261216230326_savestate_phase2_draft.sql) is for review. It is intentionally outside the Supabase migrations directory.

- Games hold the shared catalog and Steam app ID where available. Releases identify platform, region, title ID, version and DLC. Non-Steam games can have a null Steam ID.
- Saves reference releases and owners. Status moves through draft, quarantine, review and approval or rejection. Removal revokes future access.
- Private file records hold object keys, size, SHA-256 and scan status. Upload sessions reserve short-lived paths. Moderation events remain private.
- Bookmarks belong to users. Requests can be fulfilled by approved saves. Activity records describe public events.
- Weekly counts are maintained by the trusted service. Download receipts support idempotent counting.

The draft deliberately permits client writes only to a user's own bookmarks. Other writes require authenticated, authorized server endpoints. Catalog and profile fields are public by design. Keep email and moderation notes private.

## Access and security

The [upload security policy](UPLOAD-SECURITY.md) defines the owner-requested allowlist, isolation requirements and release gates. Native console formats remain disabled until a specific format can be verified safely.

- Enable RLS and explicitly grant only required operations. Keep private tables outside exposed schemas. Do not ship service-role or secret keys to GitHub Pages.
- Use verified user identity for ownership. Never authorize using editable user metadata. Treat JWT claims as potentially stale. Require a fresh authorization check for moderation actions.
- Upload endpoints validate identity, quotas, declared size and file policy before issuing a short-lived upload URL for a unique private quarantine path. Enforce bucket size limits independently.
- After upload, verify actual size and hash, inspect archive entries without executing content, reject unsafe paths, encrypted or unsupported archives and executable content. Use a dedicated scanner with resource limits. Fail closed on scan errors.
- Only publish after a clean scan and explicit moderation approval. Verify ownership, release compatibility and file state in a transaction. The draft schema alone does not enforce this workflow.
- Download authorization checks current approval before issuing a short-lived signed URL. Existing URLs remain valid until expiry. Rate-limit issuance and track costs. Revocation blocks new URLs.
- Provide reporting and takedown procedures, audit moderation decisions, and define retention for rejected files and receipts. Review copyright and privacy obligations before accepting uploads.

## Counting and consistency

Define a download as an authorized URL issuance, not a completed transfer. Use a server-issued receipt ID and atomically insert the receipt and increment the UTC Monday weekly bucket once. Set a bounded deduplication window and rate limits. If completed-download metrics are required, revisit the delivery architecture. Do not infer completion from signed URL issuance.

## Cost estimate

[Supabase pricing](https://supabase.com/pricing) listed Free at $0 and Pro from $25/month on 2026-12-16. Free listed 1 GB file storage, 5 GB egress and 500 MB database storage. Pro listed 100 GB file storage, 250 GB egress and 8 GB database disk per project included. Check current quotas, compute and overage pricing before purchase.

Illustrative workload · 1,000 files at 20 MB is about 20 GB. 10,000 downloads at 20 MB is about 200 GB transferred before retries, metadata or other traffic. This exceeds the listed Free storage and egress allowances. A single Pro project could fit those two allowances under the stated assumptions. Scanner hosting, backups of object files, additional environments, uncached traffic and overages can add cost. No spend is authorized by this estimate.

## Frontend transition

Keep the existing view model and replace fixtures behind a data adapter. Map catalog and release IDs to save cards, preserve loading, empty and error states, and retain demo mode for local tests. Fetch paginated results with stable cursors. Keep browser storage limited to preferences and temporary UI state after sign-in. Connect bookmarks to authenticated APIs.

## Release gates

1. Owner approves provider, budget, region, auth method, retention and moderation policy.
2. Create an isolated local Supabase stack and promote the reviewed draft to a real migration using the CLI. Add seed data, SQL tests, storage policies and server endpoints.
3. Run local Supabase database and security advisors, RLS tests under each role, storage tests and integration tests. PGlite checks in this branch cover only simulated PostgreSQL access.
4. Validate scanning, upload limits, race conditions, signed URL expiry, rate limiting, cleanup, recovery and audit trails in staging.
5. Obtain explicit approval before provisioning or deploying hosted resources. Configure GitHub Pages with public configuration only.

## References

- [Supabase security and grants](https://supabase.com/docs/guides/api/securing-your-api)
- [Row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
- [Auth](https://supabase.com/docs/guides/auth)
- [Resumable uploads](https://supabase.com/docs/guides/storage/uploads/resumable-uploads)
- [Changelog](https://supabase.com/changelog)
