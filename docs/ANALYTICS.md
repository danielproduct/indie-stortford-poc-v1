# Optional analytics contract

Live implementation, updated 3 December 2026. `data/analytics.json` records IDs GTM-5GGVG2WH and G-Z441ZV7L9S verified in the Google UI under owner-authorised setup. Both `analytics.enabled` and `site.analyticsEnabled` are true; tags remain blocked until visitor opt-in. GTM version 3 is published. Build validation rejects missing, malformed and placeholder IDs when enabled. This validates syntax and configuration consistency, not ownership or existence of Google resources. Advertising stays disabled. Business records, evidence and editorial decisions are unchanged.

## Google configuration

GA4 settings verified in the Google UI under owner-authorised setup on 3 December 2026: user/event retention two months, reset on activity off; enhanced measurement, Google Signals, user-provided data, advertising personalisation and granular location/device collection off. Data retention is distinct from default GA cookie lifetimes, and standard aggregates can remain beyond that retention period. The version 3 GTM export passed independent review, and local/hosted real-provider checks passed as recorded below. GA4 reporting visibility remains a separate unverified check.

The live configuration uses the approved GTM web container and GA4 measurement ID. Keep `data/analytics.json` enabled and `data/site.json` analyticsEnabled consistent when maintaining the reviewed configuration. GTM is the sole Google tag loader. Do not install a separate gtag snippet, a noscript GTM iframe, an All Pages Google tag, automatic page/history/search/outbound events, Ads, remarketing, Google Signals, user-provided data, URL passthrough or advertising personalization. Do not enable debug/preview code in the production artifact.

Create Data Layer Variables (Version 2) for the exact `di_` names below. Trigger the Google tag only on custom event `di_analytics_ready`. Use the real measurement ID, `send_page_view=false`, `allow_google_signals=false`, `allow_ad_personalization_signals=false`, and configuration parameters `page_location={{di_page_location}}`, `page_referrer={{di_page_referrer}}`, `page_title={{di_page_title}}`. Keep default cookie names, root cookie path and default domain behavior so withdrawal can remove the owned GA cookies. Disable all enhanced-measurement automatic page/history, scroll, outbound, site-search, video, file and form events in GA4. Do not link Ads or enable automatic user-provided-data collection.

Create one GA4 Event tag, triggered only by custom event `di_event`; Event Name is `{{di_event_name}}`. Use this mapping for event parameters:

| GA4 parameter | Data Layer Variable |
| --- | --- |
| page_location | di_page_location |
| page_referrer | di_page_referrer |
| page_title | di_page_title |
| location_id | di_location_id |
| business_id | di_business_id |
| category_id | di_category_id |
| action_type | di_action_type |
| result_bucket | di_result_bucket |
| search_type | di_search_type |

Both tags require granted analytics storage; advertising storage, ad user data and personalization remain denied. Do not use Custom HTML or Custom JavaScript variables: CSP permits no unsafe-inline or unsafe-eval. The Google tag initializes on the earlier ready event without sending its own automatic page view. Version 3 removes the redundant event-tag setup sequence; provider checks confirmed exactly one page_view per loaded document and no extra page views for query/filter history changes.

## Site payloads

After opt-in the bootstrap queues denied defaults, an analytics-only granted update, standard GTM initialization, `di_analytics_ready`, exactly one `di_event` with `di_event_name=page_view`, and a `location_view` on town/profile pages. No virtual page views are emitted on query, filter, Back or Forward changes. Profile loads also emit `business_open` with profile action. The first-party code creates only one GTM script per document.

Each `di_event` includes every field in the table, freshly reset. Optional values use `none`, not a previous event's value. Page location and title come from static build context; referrer is an empty string. Only the eight exact published routes are eligible, and the actual pathname must match the static canonical route. Unknown 404 paths never initialize Google. Location is only `bishops-stortford` or `none`. Business IDs are integers 1–42. Categories are the published category IDs plus `all`. Action types are website, booking, map, feedback, email, suggestion, correction, profile and details. Result buckets are 0, 1-5, 6-20, 21+. Search types are empty, keyword and postcode. No raw query, fragment, title supplied by a visitor, referrer, search words, postcode value, email, label or full outbound link enters this contract.

