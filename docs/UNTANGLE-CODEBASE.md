# Untangle pass

Reviewed 8 November 2026. #168 asked for Caldo's `untangle-codebase` skill to be adopted and
actually used. This record holds the reviewed skill, the decision log and what was implemented. It
is a bounded pass, not a finished untangle: the remaining findings are named with their call sites so
the next pass does not re-derive them.

## The skill

- Source: <https://github.com/caldoai/skills>, commit `f3cf47774975a7d9fca45730babf4ff7ad765ada`
  (5 November 2026), path `skills/untangle-codebase/SKILL.md`.
- Installed at `.agents/skills/untangle-codebase/SKILL.md`. The file is byte-identical to upstream:
  8,881 bytes, git blob `102ff57803e504876f6eb9b412e4eb0f6c576350`, which matches the GitHub content
  API's sha for that path. Verify with `git hash-object` after any re-fetch.
- Read before installing. It contains no network calls, no credentials, no install step and no
  instruction to publish repository content. It is a development-only skill: nothing in `src/` or the
  Worker imports it, and it adds no dependency.
- `disable-model-invocation: true` is upstream's own setting, so an agent runs it when asked rather
  than from a keyword. Optional Comments and Tests add-ons are **not authorised** by #168; this pass
  used neither.

## Method, and its limit

The skill's full process is one pass over the whole codebase, ending when subagents find nothing
worth fixing. That is a multi-hour exercise and was not attempted unattended. This pass used the
skill's categories on the areas #168 names — portfolio/publication model, EmDash interfaces,
evidence/analytics ingestion, privacy boundary and Cloudflare runtime modules — plus `pnpm run
deadcode` (knip) as the existing tool for surplus. The result below is what was inspected and
decided, not a claim that nothing else is wrong.

## Decision log

### Fixed — the public origin was a hidden link

`https://woodhouse.loftwah.com` was written out in the share captions, card renderers, report links,
analytics sources, sitemap, feeds, robots, the facts endpoint and the layout fallback. Changing the
domain meant editing every one, and a missed line would publish a link to the retired host with
nothing to notice.

`src/data/site-origin.ts` now holds `SITE_ORIGIN`. Pages keep their existing `Astro.site` and
`import.meta.env.SITE` precedence; the constant is the fallback those lines already had. Replaced in
`portfolio-analytics.ts`, `engagement.ts`, `portfolio-reports.ts`, `portfolio-card.ts`,
`portfolio-edition.ts`, `connected-stories.ts`, `share-browser.ts`, `share-desk.ts`,
`edition-share-kit.ts`, `site-metadata.ts`, `activity-sharing.ts`, `BaseLayout.astro`,
`projects/[slug].astro`, `index.astro`, `dean/index.astro`, `share/[slug].astro`, `share.astro`,
`connections.astro`, `activity.astro`, `activity/listening.astro`, `api/guestbook-items.json.ts`,
`sitemap.xml.ts`, `rss.xml.ts`, `robots.txt.ts`, `llms.txt.ts`, `agents/facts.json.ts` and
`build.json.ts`.

Retained literals, each for a stated reason:

| Site | Why it stays |
| --- | --- |
| `src/data/showcase-campaign.ts` | Dated campaign asset records with their own provenance URLs. They describe published bytes; rewriting them with a constant would misstate history. |
| `src/components/AudienceTelemetry.astro`, `src/pages/activity/measurement.astro` | Client-side `location.hostname` guards. They compare a hostname, not an origin, and run in browser code. |
| `wrangler.jsonc` | The deploy route and custom domain. It is configuration, not TypeScript, and cannot import the constant. |
| `scripts/*.mjs` | Release tooling aimed at explicit origins passed on the command line. |
| `docs/`, `output/` | Records of what was true at a review date. |

### Retained — repeated projection, not repeated round trips

`listPublicSearchItems()` calls `listProjectRecords()`, `listPublishedDispatches()` and five other
collections inside the base layout, while the page and `listPublicCapabilities()` may ask for the same
collections again. EmDash's `getEmDashCollection` routes these through `requestCached()`
(`node_modules/emdash/dist/query-eR_Nz70M.mjs`), so the second identical read inside one request does
not reach D1. Measured: removing the second `listProjectRecords()` call on `/projects/[slug]/` left
`db.count` at 19. The remaining cost is projection CPU, and removing it needs a request-scoped memo in
this repository rather than in EmDash. Not attempted; recorded in
[ASYNC-WATERFALL-AUDIT.md](ASYNC-WATERFALL-AUDIT.md).

