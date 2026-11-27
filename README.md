# Discover Independents

Phase 2 public review candidate, 27 November 2026. Approved direction: **B - Street stories**. The national homepage introduces the brand; the secondary directory is at `/bishops-stortford/`. Bishop's Stortford is the only launch-market target.

Daniel explicitly authorized deployment of the public review version to https://discoverindependents.co.uk on 27 November 2026. This checkout prepares that artifact; this note does not claim deployment has occurred. Owner UAT, editorial approval, operator/privacy completion and the full release remain separate. Keep review mode, noindex, all 42 record review decisions and disabled analytics/advertising until separately approved. Do not push this branch while connected hosting can publish it automatically.

## Run locally

Use a normal local disk, rather than a Google Drive virtual filesystem, for Node dependencies. The build was tested on Windows with Node **24.21.0** and npm **11.19.1**. Exact direct dependencies and their resolved dependencies are pinned in package.json and package-lock.json.

```sh
npm ci --ignore-scripts
npm run check
npm run serve
```

Open http://127.0.0.1:4173/. The server binds only to this computer. Stop it with Ctrl+C. A supplied handover export includes the reviewed `dist/`, so `node scripts/serve.mjs` also works without installing dependencies.

`npm run test:browser` uses installed Chrome locally. In CI it uses Chromium installed by the workflow. Set CI=true and install Playwright Chromium if local Chrome is unavailable. The proposed read-only GitHub Actions workflow is PR/manual only; it has not run remotely.

## Where to edit

- `data/businesses.json`: normalized editable records, complete original record under `legacy`.
- `data/preservation-baseline.json`: immutable 42-record preservation snapshot.
- `data/reconciliation.json`: every ID, category mapping, evidence basis and unresolved name checks.
- `data/locations.json`: location configuration; Harlow/Bury St Edmunds remain draft.
- `data/site.json`: public review canonical domain, public contact routes and release flags.
- `src/`: reusable Eleventy pages, shared layouts and browser assets.
- `lib/`: shared discovery and data-validation contracts.
- `scripts/`, `tests/`: build, validation, loopback preview and regression checks.

Build preparation reads the editable JSON and generates `src/_data/directory.json`; it never scrapes or re-verifies business facts. Do not edit that generated file. The one-time migration script refuses to overwrite existing business data.

The original root index.html/about.html/privacy.html remain unchanged as source history. Eleventy takes input only from `src/`. **Only `dist/` is a public site artifact.** Do not publish the repository root, audit reports, preservation exports, tests or handover files.

Read [Data and content](docs/DATA.md), [QA and acceptance](docs/QA.md) and [Release preparation](docs/RELEASE.md). The earlier commercial-launch document is retained as dated history; its root-output/Pages proposal is superseded by the Phase 2 build boundary here. Cloudflare public review hosting is the authorized target; confirm actual deployment and domain behavior independently after upload.

## Commands

| Command | Purpose |
| --- | --- |
| npm run build | Prepare data, validate and produce static dist |
| npm test | Contract/preservation tests; run after build |
| npm run test:browser | Functional, automated accessibility and viewport checks |
| npm run check | Build plus contract tests |
| npm run check:release | Editorial/configuration gate; expected to fail for this candidate |
| npm run serve | Serve dist on 127.0.0.1:4173 |
| node scripts/capture-review.mjs | Additional local rendered-state evidence |
| node scripts/audit-performance.mjs | Windows/Chrome local Lighthouse evidence |

No deploy script, paid service, database, registration, ad stack or telemetry is introduced.