Events: `page_view`, `location_view`, `search_submit` (explicit form submission), `category_select`, `business_open` (profile load/native listing disclosure), `outbound_click`, `suggestion_click`, and `no_results` (committed search/category action). Typing does not send events. Only annotated actions are tracked. `window.DIAnalytics.track(name, params)` is a consent-gated allowlisted interface; unknown names and invalid parameter values are rejected, unrecognized properties are discarded, and the public interface cannot request an extra page_view.

## Choice and withdrawal

Equal accept/reject buttons are available in a nonmodal accessible region, with a footer control to reopen it. Closing or pressing Escape in reopened choices preserves the prior preference and returns focus to that control; space below the page keeps underlying footer actions reachable. Before opt-in or after rejection no Google script, cookie or cookieless ping is requested. The local-storage choice contains only version, accepted/rejected and timestamp, expires after 180 days, and invalid/unavailable storage never implies permission. A disabled configuration hides inactive controls and requests no Google resources.

Withdrawal sets the measurement-specific GA disable flag immediately, stops the site event API, deletes `_ga` and the configured `_ga_<measurement suffix>` at root/host/parent-domain scopes, stores rejection and reloads to unload Google code. No denied-consent update is sent to the loaded provider, avoiding a withdrawal ping. If storing rejection fails, the site also attempts to remove an old saved acceptance; the current document remains disabled and explains the storage limitation. If a browser allows reading an old acceptance but blocks both its replacement and removal, the site cannot persistently change that browser preference; clear site data or disable storage before continuing on another page. Other open tabs detect stored revocation and reload. Already-transmitted information cannot be withdrawn by cookie deletion. No-JavaScript browsing remains available with all 42 records and no analytics.

## Verification and limits

`npm run check` includes configuration validation and source-preservation/security contracts. `tests/browser/analytics.spec.js` intercepts a synthetic enabled fixture and mock Google provider to check no pre-consent/rejection requests, persistence, one page view/loader, redaction, withdrawal/cookie deletion and no-JavaScript behavior. Synthetic fixture IDs are only in intercepted tests; they are never copied into site configuration. The mock suite verifies first-party behavior; real-provider evidence is recorded separately below.

On 3 December 2026 the isolated real-ID candidate passed 28 local provider checks, followed by 36 hosted checks on https://discoverindependents.co.uk. All eight approved event types received Google HTTP 204 collection responses. Hosted checks covered the exact runtime artifact bytes and security headers, consent/rejection silence, sanitized payloads, one page_view per loaded town/profile/reload/peer document, query-history behavior, real-domain cookie removal, cross-tab withdrawal and a genuinely unknown 404 with a confirmed accepted preference. The sole hosted console error was the deliberately requested 404. Evidence is preserved under `.qa/real-google-acceptance/`, indexed by `evidence-summary.json`.

Cloudflare deployed commit `d1de84e095ba1a0b65fe7f81ed1db548603364b3` successfully at 16:14:34 UTC on 3 December 2026 (Worker version `326ad6a3-bd93-432d-b45f-b722e1089c17`). The 19-file public artifact fingerprint is `6098b2cbc9b61ea206e78c52652f56dd2be7fc9c2b8402da3b4f223b59591332`.

GA4 Realtime dashboard confirmation is **NOT VERIFIED**: the Chrome CDP connection failed during the follow-up check. Successful HTTP 204 responses prove collection transport; they do not establish dashboard receipt or reporting visibility. Editorial, operator/privacy and commercial-release approval remain separate from this technical acceptance.

Implementation references: [Google basic consent mode](https://developers.google.com/tag-platform/security/guides/consent?consentmode=basic), [GA4 configuration](https://developers.google.com/analytics/devguides/collection/ga4/reference/config), [GA4 cookie defaults](https://support.google.com/analytics/answer/11397207).
