# Local Phase 2 foundation

This foundation runs entirely on a local Supabase stack. It does not provision a hosted project, deploy services, or connect the static frontend to live data. The approved interface remains unchanged.

## Windows development

Requirements are Node.js 20 or newer, Docker Desktop running Linux containers, and the Docker CLI.

```sh
npm ci
npm run local:start
npm run test:local
npm run local:stop
```

The startup script uses a temporary Windows named-pipe relay to bind published Supabase ports to 127.0.0.1. It checks the resulting bindings. The relay exits after startup. Do not start this project with the bare Supabase CLI on Windows, since its default Docker port bindings may expose services to the network. The script creates a dedicated Docker bridge network if needed. Stopping preserves local data. Local ports are 55321 and 55322.

The test reads local credentials from the CLI in memory, creates temporary users and records, and removes them afterward. It verifies authentication, row-level access, bookmark ownership, request validation and rate limiting, and the absence of storage buckets. Avoid sharing CLI status output because it contains local credentials. Local email confirmation is disabled for testing only.

## Scope and security

Migrations create catalog, save, bookmark, request and activity tables, private records for future processing, and explicit access policies. Request creation uses an authenticated, serialized rate-limited function. Client uploads and privileged writes remain disabled.

No archive scanner, upload endpoint, download endpoint, moderation workflow or production authentication configuration is implemented. The schema alone cannot establish that a save is safe. Keep uploads disabled until the isolation and verification gates in [UPLOAD-SECURITY.md](UPLOAD-SECURITY.md) are implemented and tested.

The [original plan](PLAN.md) and its draft SQL remain for review. The migrations are the executable local foundation. The draft simulation can be checked with `npm run test:planning` without Docker.

## Frontend integration

Use `npm run local:seed` to add repeatable local catalog fixtures, then `npm run dev:local` to serve the interactive frontend at the printed loopback address. The normal development server and static Pages build use demo data. The local server retrieves the anonymous key in memory and never writes it to the build.

Run `npm run test:local:browser` with the stack running and fixtures seeded to exercise account creation, bookmarks, requests, sign-out and the upload gate in Chromium. The test removes its temporary account and records. Upload and download delivery remain disabled.
