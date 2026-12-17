# SaveState — approved gold design V4.5
A cinematic desktop game-save repository, not a store or forum. The approved reference is supplied by the owner separately. Reproduce its layout rather than inventing another design.

## Tokens
Background #141416, charcoal #3B3B3F, slate #6B6F75, stone #C0B7AA, text #F5F5F5, soft canary #F2DA49, amber #ECB941. Use darker derived panel shades. Diffuse warm ambient lighting only; no background bubbles, arcs, or shapes that look attached to panels. Use upright modern sans-serif (e.g. Inter or system), compact 12–13px nav labels, 16px icons, 18–20px section headings, 11–12px secondary text. Logo: solid yellow save disk without white outline, joined uppercase SAVESTATE wordmark with bold white SAVE and medium-weight yellow STATE, proportionate to the left sidebar; no italics. Major panels, hero, cards and search 12px corner radius; buttons compact rectangular with modest rounding, soft canary-to-amber gradient, thin lit border and restrained glow, not pills.

## Desktop layout
Three columns: straight left navigation (180–200px at standard desktop, fluid to 300px at 2560px viewport), flexible center, right rail exactly matching the left navigation width on desktop; collapse below the desktop breakpoint. Header search spans all available width before notification/upload/account controls. Use shared grid baseline: bottom of recently uploaded cards, left sidebar and right Activity Feed must align exactly. Right rail has two equal-height stacked panels, Top Saves and Activity Feed, with matching gap. Use CSS grid/flex, not absolute positioning. Avoid oversized typography, icons or whitespace. Mobile collapses rails into accessible menus/sections.

## Content
Hero automatically cycles highest downloaded saves this week; label Top Saves This Week, never Featured. Show actual game screenshot and official transparent logo where authorized, specific save title, platform, relevant metadata, download count, Download Save and View Details actions, accessible carousel controls. Recently Uploaded shows ten saves in two rows of five on desktop with compact cards, cover imagery, and metadata directly over artwork on a subtle bottom shadow that fades into transparency. Use object-fit: cover without stretching; adapt columns on narrower screens. Top Saves ranks individual saves, not playtime. Activity Feed shows new uploads, updates, fulfilled requests. Sidebar: Discover, Games, Saves, Requests, Library, My Uploads, Settings, Help; New sits directly below My Uploads and opens upload/request options. No friends list, game prices, preorder, or unrelated backup tools. Use demo labels for mock statistics and actions until backend exists.

## Visual acceptance
Test 1440×900, 1920×1080, 2560×1440 and mobile. Desktop right rail and left sidebar equal width within 1px; left sidebar, bottom row of recent cards and activity panel bottom edges aligned within 1px; stacked rail panels equal height within 1px. Hero uses a compact upright text fallback until authorized logo assets are sourced. Artwork placeholders remain explicitly labeled until authorized assets are supplied. No backend in Phase 1.

Right-panel headings, thumbnails, timestamps and entry spacing must remain compact and legible. Distribute entries evenly through each equal-height panel without overlap or clipping. Keep diffuse warm ambient lighting slightly more visible but free of decorative shapes.

## PlayStation focus and scalable credits
PS4 and PS5 are the primary platforms. Prioritize them in discovery, upload forms, filters and future compatibility metadata (title ID, region, system/game version, DLC and any resign/import requirements). PC/Xbox remain optional filters for future expansion, not launch priorities. All current saves are illustrative. At 2560×1440, scale navigation, controls, rails and headings to roughly 150% of the earlier desktop dimensions, using responsive CSS rather than forced zoom. Keep global attribution brief in Help; store individual artwork sources and contributors in catalog records, exposed via collapsible credits in game and save details. Future backend should store asset-level attribution metadata rather than hand-maintained site-wide lists.

## Design reference process
Owner-selected reference library: https://styles.refero.design/. Consult relevant real-product examples before proposing visual changes; use them as comparative evidence, not templates to copy. Preserve explicit owner decisions unless a new proposal is approved.

- [Linear](https://styles.refero.design/style/90ce5883-bb24-4466-93f7-801cd617b0d1): restrained dark surfaces, compact spacing, controlled contrast and clear action hierarchy.
- [LogoArchive](https://styles.refero.design/style/b63cc4ca-52c6-4b70-9a5a-cb04bae15edb): distinctive compact marks, monochromatic legibility and disciplined use of a yellow accent.
- [Lamborghini](https://styles.refero.design/style/c9c5be5a-aaa1-4338-9681-8378d2e24fbd): consider for cinematic art-led presentation rather than decorative dashboard UI.
- [teenage engineering](https://styles.refero.design/style/aecf9dda-5cba-4dc7-9e73-59b65d895cdf): consider for intentional industrial typography and geometry.

For logo proposals, explore an original, compact symbol and custom upright uppercase wordmark, legible at header and favicon sizes. Avoid copying reference logos, generic esports styling, paint strokes, and needless effects. Retain the existing mark until the owner approves a replacement. Review rendered designs at target desktop and mobile resolutions before release.
