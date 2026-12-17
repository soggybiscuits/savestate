# Upload security policy

Status · Proposed release requirements. The backend is not implemented. The goal is to reduce remote code execution (RCE), abuse and data exposure through layered controls. No scanner or allowlist can guarantee zero vulnerabilities.

## Allowed formats

| Upload | Decision |
| --- | --- |
| ZIP (`.zip`) | Eligible for quarantine and validation |
| 7-Zip (`.7z`) | Eligible for quarantine and validation |
| RAR (`.rar`) | Eligible for quarantine and validation |
| Native PS4 save | Eligible only for an explicitly supported, validated native format |
| Native PS5 save | Eligible only for an explicitly supported, validated native format |
| Everything else | Reject |

A filename or MIME type is never sufficient. Reject generic `.bin`, `.dat`, extensionless files and renamed executables unless a specific native console validation profile establishes the format. There is no blanket exception for these extensions.

Sony documents individual PS4 saves copied to USB and says individual PS5 saves cannot be copied to USB. PS5 whole-console USB backup is a different operation. Do not accept full console backups as individual saves. Confirm the exact native files and supported export provenance with the owner before enabling either native profile. Until verified, reject direct native uploads.

Sources · [PlayStation transfer guidance](https://www.playstation.com/en-us/support/hardware/transfer-games-saved-data-ps4-ps5/), [PS5 USB backup guidance](https://www.playstation.com/en-us/support/hardware/back-up-ps5-data-USB/).

## Server-side acceptance

1. Authenticate and rate-limit upload creation. Validate declared format and size. Generate a random storage key on the server. Reject path separators, control characters, colons, ambiguous suffixes and invalid filenames. Keep the original name only as sanitized display metadata.
2. Issue a short-lived capability for one private quarantine object. Enforce size and quota limits at storage and on completion. Prevent overwrites and replays. Check ownership and expiry on every completion request.
3. Inspect actual bytes using a patched format parser. Require the detected format to match the allowed declared format. Reject mismatches, malformed files, ambiguous/polyglot content and unsupported versions. MIME and magic bytes are only initial checks.
4. Inspect archive entries without executing anything. Allow only validated save contents for the declared game and platform. Reject executables, scripts, libraries, links, device entries, absolute paths, traversal, alternate data streams and nested archives. Reject encrypted archives and any format the scanner cannot fully inspect.
5. Enforce decompression limits on actual bytes processed, entry count, path depth, compression ratio, CPU, memory and wall time. Initial limits require owner approval and load testing. Stop immediately when any bound is exceeded.
6. For native console data, use a separately reviewed format-specific validator. Opaque encrypted data cannot be declared malware-free. Require trusted provenance and an explicit review policy; reject when the validator cannot establish the supported format or required checks cannot run.
7. Scan with maintained malware tooling in an isolated worker. A clean scan is one signal. On errors, timeouts or inconclusive results, keep the object unavailable and reject or send to manual review.
8. Publish only after validation and authorized moderation. Copy the exact verified object to a private release location, bind its hash and size to the approved record, and prevent replacement. Recheck approval before issuing short-lived download URLs. Never serve quarantine objects.

## Worker isolation

- Treat archive parsers and scanners as potentially vulnerable. Run each job in a disposable, unprivileged sandbox with no network access, no host mounts, a read-only base filesystem and strict resource limits.
- Give the worker access only to the single input and a constrained output channel. Keep storage credentials and signing keys outside the parser process.
- Avoid extraction where possible. If necessary, use a bounded scratch area and verify every destination stays inside it. Never invoke uploaded content, construct shell commands from filenames or load content into the web server.
- Pin and patch parsers and scanner images. Monitor advisories and quarantine new or unsupported formats. Separate scanning from the application runtime.

## Delivery and operations

- Serve downloads from private object storage as attachments with safe names and appropriate content type. Do not render uploaded files inline. Warn recipients that user-provided saves remain untrusted.
- Limit signed URL lifetimes and issuance rates. Record audit events without tokens or signed URLs. Apply per-user and global storage and bandwidth budgets.
- Expire abandoned uploads, purge rejected objects under a retention policy and support takedowns. Monitor scan failures, unusual traffic and cost spikes.
- Keep secrets server-side, enforce least privilege and test cross-user access. No public bucket may expose unapproved files.

## Release tests

Exercise renamed executables, malformed headers, traversal, symlinks, nested and encrypted archives, decompression bombs, oversized streams, scan timeouts, stale sessions, object replacement, concurrent completion and revoked downloads. Test each supported native profile with authorized positive and negative fixtures. Require independent security review before enabling uploads.

Reference · [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).
