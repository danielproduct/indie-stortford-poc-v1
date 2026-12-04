# Local SEO implementation candidate — completed 4 December 2026

Daniel-owned Discover Independents, Deliverable B, feature/seo-ai-search, engineering base 3d06545e2390c8a952e5db56fc47ceac98d4f7ce. Production remains the distinct d1de84e095ba1a0b65fe7f81ed1db548603364b3 artifact. This package has not been pushed, merged, published or applied to Cloudflare.

## Publication and editorial facts

lib/publication-policy.mjs and lib/build-directory.mjs derive visibility, canonical/index directives, sitemap membership, business entities and category links. Real data remains review mode, operatorApproved=false, all 42 publicationStatus=review, and no new check/publication dates. All42 original legacy objects survive unchanged. Dated source evidence is not current verification. The real release guard must fail until actual editorial/operator decisions are completed.

Review keeps noindex/nofollow, crawl disallow and an empty valid sitemap; robots deliberately omits a sitemap reference in that mode. Release requires operator approval; town publication needs explicit location publicationApprovedAt and an approved visible selection. Business visibility additionally needs published status, publicationApprovedAt, supported evidence and actual lastReviewedAt. Dates must not exceed the configured editorial reviewDate. Privacy/contact remain noindex and outside the sitemap. Eligible home/about/town/profile/category canonical200 routes enter it; aliases, errors, queries and drafts do not.

Prepared release robots explicitly allow Googlebot, bingbot, OAI-SearchBot and PerplexityBot; unlisted/training crawlers remain disallowed. It references the canonical sitemap. Actual verified crawler access and Worker/WAF behavior require separately approved hosted verification. Robots is neither access control nor an indexing guarantee.

## National routes and aliases

Profiles use /business/fin-and-fur/ and /business/the-gents-barber-club/. Immutable IDs and location relationships are preserved. data/profile-slugs.json reserves existing national per-premise slugs. Never regenerate it from reordered/new data. allocateProfileSlugs reserves existing allocations first; later collisions receive locationId suffix then stable ID if needed, including collisions with natural suffixes. Persist new allocations and matching profileUrl before enabling a profile; missing or inconsistent reservations are rejected. Separate premises require distinct stable IDs and reservations.

Generated _redirects 301 the two former town-scoped routes and index.html aliases to their new canonical routes. The local server reads that manifest and preserves queries. Old routes produce no duplicate200 HTML; unknown profiles remain404. Actual Cloudflare static-asset redirect behavior, no-slash aliases and query preservation remain NOT VERIFIED until an isolated hosting preview is approved.

## Metadata, structured data and guides

Raw JavaScript computed metadata is escaped once by Nunjucks. Normal pages have unique title/description, one H1, canonical, OG and large Twitter card metadata. The1200x630 PNG reuses approved cream/purple brand artwork and existing tagline; no photos or new business claims. scripts/generate-social-card.mjs renders it locally with installed bundled Chromium, without an external service or added runtime dependency.

Organization/WebSite/BreadcrumbList remain with stable IDs. CollectionPage/ItemList represent exactly the visible static town/category selection. Business entities are separate from WebPage and require release eligibility plus normalized address/postcode. Fin & Fur yields PetStore only in approved release fixtures; Gent's missing normalized address suppresses its business entity. No invented Barber type, ratings, reviews, hours, coordinates, properties or dates. Original source caveats and correction actions remain visible; a checked-date field appears only when an actual date is supplied.

Real cafes/barbers configs stay draft and produce404. Generation requires explicit editorial publication/date, title/description/context, meaningfulContentApproved and an explicit selection of same-town supported/currently checked/published records. A barbers selection must contain actual recorded Barber businesses; Hair by Elements is not relabelled. Café strings alone never publish a page. No invented minimum word/business count: a one-business guide must add genuine editorial value and be explicitly approved. New category semantics need an explicit contract extension. No future town is generated.

## Usability, performance and caching

A primary town action now appears after the national hero introduction and before the benefit cards; the lower town card remains. Mobile schematic pins use44px targets with8px gaps and labels containing the visible number/name. Pin-to-directory action, illustration disclaimer and complete text alternative survive. Direct profile sections use H2; category chips have a named group. Desktop positions remain schematic, not geographic.

Map-position CSS is media-limited above700px because mobile now uses a grid. Static 42-record HTML and incremental enhancement remain intact. No TBT/INP/field CWV improvement is claimed from code alone; Jony independently owns measured comparison. Unversioned assets retain revalidation; no unsafe immutable cache lifetime is added. Immutable caching requires content fingerprinting/version-safe URLs before later approval.

## Privacy and reproducible checks

Google remains sole-loader GTM-5GGVG2WH with G-Z441ZV7L9S. Optional traffic stays off before acceptance/after rejection. Static exact-path contexts now follow generated routes, while query/hash/UTMs/referrer/postcode/search/outbound URLs remain excluded. No source-family attribution or ads were added. Browser provider fixtures intercept synthetic Google responses; these do not prove real Google or Realtime receipt for this package.

Run npm run check and, in PowerShell, $env:PORT='4189'; npm run test:browser. Port4190 is excluded from this task. The browser command first creates fully isolated release/hostile Eleventy builds under .qa/seo-build-2026-12-03/harold. Synthetic in-memory permissions/dates never rewrite real source decisions. Bundled Chromium runs in fresh contexts with external network blocked or synthetic provider fixtures. SEO tests cover publication/defaults, rendered release subset/category, metadata hostility, schema, aliases, no-JS and mobile accessibility. Independent Raymond/Jony reviews and owner release approval remain separate gates.

## Release-gate correction — 4 December 2026

Configured release mode automatically invokes full release validation during normal data preparation/validation, without depending on check:release. The current launch must include explicitly approved Bishop’s Stortford and an eligible visible business selection. Every candidateIncluded record must pass the shared business policy and appear in its approved generated town. All-excluded configurations and selected records missing support, check/publication dates or town approval now fail the build rather than silently producing home/about with broken launch links. This adds no approvals to real data.
