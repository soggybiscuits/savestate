# SaveState

Phase 1 is a static, interactive game-save discovery prototype. All counts, activity, users and save records are illustrative demo data. Artwork is intentionally represented by neutral placeholders pending the owner's approved source. No save files are hosted or downloaded.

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

Browser tests cover desktop at 1440×900 and 1920×1080, mobile at 390×844, carousel, search, filters, bookmarks, dialogs and drafts. Screenshots are saved under the ignored `test-results/` directory.

## GitHub Pages

The Pages workflow builds and tests on pushes to `main`, then publishes `dist/` using GitHub Actions. In repository Settings → Pages → Build and deployment, select **GitHub Actions** as the source. The workflow can also be run manually. Relative asset URLs support deployment under the repository path. The published URL is reported by the deployment job.

## Prototype decisions

- The approved reference guides spacing, hierarchy, colors and the three-column dashboard. The written design governs navigation and limits the right rail to 200px.
- The hero cycles the three highest-ranked demo saves and pauses while focused or hovered. System and in-app reduced-motion settings disable cycling.
- Neutral image placeholders are shared across the hero, cards and ranking thumbnails. Replace them with approved assets when the source is provided.
- No backend, accounts, live statistics, file delivery or external services are implemented. Backend planning remains subject to owner approval.