### Retained — capability blocks re-read the wrapper per block

`src/components/blocks/CapabilityReviewBlock.astro:5` calls `listPublicCapabilities(value)` once per
capability block on a dispatch page. The reads are request-cached, so this is projection CPU again,
and the `value`-filtered call is what keeps the block's contract local. Changing it would push the
dispatch content into the block's props for an unmeasured gain. Not changed.

### Surplus — the `src/` subset removed (8 November 2026)

The first pass recorded 51 unused exports, 13 unused exported types and one unused devDependency
(`@storybook/builder-vite`) but removed none of them. This second pass took the `src/`-only subset.
`pnpm run deadcode` now reports **18 unused exports, all in `lab/` and `scripts/`**, plus that
devDependency and one configuration hint. No unused exported type remains in `src/`.

**Deleted because nothing referenced the symbol, in its module or elsewhere:**

- `searchScore`, `searchRank`, `searchMatches`, and the helpers they alone used (`searchTokens`,
  `meaningfulTokens`, `searchMatchesText`) from `search-intent.ts`. `searchStopWords` stays because
  the search UI reads it.
- `portfolioOverview` and `OverviewRow` from `analytics-workbench.ts`; the live overview builds its
  own rows in `activity.astro`.
- `atlasGroup` from `architecture-atlas.ts`; the architecture pages use `atlasGroups` directly.
- `contributionAnchors` from `contribution-flow.ts`.
- `exhibitAnchors` and `DriftCheck` from `exhibit-model.ts`.
- `isContentGeneration` from `content-generation.ts`.
- `BUILD_IDENTITY_SCHEMA` from `build-identity.ts`; the build script owns the schema string.
- `projectFixtures` from `stories/fixtures.ts` and `Meta` from `stories/types.ts`; the stories import
  the individual fixtures and the `Story` alias.

**Export removed, symbol kept because its own module uses it:**

- `cardIsPng` (`loadActivityCard`), `weekCaptionLines` (the caption builder), `benchStateToParams`
  (`benchStateLink`), `enquiryFields` (`EnquiryField`, `isEnquiryField`), `CONTENT_GENERATION_PREFIX`
  (`contentGenerationDigest`), `dispatchDate` (`byDispatchDate`), `parseSnapshot` in
  `github-leaderboards.ts` (its own row parser), `normalisePathname` and `uniqueDestinations` in
  `navigation.ts` (`isCurrentDestination`, `withActivityNavigation`), `OperationTimeoutError`
  (`withDeadline`, `clipboardProblem`), `isRasterImage` (`socialCardFor`),
  `parseDistributionMetric` (`loadStoryDistribution`), `editionPath` (`readPortfolioEdition`),
  `isActiveProject` (`activeProjects`) and `reportRouteEvent` (`logReportFailure`,
  `logReportDegraded`).
- The `reportQualifier` re-export in `portfolio-card.ts` was removed. The workbench owns the
  function; `activity.astro` imports it there, and `portfolio-card` still uses its own import.
- Type exports removed while the types still describe their module's own records:
  `AgentCapabilityOperation`, `AtlasStatus`, `AtlasFact`, `AtlasPart`, `AtlasDecision`, `MerchKind`,
  `MerchVariant`, `MerchArtwork`, `DemoOrderLine` and `DemoOrderStatus`.

`projectLifecycles` was not kept as a value at all: the union type is now written directly, because
the array existed only to derive that type.

**Retained, with the reason:**

| Finding | Why it stays |
| --- | --- |
| 18 unused exports in `lab/` and `scripts/` | Separate pass. The lab is a bounded experiment and the release scripts are not imported by the Worker; deleting them needs their own run, not a mixed refactor. |
| `@storybook/builder-vite` devDependency | The Storybook build path is not part of this pass. Removing it would need a Storybook build check that this change did not run. |
| knip `cloudflare` ignore hint | `cloudflare:workers` is a workerd virtual module, not the npm `cloudflare` package. The hint is a knip configuration detail, not a code export; changing it risks a false unresolved-import finding. |

### Special cases worth naming (not changed)

- `src/pages/activity/listening.astro` and `src/pages/connections.astro` build a path by replacing the
  origin with `""`. That works because `SITE_ORIGIN` and `Astro.url.origin` agree in production; it is
  a string edit where a `URL` would state the intent.
