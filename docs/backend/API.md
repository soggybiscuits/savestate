# Proposed API contract

All routes are proposals. No endpoints are deployed. Use JSON with a versioned `/v1` prefix and UTC timestamps. IDs are UUIDs. List responses contain `items` and `nextCursor`. Cursors encode a stable sort key plus ID and are validated server-side.

| Method and route | Access | Purpose |
| --- | --- | --- |
| GET /v1/games | Public | Search catalog by query and platform, with bounded page size |
| GET /v1/games/{id} | Public | Game metadata and releases |
| GET /v1/saves | Public | Filter by game, platform, region, version and category |
| GET /v1/saves/{id} | Public | Approved save details and installation instructions |
| GET /v1/rankings/weekly | Public | Approved saves ordered by UTC week download count, then ID |
| GET /v1/activity | Public | Published activity with cursor pagination |
| GET /v1/bookmarks | Signed in | Current user's bookmarks |
| PUT /v1/bookmarks/{saveId} | Signed in | Idempotently bookmark an approved save |
| DELETE /v1/bookmarks/{saveId} | Signed in | Remove the current user's bookmark |
| POST /v1/requests | Signed in | Submit a request with title, description and optional release ID |
| POST /v1/uploads | Signed in | Validate metadata and reserve a private upload session |
| POST /v1/uploads/{id}/complete | Owner | Verify the stored object and queue scanning |
| GET /v1/uploads/{id} | Owner | Read processing status |
| POST /v1/saves/{id}/download | Public | Issue a short-lived URL for an approved file |
| POST /v1/moderation/{saveId}/decision | Moderator | Record a decision after checking scan state |

## Conventions

- Use a verified bearer token for authenticated routes. Never accept a client-supplied owner ID as authority. Moderation requires a server-side role check.
- Return 400 for invalid input, 401 for missing or invalid authentication, 403 for disallowed actions, 404 for inaccessible resources, 409 for state conflicts and 429 for rate limits. Return a stable error code and request ID.
- Bound page size to 50 initially. Use deterministic ordering and include filter values in cursor validation.
- Upload creation accepts release ID, title, category, instructions, filename, declared size and declared format. Enforce the [upload security policy](UPLOAD-SECURITY.md). Return an opaque session ID, expiring upload capability and required headers. Never expose permanent storage credentials.
- Completion is idempotent. Verify object size and compute the hash on trusted infrastructure. Return processing state without private scanner details.
- Download issuance checks current approval and clean file state. Return URL, expiry, and receipt ID. A URL cannot guarantee a completed download.
- Use idempotency keys for retried creation operations. Limit body sizes, rate-limit expensive operations, and avoid logging tokens or signed URLs.

## Verification before release

Test anonymous reads, cross-user denial, revoked saves, expired upload sessions, mismatched sizes, duplicate hashes, concurrent completion and publication, scanner failures and expired URLs. Confirm unauthorized requests reveal no private object keys or moderation notes.
