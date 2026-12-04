# Release preparation — no SEO publication authorised

Current status, 4 December 2026: the SEO deliverable is a local candidate. The existing public review and consent-gated analytics were deployed on 3 December 2026; real Google collection transport was verified, while GA4 Realtime remains NOT VERIFIED. Ads remain disabled. See ANALYTICS.md for the exact evidence. Earlier Phase 2 preparation/hosting statements below describe the historical gate, not an assertion that no deployment has occurred. The brief separately gates production, DNS, merges, paid services and public previews. Do not treat a feature-branch push as a harmless backup: the dated investigation found Cloudflare production and preview builds enabled. Re-read actual settings before any remote action.

## Before a remote branch or PR

1. Obtain the specific WF-01 settings approval and record current production/preview build settings.
2. Disable automatic production builds and preview branch builds only within that approval; read back the resulting settings and confirm the current deployment remains intact.
3. Inspect GitHub Actions, GitHub Pages and other connected publishing routes. Do not reconnect the historical Vercel project.
4. Only after isolation is verified and the push authorised, push the exact reviewed candidate and open a draft PR. Keep main and the current production branch unchanged.
5. The included workflow has read-only permissions, pinned action SHAs, PR/manual triggers and no deployment. Run it remotely and confirm checks before selecting required status checks/protection rules. A one-person PR author is not a second human reviewer.

That was the historical Phase 2 preparation position. The existing public review deployment is now evidenced separately in ANALYTICS.md. No hosting or Cloudflare setting has been changed by this local SEO implementation; re-read current settings before any newly approved remote action.

## Hosting artifact proposal

Keep the existing static-host direction. Build with Node 24.21.0 / npm 11.19.1: npm ci --ignore-scripts, then npm run build. Serve only dist. Do not reuse the historical repository-root output setting. The output contains conventional _headers, robots.txt, sitemap.xml,404.html and trailing-slash pages; the actual approved Worker/asset configuration must be checked and routing tested on an explicitly approved isolated preview. _headers enforcement on the local server does not prove the existing Worker applies it.

No Wrangler deploy command or host-binding configuration has been added. Wrangler 4.168.0 was the reviewed preparation version; pin/recheck the chosen deployment tool when the deployment method is approved. Local HTML alias/404 checks must be repeated at the actual host.

## Before release

- Approve record-level facts, categories, eligible profiles, public claims and publication metadata. Preserve all 42 source records.
- Confirm operator/controller, host/processors, lawful bases, retention and rights/contact procedure; replace the pre-launch privacy notice.
- Complete real-device/manual accessibility UAT and resolve any material issue.
- Complete any additional B09 integrations only when approved. Ads remain disabled; consent-gated analytics is enabled and was deployed on 3 December 2026 with Google HTTP204 transport verified. GA4 Realtime remains NOT VERIFIED. No AdSense/CMP/account or ads.txt value is fabricated. Rerun privacy/network/performance checks if the stack changes.
- Set the approved HTTPS canonical domain, release mode, appropriate robots policy and sitemap. Run build, all tests and check:release; a green gate is not owner permission.
- Record the exact reviewed Git commit, public artifact hashes, independent QA, owner acceptance, deployment target and immutable existing deployment ID.
- Rehearse rollback against the actual host under explicit approval, then obtain approval for the exact promotion/domain/DNS/automation changes.

## Rollback preparation

The source baseline is 2a65425a498be4bf68d3be20b2584ce077d9b65e (42-record feature branch). Phase 0 retains its source/preservation evidence. The Phase 2 handover supplies a local Git bundle, source snapshot and built candidate with SHA256 manifest. This supports local reconstruction and comparison.

A source commit is not an immutable Cloudflare deployment ID. The actual host deployment identifier/settings and a hosted rollback rehearsal remain unverified for this candidate. Before launch, record the current known-good deployment and domain values, confirm how to restore them, and smoke-test home/town/profiles/contact/404 after promotion or rollback. No hosted rollback was performed.

## Historical Phase 2 planning boundaries (before 3 December deployment)

B03-B08 engineering implementation is complete for the local ad-disabled scope (B08 public SEO, hosted verification and real-device acceptance remain qualified as recorded in QA), with editorial/real-device/release qualifications recorded in QA. The historical B02 isolation requirement must be reconciled with actual current settings before a new remote action. The existing B09 consent-gated analytics implementation/deployment is documented in ANALYTICS.md; any additional commercial integrations, B10 owner/device acceptance and hosted rollback, and B11 launch remain separate. Do not mark those gates complete from local tests.

## SEO candidate checklist — 4 December 2026

See SEO.md and deployment/QUERY-NOINDEX.md.

- Pin current live deployment and rollback artifact; this local branch is not the connected deployment branch. No push, merge, deployment or production setting is authorised by implementation acceptance.
- Complete actual operator/privacy and per-record editorial verification, real check/publication dates and town publication approval. Review unresolved identities. Never copy synthetic fixture permissions/dates to real data. Approve meaningful category context/membership before publishing guides.
- Persist national slug reservations; verify 301 aliases and canonical host/HTTPS redirects on an explicitly approved isolated preview. Preserve IDs, all 42 source records and consent behavior.
- Validate sitemap canonical200 membership, noindex exclusions, OG image, JSON-LD matching visible facts, no-JS and genuine404. check:release must pass real decisions; green tests are not release permission.
- Separately approve/test query response headers, _redirects/_headers, verified crawler access, Free quota and rules ordering. Hosted after-state remains NOT VERIFIED.
- Obtain Raymond independent code/security and Jony rendered/accessibility/performance verdicts, owner/device acceptance and version-safe cache verification. Distinguish lab and field metrics.
- Obtain owner-authorised GSC/Bing verification, sitemap submission and URL inspection. Record rich-result, AI-search and reporting limits; collection transport is not dashboard receipt.
- Owner publication approval remains a final separate gate. No DNS, Cloudflare production setting or purchase is included in this local package.
