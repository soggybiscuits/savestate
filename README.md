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

Phase 2 proposals are in the [backend plan](docs/backend/PLAN.md) and [API contract](docs/backend/API.md). The draft SQL can be checked locally with `npm run test:planning`. These checks use simulated Supabase roles and do not provision a project.

- The approved reference guides spacing, hierarchy, colors and the three-column dashboard. The written design governs navigation and sets the desktop right rail to the same width as the left sidebar.
- The hero cycles the three highest-ranked demo saves and pauses while focused or hovered. System and in-app reduced-motion settings disable cycling.
- Covers and logos use SteamGridDB and Steam assets. Screenshots and descriptions come from Steam store data. See [asset credits](ASSET-CREDITS.md) for sources and redistribution considerations.
- No backend, accounts, live statistics, file delivery or external services are implemented. Backend planning remains subject to owner approval.