- `src/pages/share.astro` carries several one-off caption strings with embedded links. They are copy,
  not builders; they now read the constant, but the duplication of the *sentence* across assets
  remains.
- `src/pages/api/portfolio-report.json.ts` and the other report routes each restate the
  "identities then stored report" join. Three routes doing the same join is a candidate for one
  function; not changed, because each has different failure attribution and only the waterfall was in
  scope.

## Verification of the fix

- `pnpm run typecheck` (316 files), `pnpm run lint`, `pnpm test` (197 tests) pass.
- `/sitemap.xml`, `/robots.txt`, `/rss.xml`, `/llms.txt` and `/agents/facts.json` are byte-identical
  before and after the deploy. `/share/` and `/dean/` differ only by Cloudflare's injected
  `__CF$cv$params` script and one stylesheet link ordering from the rebuild; the stylesheet set and
  the CSS bytes are the same.
- Scoped audit on `/`, `/share/`, `/activity/`, `/projects/bubbles/` and `/dean/`: 141 link targets,
  5 unique titles, 4 social images, 9/9 credential paths clean.

Release: source `a9528ac`, preview Worker `0835f58d-a995-4abd-9ce2-a89800cdd1bd`, production Worker
`e4e3be98-9825-4aa0-907b-8364ef3a2762` at 100%, build identity from a clean tree. No behaviour
changed: the constant is the value every replaced line already used.

## Verification of the surplus removal

- `pnpm run typecheck` (316 files, 0 errors), `pnpm run lint` and `pnpm test` (197 tests) pass.
- `pnpm run deadcode` reports 18 unused exports, all in `lab/` and `scripts/`, plus
  `@storybook/builder-vite` and the knip `cloudflare` hint. The `src/` unused-export and unused-type
  counts are zero.
- The production build completes and the privacy scan passes across 2,284 artifacts.
- No behaviour changed: every deleted symbol had no caller, and every de-exported symbol is still
  used by its own module. The built HTML and public JSON are compared before and after the deploy in
  the release receipt below.

Release: source `1a11dd8`, preview Worker `8c60e631-7165-4316-9bce-198407fd8ad9`, production Worker
`64281732-c1b1-4f00-a9b4-cd37b3379a5b` at 100%, build identity `sha256:2a15be8c9f6e…` from a clean
tree. The scoped audit covered 10 affected pages (229 preview / 235 production link targets, 10 unique
titles, 7 social images, 9/9 credential paths clean). `/agents/facts.json` is byte-identical and the
visible text of all 10 routes is stable across repeated requests; full HTML cannot be compared
byte-for-byte because Cloudflare injects a per-request challenge attribute. No runtime behaviour
change is claimed: every deleted symbol had no caller and every de-exported symbol is still used by
its own module.

## Next pass

1. Remove the 18 `lab/` and `scripts/` unused exports with their own run and verification.
2. Decide whether `@storybook/builder-vite` is still needed by the Storybook build.
3. Resolve the knip `cloudflare` configuration hint if the virtual-module handling can be stated
   without a false unresolved import.
4. Take the report-route join into one function if a fourth caller appears.
5. Re-run the pass with the skill's Comments add-on only if MP asks for comment pruning; it is
   currently unauthorised.

#168 is complete for the `src/` scope this pass took: the skill is installed and used, the hidden
origin link and the `src/` surplus are fixed, and every remaining finding is named above with a
reason. The `lab/`/`scripts/` subset remains a separate change, not a silent omission.

## Closeout — reviewed 12 November 2026

The follow-up health pass removed six uncalled helpers and made the remaining private
helpers internal. Knip now recognizes the standalone brand renderers and keeps
Storybook’s dynamically loaded Vite builder. Both lab reports ran with the retained
implementation. The workspace reporter produces structured JSON on request, and
the build and Discord verifiers run correctly through aliased script paths.

Ordinary pages no longer embed the search corpus. The public projection serves a
native search form and the on-demand dialog from the same route. Analytics reuses
hourly captures for preset and closed windows and returns the stored winner to
concurrent callers. Existing report records and the dated media inventory remain
available. Generated figures still match their reviewed inputs, so the bulk image
optimisation in #178 was closed without changing those assets.

