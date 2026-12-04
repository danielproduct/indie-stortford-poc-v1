# Release-only query response-header candidate

query-noindex-rule.json is disabled documentation for a Response Header Transform in phase http_response_headers_transform, not an applied account change or directly runnable API payload. lib/query-policy.mjs models matching only. The local server deliberately does not inject the proposed hosted X-Robots-Tag.

Match canonical host discoverindependents.co.uk, exact /bishops-stortford/ and nonempty query; set X-Robots-Tag:noindex. Arbitrary/UTM/combined discovery queries remain functional with clean canonical. Clean town, assets, profiles and other paths stay unaffected. Permit named search crawling of variants so the header can be read; no query Disallow or client-meta substitute.

Official research: https://developers.cloudflare.com/rules/transform/ and https://developers.cloudflare.com/rules/transform/response-header-modification/ . Free availability (10 active Transform Rules) is documented; remaining quota, administrative permission, proxied-host status, rules ordering and actual Worker/static applicability remain NOT VERIFIED. Later rules can overwrite the header. No SSR, paid compute or subscription is introduced.

After separate Cloudflare-settings and release approval: inspect account quota/rules; confirm applicability in an isolated preview; adapt the candidate to the actual ruleset representation; test GET/HEAD clean town, q, category, combined/arbitrary/UTM variants, slash aliases and unknown404. Check JS/CSS/image queries, sitemap and robots remain unaffected. Repeat cold/cached responses, confirm canonicals, record rule IDs/order and rollback. Actual hosted after-state is NOT VERIFIED until those checks pass. Implementation approval does not authorise enabling this rule.
