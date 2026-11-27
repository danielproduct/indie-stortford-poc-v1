# Phase 2 QA and acceptance

Date: 27 November 2026. Environment: local Windows, Node 24.21.0 / npm 11.19.1, headless installed Chrome. Findings apply to the inspected local implementation; no public deployment or remote CI run is implied.

## Executed engineering evidence

- Eleventy build: PASS; 42 candidate records, one location, two profiles.
- Contract tests: 12/12 PASS, including original source blob/field preservation, filter distinctions, search ranking, postcode fallback, URL safety, publication refusal and output isolation.
- Full Playwright suite: 16/16 PASS after fixing keyword history; query submissions and filter states survive Back/Forward without per-keystroke history pollution.
- Axe: zero automated WCAG A/AA violations on home, town, Fin & Fur, contact and privacy (WCAG 2 / 2.1 / 2.2 tags). This is not complete accessibility certification.
- JavaScript disabled: all 42 records and native details remain browsable.
- Responsive overflow and rendered evidence: 320, 390, 768 and 1440 px; native details, more filters, both profiles, empty/reset and skip-link focus.
- npm audit: zero known reported vulnerabilities at the recorded check. No security guarantee is implied.
- Independent server checks: loopback binding, CSP/nosniff/referrer policy, GET/HEAD, 405 POST, malformed paths/traversal and source-file isolation.

Raymond independently reviewed code, validation, templates, headers and dependency exposure; executed 12 contract tests, the 13-test pre-fix browser suite, npm audit and server checks. Root executed the final 16-test suite after the reviewed fixes. Jony inspected 26 actual screenshots: PASS WITH ISSUES, two optional low-severity observations (mobile category density and raw evidence-URL readability).

Performance evidence is retained with every run and timestamp, including the initial inconsistent runs. After matching initial HTML order to the enhanced results, reserving controls before paint, avoiding unnecessary DOM moves and compressing local text responses, three fresh-browser mobile town runs scored 90, 94 and 93 (median 93); LCP 1.0-1.1 seconds and CLS 0 in those runs. Accessibility and best practices scored 100. The proposed performance/accessibility lab target of at least 90 is met for that sample; TBT still ranges 280-410 ms and should be monitored on real devices and the final host. Candidate SEO is 69 because indexing is intentionally blocked and canonicals are local; the SEO target is deferred until an approved release configuration is available. Lab metrics are not field Core Web Vitals. Final supporting scores: home mobile 93; home desktop 100; town desktop 100. All scored 100 for automated accessibility and best practices. One supporting run was interrupted by an audit-browser connection closing; its completed home result is retained and the desktop checks were rerun. Full Lighthouse reports and timestamps are supplied.

## Requirement trace

| ID | Phase 2 evidence/status |
| --- | --- |
| DI-01 | National B introduction and first-town card; browser/visual PASS |
| DI-02 | Data-driven town/profile templates; only Stortford output; PASS |
| DI-03 | All original fields for 42 records retained; reconciliation ledger complete; factual editorial approvals outstanding |
| DI-04 | Name/category/tag/description/location-token search, deterministic rank and URL state; PASS |
| DI-05 | Combined category/independence/evidence filters and reset; PASS |
| DI-06 | Qualified information, preserved real actions, no fabricated coordinates; PASS for migration; external destinations not freshly validated |
| DI-07 | Prefilled mailto IDs/names, fallback email, manual review, direct Google Form link; PASS for link construction; no messages submitted |
| DI-08 | Automated axe/viewport/focus/native details checks PASS; real devices and manual assistive technology acceptance outstanding |
| DI-09 | Initial HTML, unique pages, schema/canonical/sitemap, real 404 / old aliases; PASS locally; public indexing deferred |
| DI-10 | Analytics/ad requests absent by implementation; no form iframe or location prompt; provider/operational logs require release review |
| DI-11 | Advertising disabled; no ads.txt or fabricated publisher ID; Phase 3 readiness remains separate |
| DI-12 | Pinned lockfile, tests and local source/artifact rollback preparation complete; owner UAT, hosting isolation and release outstanding |

## Owner UAT

Use the national home, open the first town, search Coffee Lab then Fin & Fur, try categories and More filters, use Back/Forward and clear all. Open a native legacy detail and both profile pages; inspect the booking/website/map destinations before following them. Try a no-result query and a postcode. Review suggestions/corrections in your email client without sending unless intended; open feedback only when ready to use Google Forms.

Check real iOS Safari and Android Chrome, zoom/text resize, complete keyboard flow and screen-reader announcements. Screenshot widths emulate layouts; they do not verify those devices. Confirm editorial wording, the B design and privacy/operator decisions. Owner acceptance has not been inferred.