The [health ledger](https://github.com/loftwah/woodhouse-new/issues/180) holds the
dated delivery evidence and links to the existing ownership issues.

## What the November closeout missed · 24 December 2026 UTC

The closeout above describes the old source pass. It did not establish that a recovered gallery preview points to the right download. This [#269](https://github.com/loftwah/woodhouse-new/issues/269) follow-up traces that failure and checks the separate release evidence boundary against [2a248d0](https://github.com/loftwah/woodhouse-new/tree/2a248d092033212858929729a54e2756b035b578). Woodhouse remains in preservation mode. This is a correction to the record. No hosted data, installation, release or product code changed.

### Confirmed · the original returns, the download stays small

On the [public gallery](https://woodhouse.loftwah.com/share/) select woodhouse-art-1326. Interrupt just the first original image request locally. The viewer offers a 235,342-byte WebP preview. Close it, restore the connection and open the same work. The original appears at 1024 × 1024. The status says it loaded. Download still gives the preview.

This happened on both 390 × 844 WebKit and 1366 × 768 Chromium. The downloaded preview had SHA-256 prefix `d18e7a07371b49cc`. A browser-local comparison restoring the original target and label on success kept the preview available during failure and downloaded the 1,803,643-byte PNG on retry, prefix `888143dbb1166e8e`. The comparison intercepted the served script locally. The public site retains the failure.

| Event | Guard and result | Source in src/components/ShowcaseGallery.astro |
|---|---|---|
| Render | The image and download start with the same original | 230–243 |
| Open | A regular activation opens the dialog and focuses Close. If originalLoaded is unset, try the original | 420–435 |
| Failure | Clear the image callbacks, switch to the preview if present, change the anchor and report the fallback | 439–452 |
| Retry succeeds | Set originalLoaded and report success. Neither the anchor nor its label changes back | 431–438 |
| Reopen | The loaded flag skips the request, so the stale link survives | 433 |
| Move then close | Keep focus inside the next dialog. Restore the matching tile only once no viewer is open | 382–398, 474–480 |

Keep the image source, download destination, label and status together on both outcomes. Keep navigation separate. The same renderer serves the wall and five page entry points, so a separate repair per page would repeat the defect. The ordinary path worked in both browsers. Opened 1326, moved to 1325, checked both originals, then Escape restored focus to tile 1325. The first page had 24 works. Failure of both original and fallback remains untested.

### Boundaries worth retaining

The source references below use the same revision. Each row records one family. A passed read cannot establish a write.

| Family | What changes together | What was checked |
|---|---|---|
| Public art | `src/data/share-catalogue.ts:107–125,149–172` validates filters, requires project records and resolves eligible items before detail or pagination. Keep public availability separate from candidate selection and votes. | Public list returned 24 assets. No publication, withdrawal or proof that an earlier version survives replacement. |
| Editorial | `src/content/repository.ts:394–407,442–446` filters public records. `src/pages/agents/facts.json.ts:16–34,71–76` matches project and snapshot and labels the record. | Public facts listed 12 projects and liveTelemetry false. No editorial refresh. |
| Release | `scripts/release-status.mjs:145–169,195–202` checks receipt identity and each observation. `scripts/acceptance-evidence.mjs:44–79` binds time, preview and artifact. Retain the independent check after a source change. | Nine local tests passed. Changing the outer receipt alone cannot carry evidence forward. Missing, changed, old, future and pre-deployment evidence were exercised. No release ran. |
| Analytics | `src/data/portfolio-reports.ts:203–228,269–281` checks the requested scope and source revision again after storage. | Read only. Two concurrent producers and interruption after the first write still need a controlled replay. |
| Copy feedback | `src/components/ShareActions.astro:516–522,551–573` guards repeated image requests and clears pending after a failure. `src/data/share-feedback.ts:75–84` distinguishes download requests from completed saves. | This describes browser feedback. Neither a clipboard handoff nor a gallery view demonstrates a saved preference vote. |

Repeat the release checks with `node --test scripts/acceptance-evidence.test.mjs scripts/record-evidence.test.mjs scripts/release-status.test.mjs`. This run used Node 22.23.4. The tests exercise controlled receipts, without a hosted release.

The local untangle skill still matches the recorded blob. Applied its change-together test and the [state-map references](https://github.com/agent-tg/skills/blob/6e7090b62f0e2278193cc374b92a6ab6fddac77a/skills/implicit-state-machines/references/state-map-template.md) by direct review. No fresh two-client discovery proof. No optional comment or test sweep. This bounded pass omits the wider factory, scheduled jobs, account changes and private operations. Keep #269 open.
