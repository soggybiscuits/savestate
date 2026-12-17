# SaveState

Phase 1 is a static, interactive game-save discovery prototype. All counts, activity, users and save records are illustrative demo data. No save files are hosted or downloaded.

## Run locally

Use Node.js 20 or newer.

```sh
npm ci
npm run dev
```

Open the local address printed by the server. Search submits to Saves, and filters and detail views work locally. Bookmarks and the reduced-motion preference persist in browser storage. Upload and request forms create session-only drafts. Selecting a file never transfers it.

## Verify

```sh
npm test
npx playwright install chromium
npm run test:browser
npm run build
```

Browser tests cover desktop at 1440×900, 1920×1080 and 2560×1440, mobile at 390×844, carousel, search, filters, bookmarks, dialogs and drafts. Screenshots are saved under the ignored `test-results/` directory.

## GitHub Pages

The Pages workflow builds and tests on pushes to `main`, then publishes `dist/` using GitHub Actions. In repository Settings → Pages → Build and deployment, select **GitHub Actions** as the source. The workflow can also be run manually. Relative asset URLs support deployment under the repository path. The published URL is reported by the deployment job.

## Prototype decisions

- The approved reference guides spacing, hierarchy, colors and the three-column dashboard. The written design governs navigation and sets the desktop right rail to the same width as the left sidebar.
- The hero cycles the three highest-ranked demo saves and pauses while focused or hovered. System and in-app reduced-motion settings disable cycling.
- Covers and logos use SteamGridDB and Steam assets. Screenshots and descriptions come from Steam store data. See [asset credits](ASSET-CREDITS.md) for sources and redistribution considerations.
- No backend, accounts, live statistics, file delivery or external services are implemented. Backend planning remains subject to owner approval.

## Local Phase 2 foundation

An opt-in local Supabase foundation is available. See [local development](docs/backend/LOCAL-DEVELOPMENT.md). The frontend still uses demo data and uploads remain disabled.

## Local Phase 2B frontend

The default `npm run dev` and GitHub Pages build remain the approved demo. To use the local backend on Windows with Docker Desktop running

```sh
npm ci
npm run local:start
npm run local:seed
npm run dev:local
```

Open the loopback address printed by the server. Local mode supports email/password accounts, catalog browsing, bookmarks and requests. Seeded catalog entries are test fixtures without downloadable files or fabricated counts. Local email confirmation is disabled for testing. The local browser client uses only the local anonymous key, obtained in memory by the development server. The static build contains no local credentials.

Run `npm run test:local` and `npm run test:local:browser` with the stack running and the catalog seeded. Stop the development server with Ctrl+C, then run `npm run local:stop`. See [local backend guidance](docs/backend/LOCAL-DEVELOPMENT.md) for containment details.

Uploads, downloads, scanning and moderation remain disabled in local mode. No hosted services are configured.
